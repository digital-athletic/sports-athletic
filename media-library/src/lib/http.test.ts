import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHttpClient, HttpError } from "./http.ts";
import {
  brokenBody,
  HANG,
  json,
  stallingBody,
  stubFetch,
} from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const http = createHttpClient({
  minIntervalMs: 0,
  maxRetries: 1,
  timeoutMs: 50,
});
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

  it("times out a stalled GET and retries it", async () => {
    fetchStub.respond(HANG, json({ ok: true }));
    assert.deepEqual(await http.json(url), { ok: true });
    assert.equal(fetchStub.calls.length, 2);
  });

  it("times out a stalled POST without retrying it", async () => {
    fetchStub.respond(HANG);
    await assert.rejects(
      http.request(url, { method: "POST" }),
      (error: unknown) =>
        error instanceof DOMException && error.name === "TimeoutError",
    );
    assert.equal(fetchStub.calls.length, 1);
  });

  it("retries a GET whose body stalls after the headers", async () => {
    fetchStub.respond(stallingBody('{"ok":'), json({ ok: true }));
    assert.deepEqual(await http.json(url), { ok: true });
    assert.equal(fetchStub.calls.length, 2);
  });

  it("retries a GET whose body breaks off", async () => {
    fetchStub.respond(brokenBody('{"ok":'), json({ ok: true }));
    assert.deepEqual(await http.json(url), { ok: true });
    assert.equal(fetchStub.calls.length, 2);
  });

  it("does not retry a POST whose body breaks off", async () => {
    fetchStub.respond(brokenBody('{"ok":'));
    await assert.rejects(http.json(url, { method: "POST" }), /terminated/);
    assert.equal(fetchStub.calls.length, 1);
  });

  it("does not retry a body that is not JSON", async () => {
    fetchStub.respond(new Response("<html>"));
    await assert.rejects(http.json(url), SyntaxError);
    assert.equal(fetchStub.calls.length, 1);
  });

  it("limits retries per request", async () => {
    fetchStub.respond(json({}, 503));
    await assert.rejects(http.request(url, { maxRetries: 0 }), HttpError);
    assert.equal(fetchStub.calls.length, 1);
  });
});
