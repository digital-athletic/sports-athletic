import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHttpClient, HttpError } from "./http.ts";
import { downloadFile } from "./supabase.ts";
import { json, stubFetch } from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const http = createHttpClient({
  minIntervalMs: 0,
  maxRetries: 0,
  timeoutMs: 60_000,
});

const download = async () => {
  const dir = await mkdtemp(join(tmpdir(), "supabase-test-"));
  try {
    return await downloadFile(http, "https://x.supabase.co", "b", "1.jpg", dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

describe("downloadFile", () => {
  for (const status of [400, 404]) {
    it(`treats ${status} as a missing file`, async () => {
      fetchStub.respond(json({}, status));
      assert.equal(await download(), undefined);
    });
  }

  for (const status of [401, 403, 429]) {
    it(`throws on ${status}`, async () => {
      fetchStub.respond(json({}, status));
      await assert.rejects(
        download(),
        (error: unknown) =>
          error instanceof HttpError && error.status === status,
      );
    });
  }

  it("downloads and hashes the file", async () => {
    fetchStub.respond(new Response("abc"));
    const file = await download();
    assert.equal(file?.size, 3);
    assert.equal(file?.md5, "900150983cd24fb0d6963f7d28e17f72");
  });
});
