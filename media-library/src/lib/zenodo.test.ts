import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHttpClient } from "./http.ts";
import { createZenodoClient, RECORD_MEDIA_TYPE } from "./zenodo.ts";
import { json, stubFetch } from "./fetch-stub.test-helper.ts";

const fetchStub = stubFetch();
const api = "https://sandbox.zenodo.org/api";
const zenodo = createZenodoClient(
  createHttpClient({ minIntervalMs: 0, maxRetries: 5 }),
  api,
);
const accepted = { id: "r1", status: "accepted" };
const record = { id: 7, submitted: true, links: {} };

describe("publish into a Zenodo community", () => {
  it("falls back to the request search without retrying the review 500", async () => {
    fetchStub.respond(
      json({}, 500),
      json({ hits: { hits: [{ ...accepted, type: "community-submission" }] } }),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(
      fetchStub.calls.map((call) => call.url),
      [
        `${api}/records/7/draft/review`,
        `${api}/requests?q=topic.record%3A7`,
        `${api}/deposit/depositions/7`,
      ],
    );
  });

  it("creates a new request when the review request was declined", async () => {
    fetchStub.respond(
      json({ id: "old", status: "declined", type: "community-submission" }),
      json({ id: "new", status: "created" }),
      json({ id: "new", status: "submitted" }),
      json({ id: "new", status: "accepted" }),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(
      fetchStub.calls.map((call) => `${call.method} ${call.url}`),
      [
        `GET ${api}/records/7/draft/review`,
        `PUT ${api}/records/7/draft/review`,
        `POST ${api}/records/7/draft/actions/submit-review`,
        `POST ${api}/requests/new/actions/accept`,
        `GET ${api}/deposit/depositions/7`,
      ],
    );
  });
});

describe("addKeyword", () => {
  const published = (keywords: string[]) =>
    json({ ...record, metadata: { keywords } });

  it("does nothing when the Zenodo record has the keyword", async () => {
    fetchStub.respond(published(["exercise video", "tutorial video"]));
    assert.equal(await zenodo.addKeyword(7, "tutorial video"), false);
    assert.equal(fetchStub.calls.length, 1);
  });

  it("adds the keyword through an edit draft and keeps the other metadata", async () => {
    const draft = {
      id: "7",
      pids: { doi: { identifier: "10.5072/zenodo.7" } },
      metadata: {
        title: "LH-Kniebeuge",
        subjects: [
          { subject: "Sports Athletic" },
          { subject: "exercise video" },
        ],
      },
    };
    fetchStub.respond(
      published(["Sports Athletic", "exercise video"]),
      json({}, 404),
      json(draft, 201),
      json(draft),
      json(draft, 202),
    );
    assert.equal(await zenodo.addKeyword(7, "tutorial video"), true);
    assert.deepEqual(
      fetchStub.calls.map((call) => `${call.method} ${call.url}`),
      [
        `GET ${api}/deposit/depositions/7`,
        `GET ${api}/records/7/draft`,
        `POST ${api}/records/7/draft`,
        `PUT ${api}/records/7/draft`,
        `POST ${api}/records/7/draft/actions/publish`,
      ],
    );
    assert.equal(fetchStub.calls[3]?.headers.accept, RECORD_MEDIA_TYPE);
    assert.deepEqual(JSON.parse(fetchStub.calls[3]?.body ?? ""), {
      ...draft,
      metadata: {
        ...draft.metadata,
        subjects: [
          { subject: "Sports Athletic" },
          { subject: "exercise video" },
          { subject: "tutorial video" },
        ],
      },
    });
  });

  it("reads the edit draft back when creating it answers 500", async () => {
    const draft = { metadata: { subjects: [] } };
    fetchStub.respond(
      published([]),
      json({}, 404),
      json({}, 500),
      json(draft),
      json(draft),
      json(draft, 202),
    );
    assert.equal(await zenodo.addKeyword(7, "tutorial video"), true);
    assert.deepEqual(
      fetchStub.calls.map((call) => `${call.method} ${call.url}`),
      [
        `GET ${api}/deposit/depositions/7`,
        `GET ${api}/records/7/draft`,
        `POST ${api}/records/7/draft`,
        `GET ${api}/records/7/draft`,
        `PUT ${api}/records/7/draft`,
        `POST ${api}/records/7/draft/actions/publish`,
      ],
    );
  });
});
