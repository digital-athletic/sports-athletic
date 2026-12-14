/**
 * Copies the exercise videos (and their pictures) from the public Supabase
 * buckets to Zenodo, one Zenodo record per exercise, and tracks the Zenodo
 * records in media-library/manifest.<zenodo host>.json. A one-time copy: exercises
 * already published on Zenodo are skipped. Safe to stop and rerun at any time.
 *
 * Usage (in the media-library container or package, see media-library/README.md):
 *   pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --dry-run
 *   pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --limit 3
 *   pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --yes
 *
 * Options:
 *   --env <path>         Env file to load, relative to media-library/ (default .env)
 *   --dry-run            Only print what would happen; no downloads, no Zenodo calls
 *   --limit <n>          Publish at most n exercises on Zenodo. Exercises whose
 *                        video is missing in Supabase are skipped and do not count
 *   --only <id,id,...>   Handle only these exercise ids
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
} from "./lib/manifest.ts";
import {
  downloadFile,
  publicUrl,
  type DownloadedFile,
} from "./lib/supabase.ts";
import {
  createZenodoClient,
  isSandbox,
  normalizeChecksum,
  parseZenodoUrl,
  type ZenodoClient,
} from "./lib/zenodo.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MEDIA_LIBRARY_DIR = join(ROOT, "media-library");
const EXERCISES_JSON = join(
  ROOT,
  "athlete-mobile/assets/data/generator/Exercises.json",
);

/** About 80 requests per minute and 4,800 per hour, below Zenodo's limits. */
const ZENODO_MIN_INTERVAL_MS = 750;

/**
 * Time limits per attempt, so a stalled connection cannot hang the run.
 * A download of up to about 25 MB with 2 retries fails after about 15
 * minutes; the dry run's HEAD checks need no body.
 */
