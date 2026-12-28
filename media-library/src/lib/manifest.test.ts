import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadManifest, saveManifest, type ManifestEntry } from "./manifest.ts";

const zenodoUrl = "https://zenodo.org";
const entry = (depositionId: number): ManifestEntry => ({
  depositionId,
  state: "published",
  files: [],
});

function withFile(fn: (path: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "manifest-test-"));
  try {
    fn(join(dir, "manifest.zenodo.org.json"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("manifest", () => {
  it("loads a manifest written before the tutorials section", () => {
    withFile((path) => {
      writeFileSync(
        path,
        JSON.stringify({ zenodoUrl, exercises: { "1": entry(1) } }),
      );
      assert.deepEqual(loadManifest(path, zenodoUrl), {
        zenodoUrl,
        exercises: { "1": entry(1) },
        tutorials: {},
      });
    });
  });

  it("keeps the exercises output and adds tutorials sorted by stem", () => {
    withFile((path) => {
      const exercises = { "10": entry(10), "2": entry(2) };
      saveManifest(path, { zenodoUrl, exercises, tutorials: {} });
      const before = JSON.parse(readFileSync(path, "utf8")) as {
        exercises: unknown;
      };

      saveManifest(path, {
        zenodoUrl,
        exercises,
        tutorials: { Liegestuetz: entry(3), Kniebeuge: entry(30) },
      });
      const after = JSON.parse(readFileSync(path, "utf8")) as {
        exercises: unknown;
        tutorials: Record<string, unknown>;
      };
      assert.deepEqual(after.exercises, before.exercises);
      assert.deepEqual(Object.keys(after.exercises as object), ["2", "10"]);
      assert.deepEqual(Object.keys(after.tutorials), [
        "Kniebeuge",
        "Liegestuetz",
      ]);
    });
  });
});
