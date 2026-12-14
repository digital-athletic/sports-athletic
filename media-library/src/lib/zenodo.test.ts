import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHttpClient } from "./http.ts";
import { createZenodoClient } from "./zenodo.ts";
import { json, stubFetch } from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const api = "https://sandbox.zenodo.org/api";
const zenodo = createZenodoClient(
  createHttpClient({ minIntervalMs: 0, maxRetries: 5, timeoutMs: 60_000 }),
  api,
  { publishRetryDelayMs: 0 },
);
const draft = { id: 7, submitted: false, links: {} };
const record = { id: 7, submitted: true, links: {} };
const submission = (status: string, id = "r1") => ({
  id,
  status,
  type: "community-submission",
});
const search = (...hits: unknown[]) => json({ hits: { hits } });

const DEPOSITION = `GET ${api}/deposit/depositions/7`;
const REVIEW = `GET ${api}/records/7/draft/review`;
const SEARCH = `GET ${api}/requests?q=topic.record%3A7`;
const CREATE = `PUT ${api}/records/7/draft/review`;
const SUBMIT = `POST ${api}/records/7/draft/actions/submit-review`;
const accept = (id = "r1") => `POST ${api}/requests/${id}/actions/accept`;

const calls = () =>
  fetchStub.calls.map((call) => `${call.method} ${call.url}`);

describe("publish into a Zenodo community", () => {
  it("creates, submits and accepts a request", async () => {
    fetchStub.respond(
      json(draft),
      json({}, 404),
      json(submission("created")),
      json(submission("submitted")),
      json(submission("accepted")),
      json(record),
    );
    assert.deepEqual(await zenodo.publish(7, "c1"), record);
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      CREATE,
      SUBMIT,
      accept(),
      DEPOSITION,
    ]);
  });

  it("finds the request in the search after the review 500", async () => {
    fetchStub.respond(
      json(draft),
      json({}, 500),
      search(submission("submitted")),
      json(submission("accepted")),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      SEARCH,
      accept(),
      DEPOSITION,
    ]);
  });

  it("creates a new request when the review request was declined", async () => {
    fetchStub.respond(
      json(draft),
      json(submission("declined", "old")),
      json(submission("created", "new")),
      json(submission("submitted", "new")),
      json(submission("accepted", "new")),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      CREATE,
      SUBMIT,
      accept("new"),
      DEPOSITION,
    ]);
  });

  it("does not create a request while the search lags behind a 500", async () => {
    fetchStub.respond(
      // The search does not show the request yet: try again later.
      json(draft),
      json({}, 500),
      search(),
      // Now it does.
      json(draft),
      json({}, 500),
      search(submission("created")),
      json(submission("submitted")),
      json(submission("accepted")),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      SEARCH,
      DEPOSITION,
      REVIEW,
      SEARCH,
      SUBMIT,
      accept(),
      DEPOSITION,
    ]);
  });

  it("reuses the request that a PUT answered with 504 created", async () => {
    fetchStub.respond(
      json(draft),
      json({}, 404),
      json({}, 504),
      json(draft),
      json(submission("created")),
      json(submission("submitted")),
      json(submission("accepted")),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      CREATE,
      DEPOSITION,
      REVIEW,
      SUBMIT,
      accept(),
      DEPOSITION,
    ]);
  });

  it("continues with accept after a 504 on submit", async () => {
    fetchStub.respond(
      json(draft),
      json(submission("created")),
      json({}, 504),
      json(draft),
      json({}, 500),
      search(submission("submitted")),
      json(submission("accepted")),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(calls(), [
      DEPOSITION,
      REVIEW,
      SUBMIT,
      DEPOSITION,
      REVIEW,
      SEARCH,
      accept(),
      DEPOSITION,
    ]);
  });

  it("stops after a 504 on accept once the record is published", async () => {
    fetchStub.respond(
      json(draft),
      json(submission("submitted")),
      json({}, 504),
      json(record),
    );
    assert.deepEqual(await zenodo.publish(7, "c1"), record);
    assert.deepEqual(calls(), [DEPOSITION, REVIEW, accept(), DEPOSITION]);
  });

  it("does not retry a declined request", async () => {
    fetchStub.respond(
      json(draft),
      json(submission("submitted")),
      json(submission("declined")),
    );
    await assert.rejects(zenodo.publish(7, "c1"), /is declined/);
    assert.equal(fetchStub.calls.length, 3);
  });

  it("gives up after three retries", async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      fetchStub.respond(json({}, 503));
    }
    await assert.rejects(zenodo.publish(7, "c1"), /HTTP 503/);
    // One GET per try: inside publish, the HTTP client does not retry.
    assert.deepEqual(calls(), Array(4).fill(DEPOSITION));
  });
});

describe("publish without a Zenodo community", () => {
  const PUBLISH = `POST ${api}/deposit/depositions/7/actions/publish`;

  it("stops after a 504 on publish once the record is published", async () => {
    fetchStub.respond(json(draft), json({}, 504), json(record));
    assert.deepEqual(await zenodo.publish(7), record);
    assert.deepEqual(calls(), [DEPOSITION, PUBLISH, DEPOSITION]);
  });

  it("publishes again after a 504 that did not publish", async () => {
    fetchStub.respond(
      json(draft),
      json({}, 504),
      json(draft),
      json(record),
      json(record),
    );
    await zenodo.publish(7);
    assert.deepEqual(calls(), [
      DEPOSITION,
      PUBLISH,
      DEPOSITION,
      PUBLISH,
      DEPOSITION,
    ]);
  });
});
