/**
 * The manifest records, per exercise and per tutorial, which Zenodo record
 * holds its files.
 * It is the mirror's memory: the script saves it right after creating a
 * Zenodo draft record and after publishing it, so an interrupted run
 * resumes where it stopped instead of creating duplicates.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";

export type ManifestFile = {
  bucket: string;
  name: string;
  size: number;
  md5: string;
  sha256: string;
};

export type ManifestEntry = {
  depositionId: number;
  /** "draft": a Zenodo draft record exists, but is not published yet. */
  state: "draft" | "published";
  conceptRecId?: string;
  doi?: string;
  conceptDoi?: string;
  recordUrl?: string;
  publishedAt?: string;
  /** Files of the published Zenodo record. */
  files: ManifestFile[];
};

export type Manifest = {
  /** Zenodo instance the Zenodo records live on, e.g. https://zenodo.org. */
  zenodoUrl: string;
  exercises: Record<string, ManifestEntry>;
  /**
   * Keyed by the tutorial's file stem. A tutorial whose files an exercise
   * already has points to that exercise's Zenodo record.
   */
  tutorials: Record<string, ManifestEntry>;
};

/** One manifest per Zenodo instance, named after its host. */
export const manifestPath = (dir: string, zenodoHost: string): string =>
  `${dir}/manifest.${zenodoHost}.json`;

export function loadManifest(path: string, zenodoUrl: string): Manifest {
  if (!existsSync(path)) return { zenodoUrl, exercises: {}, tutorials: {} };
  const manifest = JSON.parse(readFileSync(path, "utf8")) as Partial<Manifest>;
  if (manifest.zenodoUrl !== zenodoUrl) {
    throw new Error(
      `${path} belongs to ${manifest.zenodoUrl}, not ${zenodoUrl}`,
    );
  }
  return {
    zenodoUrl,
    exercises: manifest.exercises ?? {},
    tutorials: manifest.tutorials ?? {},
  };
}

/**
 * Writes atomically, exercises sorted by numeric id and tutorials by stem
 * for stable diffs.
 */
export function saveManifest(path: string, manifest: Manifest): void {
  const exercises = Object.fromEntries(
    Object.entries(manifest.exercises).sort(
      ([a], [b]) => Number(a) - Number(b),
    ),
  );
  const tutorials = Object.fromEntries(
    Object.entries(manifest.tutorials).sort(([a], [b]) =>
      a.localeCompare(b, "en"),
    ),
  );
  const tmp = `${path}.tmp`;
  writeFileSync(
    tmp,
    `${JSON.stringify({ zenodoUrl: manifest.zenodoUrl, exercises, tutorials }, null, 2)}\n`,
  );
  renameSync(tmp, path);
}
