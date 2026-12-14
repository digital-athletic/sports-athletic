import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHttpClient } from "./http.ts";
import { createZenodoClient } from "./zenodo.ts";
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
