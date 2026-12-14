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
const accepted = { id: "r1", status: "accepted" };
const draft = { id: 7, submitted: false, links: {} };
const record = { id: 7, submitted: true, links: {} };

describe("publish into a Zenodo community", () => {
  it("falls back to the request search without retrying the review 500", async () => {
    fetchStub.respond(
      json(draft),
      json({}, 500),
      json({ hits: { hits: [{ ...accepted, type: "community-submission" }] } }),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(
      fetchStub.calls.map((call) => call.url),
      [
        `${api}/deposit/depositions/7`,
        `${api}/records/7/draft/review`,
        `${api}/requests?q=topic.record%3A7`,
        `${api}/deposit/depositions/7`,
      ],
    );
  });

  it("creates a new request when the review request was declined", async () => {
    fetchStub.respond(
      json(draft),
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
        `GET ${api}/deposit/depositions/7`,
        `GET ${api}/records/7/draft/review`,
        `PUT ${api}/records/7/draft/review`,
        `POST ${api}/records/7/draft/actions/submit-review`,
        `POST ${api}/requests/new/actions/accept`,
        `GET ${api}/deposit/depositions/7`,
      ],
    );
  });

  it("retries after a 504 on submit and continues where it stopped", async () => {
    fetchStub.respond(
      json(draft),
      json({ id: "r1", status: "created", type: "community-submission" }),
      json({}, 504),
      json(draft),
      json({ id: "r1", status: "submitted", type: "community-submission" }),
      json(accepted),
      json(record),
    );
    await zenodo.publish(7, "c1");
    assert.deepEqual(
      fetchStub.calls.map((call) => `${call.method} ${call.url}`),
      [
        `GET ${api}/deposit/depositions/7`,
        `GET ${api}/records/7/draft/review`,
        `POST ${api}/records/7/draft/actions/submit-review`,
        `GET ${api}/deposit/depositions/7`,
        `GET ${api}/records/7/draft/review`,
        `POST ${api}/requests/r1/actions/accept`,
        `GET ${api}/deposit/depositions/7`,
      ],
    );
  });

  it("stops when an earlier attempt already published the record", async () => {
    fetchStub.respond(json(record));
    assert.deepEqual(await zenodo.publish(7, "c1"), record);
    assert.equal(fetchStub.calls.length, 1);
  });

  it("does not retry a declined request", async () => {
    fetchStub.respond(
      json(draft),
      json({ id: "r1", status: "submitted", type: "community-submission" }),
      json({ id: "r1", status: "declined" }),
    );
    await assert.rejects(zenodo.publish(7, "c1"), /is declined/);
    assert.equal(fetchStub.calls.length, 3);
  });
});