const ZENODO_TIMEOUT_MS = 2 * 60_000;
const DOWNLOAD_TIMEOUT_MS = 5 * 60_000;
const DOWNLOAD_MAX_RETRIES = 2;
const HEAD_TIMEOUT_MS = 30_000;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Environment variable ${name} is not set`);
  return value;
}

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

type Context = {
  zenodo: ZenodoClient;
  manifest: Manifest;
  save: () => void;
  config: MirrorConfig;
  communityId?: string;
  download: (
    bucket: string,
    name: string,
  ) => Promise<DownloadedFile | undefined>;
  log: (message: string) => void;
};

/** What happened to one exercise in a run. */
type Outcome = { status: "published" | "skipped"; message: string };

/**
 * Publishes one exercise on Zenodo, or skips it if its video is missing
 * in Supabase. Every step is safe to repeat: the
 * manifest is saved right after creating the Zenodo draft record, files
 * already in it with the right MD5 are not uploaded again, and a Zenodo
 * draft record that a stopped run already published is only recorded.
 */
async function mirrorExercise(
  ctx: Context,
  exercise: Exercise,
): Promise<Outcome> {
  const video = await ctx.download(VIDEO_BUCKET, exercise.video);
  if (!video) {
    return {
      status: "skipped",
      message: `video ${exercise.video} not in Supabase, skipped`,
    };
  }
  const files = [video];
  if (exercise.picture) {
    const picture = await ctx.download(PICTURE_BUCKET, exercise.picture);
    if (picture) files.push(picture);
    else ctx.log(`picture ${exercise.picture} not in Supabase, video only`);
  }

  let entry = ctx.manifest.exercises[exercise.id];
  if (!entry) {
    const created = await ctx.zenodo
      .create(buildMetadata(exercise, ctx.config))
      .catch((error: unknown) => {
        // Not retried: Zenodo may have created the draft record anyway.
        throw new Error(
          "Creating the Zenodo draft record failed. If Zenodo created it " +
            "anyway, delete it on the Zenodo website before rerunning.",
          { cause: error },
        );
      });
    entry = { depositionId: created.id, state: "draft", files: [] };
    ctx.manifest.exercises[exercise.id] = entry;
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

  ctx.manifest.exercises[exercise.id] = {
    depositionId: record.id,
    state: "published",
    conceptRecId: record.conceptrecid,
    doi: record.doi,
    conceptDoi: record.conceptdoi,
    recordUrl: record.links.record_html ?? record.links.html,
    publishedAt: new Date().toISOString(),
    files: files.map(({ path: _path, ...file }) => file),
  };
  ctx.save();
  return {
    status: "published",
    message: `published on Zenodo: ${record.doi ?? record.id}`,
  };
}

/**
 * Prints what a run would do, checking only that the Supabase files exist.
 * Like a real run, it stops after `limit` exercises that have a video.
 */
async function dryRun(
  http: HttpClient,
  supabaseUrl: string,
  manifest: Manifest,
  pending: Exercise[],
  limit: number,
): Promise<void> {
  const exists = (bucket: string, name: string): Promise<boolean> =>
    http
      .request(publicUrl(supabaseUrl, bucket, name), {
        method: "HEAD",
        timeoutMs: HEAD_TIMEOUT_MS,
      })
      .then(
        () => true,
        () => false,
      );
  const skipped: string[] = [];
  let toPublish = 0;
  for (const exercise of pending) {
    if (toPublish >= limit) break;
    const entry = manifest.exercises[exercise.id];
    const videoExists = await exists(VIDEO_BUCKET, exercise.video);
    if (videoExists) toPublish++;
    else skipped.push(exercise.id);
    const missing = [
      !videoExists && "video",
      exercise.picture &&
        !(await exists(PICTURE_BUCKET, exercise.picture)) &&
        "picture",
    ].filter(Boolean);
    console.log(
      `exercise ${exercise.id}: ` +
        (!videoExists
          ? "skip"
          : entry
            ? `finish Zenodo draft record ${entry.depositionId}`
            : "create Zenodo draft record") +
        (missing.length ? ` (missing in Supabase: ${missing.join(", ")})` : ""),
    );
  }
  printSummary("would publish", toPublish, skipped);
}

/** Lists the skipped exercises, so missing videos show up on every run. */
function printSummary(
  verb: string,
  published: number,
  skipped: string[],
): void {
  console.log(
    `${verb} ${published}, skipped ${skipped.length}` +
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
  const config = JSON.parse(
    readFileSync(join(MEDIA_LIBRARY_DIR, "zenodo.config.json"), "utf8"),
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
  const exercises = parseExercises(
    JSON.parse(readFileSync(EXERCISES_JSON, "utf8")),
  ).filter((exercise) => !cli.only || cli.only.has(exercise.id));
  const pending = exercises.filter(
    (exercise) => manifest.exercises[exercise.id]?.state !== "published",
  );
  const target = Math.min(cli.limit, pending.length);
  console.log(
    `${exercises.length} exercises with a video, ` +
      `${exercises.length - pending.length} already published on Zenodo, ` +
      `${pending.length} to do, this run: up to ${target}`,
  );

  const downloadHttp = createHttpClient({
    minIntervalMs: 0,
    maxRetries: DOWNLOAD_MAX_RETRIES,
    timeoutMs: DOWNLOAD_TIMEOUT_MS,
  });
  if (cli.dryRun) {
    return dryRun(downloadHttp, supabaseUrl, manifest, pending, cli.limit);
  }
  if (target === 0) return;

  const zenodo = createZenodoClient(
    createHttpClient({
      minIntervalMs: ZENODO_MIN_INTERVAL_MS,
      maxRetries: 5,
      timeoutMs: ZENODO_TIMEOUT_MS,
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
  const skipped: string[] = [];
  let published = 0;
  try {
    for (const exercise of pending) {
      if (published >= target) break;
      const prefix = `[${published + 1}/${target}] exercise ${exercise.id}:`;
      const outcome = await mirrorInTempDir(exercise, (dir) => ({
        zenodo,
        manifest,
        save: () => saveManifest(path, manifest),
        config,
        communityId,
        download: (bucket, name) =>
          downloadFile(downloadHttp, supabaseUrl, bucket, name, dir),
        log: (message) => console.log(`${prefix} ${message}`),
      }));
      console.log(`${prefix} ${outcome.message}`);
      if (outcome.status === "published") published++;
      else skipped.push(exercise.id);
    }
  } finally {
    printSummary("published", published, skipped);
  }
}

/** Runs mirrorExercise with a temp dir for the downloads, removed after. */
async function mirrorInTempDir(
  exercise: Exercise,
  context: (dir: string) => Context,
): Promise<Outcome> {
  const dir = await mkdtemp(join(tmpdir(), "mirror-supabase-to-zenodo-"));
  try {
    return await mirrorExercise(context(dir), exercise);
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
