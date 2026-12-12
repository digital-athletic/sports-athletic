import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHttpClient, HttpError } from "./http.ts";
import { json, stubFetch } from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const http = createHttpClient({ minIntervalMs: 0, maxRetries: 1 });
const url = "https://example.org/x";

describe("createHttpClient", () => {
  it("sends its own user agent, which zenodo.org requires", async () => {
    fetchStub.respond(json({}));
    await http.request(url);
    assert.match(
      fetchStub.calls[0]?.headers["user-agent"] ?? "",
      /^sports-athletic-media-library /,
    );
  });

  it("retries a GET after a server error", async () => {
    fetchStub.respond(json({}, 503), json({ ok: true }));
    assert.deepEqual(await http.json(url), { ok: true });
    assert.equal(fetchStub.calls.length, 2);
  });

  it("does not retry a POST after a server error", async () => {
    fetchStub.respond(json({}, 504));
    await assert.rejects(
      http.request(url, { method: "POST" }),
      (error: unknown) => error instanceof HttpError && error.status === 504,
    );
    assert.equal(fetchStub.calls.length, 1);
  });

  it("does not retry a POST after a network error", async () => {
    fetchStub.respond(new TypeError("fetch failed"));
    await assert.rejects(http.request(url, { method: "POST" }), TypeError);
    assert.equal(fetchStub.calls.length, 1);
  });

  it("retries a POST after a rate limit", async () => {
    const limited = new Response("", {
      status: 429,
      headers: { "retry-after": "1" },
    });
    fetchStub.respond(limited, json({ ok: true }));
    assert.deepEqual(await http.json(url, { method: "POST" }), { ok: true });
    assert.equal(fetchStub.calls.length, 2);
  });

  it("does not retry a GET that opts out of server error retries", async () => {
    fetchStub.respond(json({}, 500));
    await assert.rejects(
      http.request(url, { retryServerErrors: false }),
      HttpError,
    );
    assert.equal(fetchStub.calls.length, 1);
  });
});
