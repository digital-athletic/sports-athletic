import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHttpClient, HttpError } from "./http.ts";
import { downloadFile } from "./supabase.ts";
import {
  brokenBody,
  json,
  stallingBody,
  stubFetch,
} from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const http = createHttpClient({
  minIntervalMs: 0,
  maxRetries: 0,
  timeoutMs: 60_000,
});

const retryingHttp = createHttpClient({
  minIntervalMs: 0,
  maxRetries: 1,
  timeoutMs: 50,
});

const download = async (client = http) => {
  const dir = await mkdtemp(join(tmpdir(), "supabase-test-"));
  try {
    const file = await downloadFile(
      client,
      "https://x.supabase.co",
      "b",
      "1.jpg",
      dir,
    );
    // Read the file before the folder is removed.
    return file && { ...file, content: await readFile(file.path, "utf8") };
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

  it("starts over in a fresh file when the body breaks off", async () => {
    fetchStub.respond(brokenBody("xyz-partial"), new Response("abc"));
    const file = await download(retryingHttp);
    assert.equal(file?.content, "abc");
    assert.equal(file?.size, 3);
    assert.equal(file?.md5, "900150983cd24fb0d6963f7d28e17f72");
  });

  it("starts over when the body stalls", async () => {
    fetchStub.respond(stallingBody("xyz-partial"), new Response("abc"));
    const file = await download(retryingHttp);
    assert.equal(file?.content, "abc");
    assert.equal(file?.md5, "900150983cd24fb0d6963f7d28e17f72");
  });
});
