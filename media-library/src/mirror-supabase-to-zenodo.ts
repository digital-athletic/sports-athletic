/**
 * Copies the exercise and tutorial videos (and their pictures) from the
 * public Supabase buckets to Zenodo, one Zenodo record per exercise, and
 * tracks the Zenodo records in media-library/manifest.<zenodo host>.json.
 * Tutorials whose files an exercise already has point to that exercise's
 * Zenodo record (see TUTORIAL_RECORDS), which gets the keyword "tutorial
 * video"; the others get their own. A
 * one-time copy: entries already published on Zenodo are skipped. Safe to
 * stop and rerun at any time.
 *
 * Usage (in the media-library container or package, see media-library/README.md):
 *   pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --dry-run
 *   pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --limit 3
 *   pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --yes
 *
 * Options:
 *   --env <path>         Env file to load, relative to media-library/ (default .env)
 *   --dry-run            Only print what would happen; no Zenodo calls. Downloads
 *                        only the tutorials that link to an exercise, to check them
 *   --limit <n>          Create at most n new Zenodo records. Entries whose
 *                        video is missing in Supabase are skipped and do not
 *                        count, nor do tutorials linked to an exercise
 *   --only <key,key,...> Handle only these exercise ids and tutorial stems
 *   --yes                Required to write to a Zenodo instance that is not a sandbox
 *
 * Environment:
 *   SUPABASE_URL      Project whose buckets are copied. No key: the script
 *                     reads only the public bucket URLs.
 *   ZENODO_URL        Zenodo instance, https://sandbox.zenodo.org or https://zenodo.org
 *   ZENODO_TOKEN      Personal access token of that Zenodo instance
 *                     (scopes deposit:write, deposit:actions)
 *   ZENODO_COMMUNITY  Optional Zenodo community slug, e.g. sports-athletic
 * Variables already set in the shell win over the env file.
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  buildMetadata,
  parseExercises,
  PICTURE_BUCKET,
  VIDEO_BUCKET,
  type Exercise,
  type MirrorConfig,
} from "./lib/exercises.ts";
import { createHttpClient, type HttpClient } from "./lib/http.ts";
import {
  loadManifest,
  manifestPath,
  saveManifest,
  type Manifest,
  type ManifestEntry,
  type ManifestFile,
} from "./lib/manifest.ts";
import {
  downloadFile,
  publicUrl,
  type DownloadedFile,
} from "./lib/supabase.ts";
import {
  buildTutorialMetadata,
  checkTutorialRecords,
  linkToExercise,
  parseTutorials,
  TUTORIAL_KEYWORD,
  TUTORIAL_PICTURE_BUCKET,
  TUTORIAL_RECORDS,
  TUTORIAL_VIDEO_BUCKET,
  type Tutorial,
} from "./lib/tutorials.ts";
import {
  createZenodoClient,
  isSandbox,
  normalizeChecksum,
  parseZenodoUrl,
  type DepositionMetadata,
  type ZenodoClient,
} from "./lib/zenodo.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MEDIA_LIBRARY_DIR = join(ROOT, "media-library");
const APP_DATA = join(ROOT, "athlete-mobile/assets/data");
const EXERCISES_JSON = join(APP_DATA, "generator/Exercises.json");
const TUTORIALS_JSON = join(APP_DATA, "tutorials.json");
const SECTIONS_JSON = join(APP_DATA, "sections.json");

/** About 80 requests per minute and 4,800 per hour, below Zenodo's limits. */
const ZENODO_MIN_INTERVAL_MS = 750;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Environment variable ${name} is not set`);
  return value;
}

const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(path, "utf8"));

function parseCli() {
  const { values } = parseArgs({
    options: {
      env: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      limit: { type: "string" },
      only: { type: "string" },
      yes: { type: "boolean", default: false },
    },
  });
  const limit = values.limit === undefined ? Infinity : Number(values.limit);
  if (!(limit > 0)) throw new Error("--limit must be a positive number");
  return {
    envFile: values.env,
    dryRun: values["dry-run"],
    limit,
    only: values.only ? new Set(values.only.split(",")) : undefined,
    yes: values.yes,
  };
}

type Download = (
  bucket: string,
  name: string,
) => Promise<DownloadedFile | undefined>;

/** Downloads into the given temp dir. */
type DownloadTo = (
  bucket: string,
  name: string,
  dir: string,
) => Promise<DownloadedFile | undefined>;

type Context = {
  zenodo: ZenodoClient;
  save: () => void;
  communityId?: string;
  download: Download;
  log: (message: string) => void;
};

/** A file in a Supabase bucket. */
type BucketFile = { bucket: string; name: string };

/** One Zenodo record to create: an exercise or a tutorial of its own. */
type RecordJob = {
  /** The manifest section the entry goes into, and its key there. */
  entries: Record<string, ManifestEntry>;
  key: string;
  video: BucketFile;
  picture: BucketFile | null;
  metadata: DepositionMetadata;
};

/** What happened to one entry in a run. */
type Outcome = { status: "published" | "skipped"; message: string };

const exerciseJob = (
  manifest: Manifest,
  exercise: Exercise,
  config: MirrorConfig,
): RecordJob => ({
  entries: manifest.exercises,
  key: exercise.id,
  video: { bucket: VIDEO_BUCKET, name: exercise.video },
  picture: exercise.picture
    ? { bucket: PICTURE_BUCKET, name: exercise.picture }
    : null,
  metadata: buildMetadata(exercise, config),
});

const tutorialFiles = (
  tutorial: Tutorial,
): { video: BucketFile; picture: BucketFile | null } => ({
  video: { bucket: TUTORIAL_VIDEO_BUCKET, name: tutorial.video },
  picture: tutorial.picture
    ? { bucket: TUTORIAL_PICTURE_BUCKET, name: tutorial.picture }
    : null,
});

const tutorialJob = (
  manifest: Manifest,
  tutorial: Tutorial,
  config: MirrorConfig,
): RecordJob => ({
  entries: manifest.tutorials,
  key: tutorial.stem,
  ...tutorialFiles(tutorial),
  metadata: buildTutorialMetadata(tutorial, config),
});

/**
 * Publishes one Zenodo record, or skips it if its video is missing in
 * Supabase. Every step is safe to repeat: the manifest is saved right
 * after creating the Zenodo draft record, files already in it with the
 * right MD5 are not uploaded again, and a Zenodo draft record that a
 * stopped run already published is only recorded.
 */
async function mirrorRecord(ctx: Context, job: RecordJob): Promise<Outcome> {
  const video = await ctx.download(job.video.bucket, job.video.name);
  if (!video) {
    return {
      status: "skipped",
      message: `video ${job.video.name} not in Supabase, skipped`,
    };
  }
  const files = [video];
  if (job.picture) {
    const picture = await ctx.download(job.picture.bucket, job.picture.name);
    if (picture) files.push(picture);
    else ctx.log(`picture ${job.picture.name} not in Supabase, video only`);
  }

  let entry = job.entries[job.key];
  if (!entry) {
    const created = await ctx.zenodo
      .create(job.metadata)
      .catch((error: unknown) => {
        // Not retried: Zenodo may have created the draft record anyway.
        throw new Error(
          "Creating the Zenodo draft record failed. If Zenodo created it " +
            "anyway, delete it on the Zenodo website before rerunning.",
          { cause: error },
        );
      });
    entry = { depositionId: created.id, state: "draft", files: [] };
    job.entries[job.key] = entry;
    ctx.save();
    ctx.log(`created Zenodo draft record ${created.id}`);
  }

  let record = await ctx.zenodo.get(entry.depositionId);
  if (!record.submitted) {
    const bucketUrl = record.links.bucket;
    if (!bucketUrl)
      throw new Error(`Zenodo draft record ${record.id} has no file bucket`);
    for (const file of files) {
      const remote = record.files?.find((f) => f.filename === file.name);
      if (remote && normalizeChecksum(remote.checksum) === file.md5) continue;
      const uploaded = await ctx.zenodo.uploadFile(
        bucketUrl,
        file.name,
        file.path,
      );
      if (normalizeChecksum(uploaded.checksum) !== file.md5) {
        throw new Error(`Checksum mismatch after uploading ${file.name}`);
      }
      ctx.log(`uploaded ${file.name} (${(file.size / 1e6).toFixed(1)} MB)`);
    }
    record = await ctx.zenodo.publish(record.id, ctx.communityId);
  }

  job.entries[job.key] = {
    depositionId: record.id,
    state: "published",
    conceptRecId: record.conceptrecid,
    doi: record.doi,
    conceptDoi: record.conceptdoi,
    recordUrl: record.links.record_html ?? record.links.html,
    publishedAt: new Date().toISOString(),
    files: files.map(withoutPath),
  };
  ctx.save();
  return {
    status: "published",
    message: `published on Zenodo: ${record.doi ?? record.id}`,
  };
}

const withoutPath = ({ path: _path, ...file }: DownloadedFile): ManifestFile =>
  file;

/**
 * Downloads a linked tutorial's files and builds its manifest entry from
 * the exercise's Zenodo record. Throws if a file is missing in Supabase
 * or differs from the exercise's, so nothing is linked unchecked.
 */
async function linkTutorial(
  manifest: Manifest,
  tutorial: Tutorial,
  exerciseId: string,
  download: Download,
): Promise<ManifestEntry> {
  const { video, picture } = tutorialFiles(tutorial);
  const files: ManifestFile[] = [];
  for (const file of picture ? [video, picture] : [video]) {
    const downloaded = await download(file.bucket, file.name);
    if (!downloaded) {
      throw new Error(
        `Tutorial ${tutorial.stem}: ${file.bucket}/${file.name} not in Supabase`,
      );
    }
    files.push(withoutPath(downloaded));
  }
  return linkToExercise(
    tutorial.stem,
    exerciseId,
    manifest.exercises[exerciseId],
    files,
  );
}

/**
 * Checks every pending linked tutorial, then writes them all to the
 * manifest. One mismatch stops the run before any tutorial is recorded.
 * Needs no Zenodo calls: the exercise's Zenodo record is already published.
 */
async function linkTutorials(
  manifest: Manifest,
  linked: Tutorial[],
  download: DownloadTo,
  save: () => void,
  verb = "linked",
): Promise<void> {
  const entries: [Tutorial, string, ManifestEntry][] = [];
  for (const tutorial of linked) {
    const exerciseId = exerciseOf(tutorial);
    const entry = await withTempDir((dir) =>
      linkTutorial(manifest, tutorial, exerciseId, (bucket, name) =>
        download(bucket, name, dir),
      ),
    );
    entries.push([tutorial, exerciseId, entry]);
  }
  for (const [tutorial, exerciseId, entry] of entries) {
    manifest.tutorials[tutorial.stem] = entry;
    console.log(
      `tutorial ${tutorial.stem}: ${verb} to exercise ${exerciseId}: ` +
        `${entry.doi ?? entry.depositionId}`,
    );
  }
  if (entries.length) save();
}

/**
 * Adds the tutorial keyword to the exercise records that linked tutorials
 * point to. Checks every linked tutorial in the manifest, not only those
 * linked in this run, so a rerun finishes an interrupted run. Returns how
 * many Zenodo records got the keyword.
 */
async function tagExerciseRecords(
  zenodo: ZenodoClient,
  manifest: Manifest,
  linked: Tutorial[],
): Promise<number> {
  let tagged = 0;
  for (const tutorial of linked) {
    const entry = manifest.tutorials[tutorial.stem];
    if (entry?.state !== "published") continue;
    if (await zenodo.addKeyword(entry.depositionId, TUTORIAL_KEYWORD)) {
      tagged++;
      console.log(
        `tutorial ${tutorial.stem}: added the keyword "${TUTORIAL_KEYWORD}" ` +
          `to Zenodo record ${entry.depositionId} (exercise ${exerciseOf(tutorial)})`,
      );
    }
  }
  return tagged;
}

/** The exercise whose Zenodo record holds a linked tutorial's files. */
function exerciseOf(tutorial: Tutorial): string {
  const exerciseId = TUTORIAL_RECORDS[tutorial.stem];
  if (!exerciseId) throw new Error(`Tutorial ${tutorial.stem} is not linked`);
  return exerciseId;
}

function partition<T>(items: T[], test: (item: T) => boolean): [T[], T[]] {
  return [items.filter(test), items.filter((item) => !test(item))];
}

type Pending = {
  exercises: Exercise[];
  linked: Tutorial[];
  own: Tutorial[];
};

/**
 * Prints what a run would do. Checks only that the Supabase files exist,
 * except for linked tutorials, whose files are downloaded and compared
 * with the exercise's. Like a real run, it stops creating Zenodo records
 * after `limit` entries that have a video.
 */
async function dryRun(
  http: HttpClient,
  supabaseUrl: string,
  manifest: Manifest,
  config: MirrorConfig,
  pending: Pending,
  limit: number,
): Promise<void> {
  const exists = (bucket: string, name: string): Promise<boolean> =>
    http.request(publicUrl(supabaseUrl, bucket, name), { method: "HEAD" }).then(
      () => true,
      () => false,
    );
  const jobs = [
    ...pending.exercises.map((exercise) => ({
      label: `exercise ${exercise.id}`,
      job: exerciseJob(manifest, exercise, config),
    })),
    ...pending.own.map((tutorial) => ({
      label: `tutorial ${tutorial.stem}`,
      job: tutorialJob(manifest, tutorial, config),
    })),
  ];
  const skipped: string[] = [];
  let toPublish = 0;
  for (const { label, job } of jobs) {
    if (toPublish >= limit) break;
    const entry = job.entries[job.key];
    const videoExists = await exists(job.video.bucket, job.video.name);
    if (videoExists) toPublish++;
    else skipped.push(job.key);
    const missing = [
      !videoExists && "video",
      job.picture &&
        !(await exists(job.picture.bucket, job.picture.name)) &&
        "picture",
    ].filter(Boolean);
    console.log(
      `${label}: ` +
        (!videoExists
          ? "skip"
          : entry
            ? `finish Zenodo draft record ${entry.depositionId}`
            : "create Zenodo draft record") +
        (missing.length ? ` (missing in Supabase: ${missing.join(", ")})` : ""),
    );
  }
  // A real run publishes the exercises first; their links can only be
  // checked after that.
  const exerciseIds = new Set(pending.exercises.map((exercise) => exercise.id));
  const [later, checkable] = partition(pending.linked, (tutorial) =>
    exerciseIds.has(exerciseOf(tutorial)),
  );
  for (const tutorial of later) {
    console.log(
      `tutorial ${tutorial.stem}: link to exercise ${exerciseOf(tutorial)} ` +
        "once it is published (checked in the real run)",
    );
  }
  // Checks the links on a copy: a dry run never writes the manifest.
  await linkTutorials(
    { ...manifest, tutorials: { ...manifest.tutorials } },
    checkable,
    (bucket, name, dir) => downloadFile(http, supabaseUrl, bucket, name, dir),
    () => {},
    "files match, would link",
  );
  console.log(
    `the real run adds the keyword "${TUTORIAL_KEYWORD}" to the Zenodo ` +
      "record of each linked tutorial that lacks it",
  );
  printSummary("would publish", toPublish, pending.linked.length, skipped);
}

/** Lists the skipped entries, so missing videos show up on every run. */
function printSummary(
  verb: string,
  published: number,
  linked: number,
  skipped: string[],
): void {
  console.log(
    `${verb} ${published}, linked ${linked} tutorials, ` +
      `skipped ${skipped.length}` +
      (skipped.length
        ? ` (video missing in Supabase): ${skipped.join(", ")}`
        : ""),
  );
}

async function main(): Promise<void> {
  const cli = parseCli();
  const envFile = join(MEDIA_LIBRARY_DIR, cli.envFile ?? ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  else if (cli.envFile) throw new Error(`Env file ${envFile} not found`);
  const config = readJson(
    join(MEDIA_LIBRARY_DIR, "zenodo.config.json"),
  ) as MirrorConfig;
  const supabaseUrl = requireEnv("SUPABASE_URL");
  const instance = parseZenodoUrl(requireEnv("ZENODO_URL"));
  if (!isSandbox(instance) && !cli.dryRun && !cli.yes) {
    throw new Error(`Writing to ${instance.host} (not a sandbox) needs --yes`);
  }
  console.log(`Supabase: ${supabaseUrl}`);
  console.log(`Zenodo:   ${instance.url}${cli.dryRun ? " (dry run)" : ""}`);

  const path = manifestPath(MEDIA_LIBRARY_DIR, instance.host);
  const manifest = loadManifest(path, instance.url);
  const selected = (key: string) => !cli.only || cli.only.has(key);
  const exercises = parseExercises(readJson(EXERCISES_JSON)).filter(
    (exercise) => selected(exercise.id),
  );
  const allTutorials = parseTutorials(
    readJson(TUTORIALS_JSON),
    readJson(SECTIONS_JSON),
  );
  checkTutorialRecords(allTutorials);
  const tutorials = allTutorials.filter((tutorial) => selected(tutorial.stem));
  const pendingTutorials = tutorials.filter(
    (tutorial) => manifest.tutorials[tutorial.stem]?.state !== "published",
  );
  const linkedTutorials = tutorials.filter(
    (tutorial) => TUTORIAL_RECORDS[tutorial.stem] !== null,
  );
  const pending: Pending = {
    exercises: exercises.filter(
      (exercise) => manifest.exercises[exercise.id]?.state !== "published",
    ),
    linked: pendingTutorials.filter((t) => TUTORIAL_RECORDS[t.stem] !== null),
    own: pendingTutorials.filter((t) => TUTORIAL_RECORDS[t.stem] === null),
  };
  const toCreate = pending.exercises.length + pending.own.length;
  const target = Math.min(cli.limit, toCreate);
  console.log(
    `${exercises.length} exercises with a video, ` +
      `${exercises.length - pending.exercises.length} already published on Zenodo, ` +
      `${pending.exercises.length} to do`,
  );
  console.log(
    `${tutorials.length} tutorials, ` +
      `${tutorials.length - pendingTutorials.length} already in the manifest, ` +
      `${pending.linked.length} to link to an exercise, ` +
      `${pending.own.length} to publish`,
  );
  console.log(`New Zenodo records this run: up to ${target}`);

  const downloadHttp = createHttpClient({ minIntervalMs: 0, maxRetries: 4 });
  if (cli.dryRun) {
    return dryRun(
      downloadHttp,
      supabaseUrl,
      manifest,
      config,
      pending,
      cli.limit,
    );
  }
  const save = () => saveManifest(path, manifest);
  const download = (bucket: string, name: string, dir: string) =>
    downloadFile(downloadHttp, supabaseUrl, bucket, name, dir);
  const zenodo = createZenodoClient(
    createHttpClient({
      minIntervalMs: ZENODO_MIN_INTERVAL_MS,
      maxRetries: 5,
      headers: { Authorization: `Bearer ${requireEnv("ZENODO_TOKEN")}` },
    }),
    instance.apiUrl,
  );
  const communitySlug = process.env.ZENODO_COMMUNITY || undefined;
  const communityId = communitySlug
    ? await zenodo.communityId(communitySlug)
    : undefined;
  console.log(`Zenodo community: ${communitySlug ?? "none"}`);

  // Stop at the first error: rerunning resumes, and continuing after an auth
  // or quota error would only repeat it. The summary prints either way.
  // Exercises come first, so a linked tutorial finds its exercise published.
  const skipped: string[] = [];
  let published = 0;
  let linked = 0;
  let tagged = 0;
  const runJobs = async (
    jobs: { label: string; job: RecordJob }[],
  ): Promise<void> => {
    for (const { label, job } of jobs) {
      if (published >= target) break;
      const prefix = `[${published + 1}/${target}] ${label}:`;
      const outcome = await withTempDir((dir) =>
        mirrorRecord(
          {
            zenodo,
            save,
            communityId,
            download: (bucket, name) => download(bucket, name, dir),
            log: (message) => console.log(`${prefix} ${message}`),
          },
          job,
        ),
      );
      console.log(`${prefix} ${outcome.message}`);
      if (outcome.status === "published") published++;
      else skipped.push(job.key);
    }
  };
  try {
    await runJobs(
      pending.exercises.map((exercise) => ({
        label: `exercise ${exercise.id}`,
        job: exerciseJob(manifest, exercise, config),
      })),
    );
    await linkTutorials(manifest, pending.linked, download, save);
    linked = pending.linked.length;
    tagged = await tagExerciseRecords(zenodo, manifest, linkedTutorials);
    await runJobs(
      pending.own.map((tutorial) => ({
        label: `tutorial ${tutorial.stem}`,
        job: tutorialJob(manifest, tutorial, config),
      })),
    );
  } finally {
    printSummary("published", published, linked, skipped);
    console.log(
      `added the keyword "${TUTORIAL_KEYWORD}" to ${tagged} exercise records`,
    );
  }
}

/** Runs `fn` with a temp dir for downloads, removed after. */
async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "mirror-supabase-to-zenodo-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  if (error instanceof Error && error.cause instanceof Error) {
    console.error(`Cause: ${error.cause.message}`);
  }
  process.exitCode = 1;
});
