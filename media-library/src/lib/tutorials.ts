/**
 * Tutorials from the app's tutorials.json and sections.json, and how each
 * one maps to a Zenodo record. Most tutorials have the same video and
 * picture as an exercise already on Zenodo: they link to that exercise's
 * Zenodo record instead of getting a record of their own.
 */
import {
  escapeHtml,
  PICTURE_BUCKET,
  VIDEO_BUCKET,
  type MirrorConfig,
} from "./exercises.ts";
import type { ManifestEntry, ManifestFile } from "./manifest.ts";
import type { DepositionMetadata } from "./zenodo.ts";

export const TUTORIAL_VIDEO_BUCKET = "tutorial_videos";
export const TUTORIAL_PICTURE_BUCKET = "tutorial_pictures";

/**
 * Keyword of every Zenodo record that holds a tutorial, including the
 * exercise records that tutorials link to, so it lists all tutorials in
 * the Zenodo community.
 */
export const TUTORIAL_KEYWORD = "tutorial video";

/**
 * Which exercise's Zenodo record holds each tutorial's files, keyed by the
 * tutorial's file stem; null means the tutorial gets its own Zenodo record.
 * Several exercises share files (Kniebeuge also matches exercises 25 and
 * 1022), so the table names the technique or info exercise.
 */
export const TUTORIAL_RECORDS: Readonly<Record<string, string | null>> = {
  Kreuzheben: "29",
  Kniebeuge: "30",
  Bankdruecken: "309",
  VorgebeugtesRudern: "310",
  Schulterfrontdruecken: "311",
  "KH-Anheben_sitzen": "312",
  "KH-Anheben_liegen": "313",
  "KH-Anheben_stehen": "314",
  ErklaerungSWR2: "612",
  ErklaerungMaxKraft: "613",
  ErklaerungSK: "614",
  ErklaerungSA: "615",
  Liegestuetz: null,
  Beinachse: null,
};

export type Tutorial = {
  /** Video file name without extension, the tutorial's key in the manifest. */
  stem: string;
  /** German title; null for the section tutorials, whose title is an i18n key. */
  title: string | null;
  /** File name in the tutorial video bucket. */
  video: string;
  /** File name in the tutorial picture bucket. */
  picture: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The app stores `tutorialVideos/<file>`; the bucket holds `<file>`. */
const fileName = (value: unknown): string | null =>
  typeof value === "string" && value !== ""
    ? (value.split("/").pop() ?? null)
    : null;

function toTutorial(item: unknown, title: string | null): Tutorial {
  const video = isRecord(item) ? fileName(item.video) : null;
  if (!isRecord(item) || video === null) {
    throw new Error(`Invalid tutorial entry: ${JSON.stringify(item)}`);
  }
  return {
    stem: video.replace(/\.[^.]+$/, ""),
    title,
    video,
    picture: fileName(item.picture),
  };
}

/**
 * The tutorials of the tutorial list (tutorials.json) and of the section
 * pages (SECTIONS_VIDEOS in sections.json), sorted by stem.
 */
export function parseTutorials(
  tutorialsRaw: unknown,
  sectionsRaw: unknown,
): Tutorial[] {
  if (!Array.isArray(tutorialsRaw)) {
    throw new Error("tutorials.json is not an array");
  }
  const sectionVideos =
    isRecord(sectionsRaw) && isRecord(sectionsRaw.SECTIONS_VIDEOS)
      ? Object.values(sectionsRaw.SECTIONS_VIDEOS)
      : undefined;
  if (!sectionVideos) {
    throw new Error("sections.json has no SECTIONS_VIDEOS");
  }
  const tutorials = [
    ...tutorialsRaw.map((item: unknown) =>
      toTutorial(
        item,
        isRecord(item) &&
          isRecord(item.title) &&
          typeof item.title.default === "string"
          ? item.title.default
          : null,
      ),
    ),
    ...sectionVideos.map((item) => toTutorial(item, null)),
  ];
  return tutorials.sort((a, b) => a.stem.localeCompare(b.stem, "en"));
}

/** Throws unless the app's tutorials and TUTORIAL_RECORDS name the same stems. */
export function checkTutorialRecords(
  tutorials: Tutorial[],
  records: Readonly<Record<string, string | null>> = TUTORIAL_RECORDS,
): void {
  const stems = new Set(tutorials.map((tutorial) => tutorial.stem));
  const notInTable = [...stems].filter((stem) => !(stem in records));
  const notInApp = Object.keys(records).filter((stem) => !stems.has(stem));
  if (notInTable.length || notInApp.length) {
    throw new Error(
      "Tutorials in the app and TUTORIAL_RECORDS differ. " +
        `Not in the table: ${notInTable.join(", ") || "none"}. ` +
        `Not in the app: ${notInApp.join(", ") || "none"}.`,
    );
  }
}

const KIND_OF_BUCKET: Readonly<Record<string, "video" | "picture">> = {
  [VIDEO_BUCKET]: "video",
  [PICTURE_BUCKET]: "picture",
  [TUTORIAL_VIDEO_BUCKET]: "video",
  [TUTORIAL_PICTURE_BUCKET]: "picture",
};

/**
 * The manifest entry of a tutorial whose files are already in an
 * exercise's published Zenodo record: that record's ids, DOI and link,
 * with the tutorial's own Supabase files. Throws if the exercise is not
 * published or a tutorial file differs from the exercise file of the same
 * kind (video or picture).
 */
export function linkToExercise(
  stem: string,
  exerciseId: string,
  exercise: ManifestEntry | undefined,
  files: ManifestFile[],
): ManifestEntry {
  if (exercise?.state !== "published") {
    throw new Error(
      `Tutorial ${stem}: exercise ${exerciseId} is not published on Zenodo`,
    );
  }
  for (const file of files) {
    const kind = KIND_OF_BUCKET[file.bucket];
    const match = exercise.files.find((f) => KIND_OF_BUCKET[f.bucket] === kind);
    if (match?.md5 !== file.md5) {
      throw new Error(
        `Tutorial ${stem}: ${file.name} differs from the ${kind} of ` +
          `exercise ${exerciseId} (${match?.name ?? "none"})`,
      );
    }
  }
  const { files: _exerciseFiles, ...record } = exercise;
  return { ...record, files };
}

export function buildTutorialMetadata(
  tutorial: Tutorial,
  config: MirrorConfig,
): DepositionMetadata {
  const title = tutorial.title ?? tutorial.stem;
  const content = tutorial.picture ? "video and picture" : "video";
  return {
    upload_type: "video",
    title: `${title} (Sports Athletic tutorial)`,
    description: [
      `<p>Tutorial ${content} "${escapeHtml(title)}" from Sports Athletic, ` +
        `an open source training app: ` +
        `<a href="https://github.com/digital-athletic/sports-athletic">` +
        `github.com/digital-athletic/sports-athletic</a>.</p>`,
      config.descriptionFooter,
    ].join("\n"),
    creators: config.creators,
    access_right: "open",
    license: config.license,
    language: config.language,
    keywords: ["Sports Athletic", TUTORIAL_KEYWORD],
  };
}
