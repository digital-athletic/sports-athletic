/**
 * Minimal client for the Zenodo API.
 *
 * A Zenodo draft record is created with the legacy deposit API, and the
 * files are uploaded into its bucket. Without a Zenodo community, the
 * deposit API publishes it. With a Zenodo community, publishing goes
 * through the newer records API: the Zenodo draft record gets a Zenodo
 * community submission request, and accepting that request publishes the
 * Zenodo record into the Zenodo community. (The legacy `communities`
 * metadata field would only open the request after publishing.)
 * API docs: https://developers.zenodo.org/ and
 * https://inveniordm.docs.cern.ch/reference/rest_api_drafts_records/
 */
import { openAsBlob } from "node:fs";
import { HttpError, type HttpClient } from "./http.ts";

/** A Zenodo instance, e.g. https://sandbox.zenodo.org or https://zenodo.org. */
export type ZenodoInstance = { url: string; apiUrl: string; host: string };

export function parseZenodoUrl(value: string): ZenodoInstance {
  const url = new URL(value);
  if (url.protocol !== "https:")
    throw new Error(`ZENODO_URL must use https: ${value}`);
  return { url: url.origin, apiUrl: `${url.origin}/api`, host: url.host };
}

/** True for sandbox.zenodo.org, where Zenodo records are test data. */
export const isSandbox = (instance: ZenodoInstance): boolean =>
  instance.host.startsWith("sandbox.");

/** A Zenodo draft record or a published Zenodo record. */
export type Deposition = {
  id: number;
  conceptrecid?: string;
  doi?: string;
  conceptdoi?: string;
  submitted: boolean;
  links: { bucket?: string; html?: string; record_html?: string };
  files?: { filename: string; checksum: string }[];
  metadata?: { keywords?: string[] };
};

/**
 * A draft in the records API. Only `metadata.subjects` (the keywords) is
 * read; everything else is sent back as Zenodo returned it.
 */
type RecordDraft = {
  metadata: { subjects?: { subject: string }[] } & Record<string, unknown>;
} & Record<string, unknown>;

export type DepositionMetadata = {
  upload_type: "video";
  title: string;
  description: string;
  creators: { name: string; affiliation?: string; orcid?: string }[];
  access_right: "open";
  license: string;
  language: string;
  keywords: string[];
};

/** A Zenodo community submission request. */
type CommunityRequest = { id: string; status: string; type?: string };

/** A request that is still open or accepted: not declined, cancelled or expired. */
const isLive = (request: CommunityRequest): boolean =>
  !["declined", "cancelled", "expired"].includes(request.status);

export type ZenodoClient = ReturnType<typeof createZenodoClient>;

/** JSON format of the records API (InvenioRDM), with keywords as `subjects`. */
export const RECORD_MEDIA_TYPE = "application/vnd.inveniordm.v1+json";

/** Zenodo reports checksums either as `md5:<hex>` or as plain hex. */
export const normalizeChecksum = (checksum: string): string =>
  checksum.replace(/^md5:/, "");

export function createZenodoClient(http: HttpClient, apiUrl: string) {
  const depositions = `${apiUrl}/deposit/depositions`;
  const records = `${apiUrl}/records`;

  const send = <T>(method: string, url: string, body?: unknown) =>
    http.json<T>(url, {
      method,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  /**
   * A request to the records API in its own JSON format. Without this
   * Accept header, Zenodo answers in the deposit API's format, and a PUT
   * of that format fails with 500.
   */
  const sendRecord = <T>(
    method: string,
    url: string,
    body?: unknown,
    retryServerErrors?: boolean,
  ) =>
    http.json<T>(url, {
      method,
      headers: {
        Accept: RECORD_MEDIA_TYPE,
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      ...(retryServerErrors !== undefined && { retryServerErrors }),
    });
  const message = (content: string) => ({
    payload: { content, format: "html" },
  });

  const get = (id: number) => http.json<Deposition>(`${depositions}/${id}`);

  /**
   * The Zenodo draft record's live Zenodo community request, if any.
   * Zenodo answers `GET .../draft/review` with 500 once a request exists,
   * so that call is not retried, and on a server error the request is
   * looked up in the request search. A declined, cancelled or expired
   * request counts as none, so the caller creates a new one.
   */
  async function findCommunityRequest(
    id: number,
  ): Promise<CommunityRequest | undefined> {
    try {
      const request = await http.json<CommunityRequest>(
        `${records}/${id}/draft/review`,
        { retryServerErrors: false },
      );
      return isLive(request) ? request : undefined;
    } catch (error: unknown) {
      if (!(error instanceof HttpError)) throw error;
      if (error.status === 404) return undefined;
      if (error.status < 500) throw error;
    }
    const result = await http.json<{ hits: { hits: CommunityRequest[] } }>(
      `${apiUrl}/requests?q=${encodeURIComponent(`topic.record:${id}`)}`,
    );
    return result.hits.hits.find(
      (request) => request.type === "community-submission" && isLive(request),
    );
  }

  /**
   * The edit draft of a published Zenodo record, created if none is open.
   * Zenodo answers the create request with 500 when an edit draft exists
   * already, and sometimes even when it created one, so the open draft is
   * read first and read again after a server error.
   */
  async function editDraft(id: number): Promise<RecordDraft> {
    const url = `${records}/${id}/draft`;
    const read = () => sendRecord<RecordDraft>("GET", url, undefined, false);
    try {
      return await read();
    } catch (error: unknown) {
      if (!(error instanceof HttpError) || error.status !== 404) throw error;
    }
    try {
      return await sendRecord<RecordDraft>("POST", url);
    } catch (error: unknown) {
      if (!(error instanceof HttpError) || error.status < 500) throw error;
      return read();
    }
  }

  return {
    get,

    create: (metadata: DepositionMetadata) =>
      send<Deposition>("POST", depositions, { metadata }),

    /** Uploads a file into the Zenodo draft record, replacing one of the same name. */
    async uploadFile(
      bucketUrl: string,
      filename: string,
      path: string,
    ): Promise<{ checksum: string }> {
      return http.json(`${bucketUrl}/${encodeURIComponent(filename)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: await openAsBlob(path),
        // Safe to send twice: the upload replaces a file of the same name.
        retryServerErrors: true,
      });
    },

    /**
     * Adds a keyword to a published Zenodo record that lacks it, and returns
     * whether it did. Edits the metadata only: Zenodo keeps the version, the
     * DOI and the files.
     */
    async addKeyword(id: number, keyword: string): Promise<boolean> {
      if ((await get(id)).metadata?.keywords?.includes(keyword)) return false;
      const draft = await editDraft(id);
      const subjects = draft.metadata.subjects ?? [];
      if (!subjects.some((s) => s.subject === keyword)) {
        subjects.push({ subject: keyword });
      }
      await sendRecord("PUT", `${records}/${id}/draft`, {
        ...draft,
        metadata: { ...draft.metadata, subjects },
      });
      await sendRecord("POST", `${records}/${id}/draft/actions/publish`);
      return true;
    },

    /** UUID of the Zenodo community with a slug such as `sports-athletic`. */
    communityId: async (slug: string) =>
      (await http.json<{ id: string }>(`${apiUrl}/communities/${slug}`)).id,

    /**
     * Publishes the Zenodo draft record, into the Zenodo community if one is
     * given. That needs a Zenodo token of a Zenodo community owner or
     * curator, because the script accepts its own request.
     */
    async publish(id: number, communityId?: string): Promise<Deposition> {
      if (!communityId) {
        await send("POST", `${depositions}/${id}/actions/publish`);
        return get(id);
      }
      let request =
        (await findCommunityRequest(id)) ??
        (await send<CommunityRequest>("PUT", `${records}/${id}/draft/review`, {
          receiver: { community: communityId },
          type: "community-submission",
        }));
      if (request.status === "created") {
        request = await send<CommunityRequest>(
          "POST",
          `${records}/${id}/draft/actions/submit-review`,
          message("Submitted by the Sports Athletic asset mirror."),
        );
      }
      if (request.status === "submitted") {
        request = await send<CommunityRequest>(
          "POST",
          `${apiUrl}/requests/${request.id}/actions/accept`,
          message("Accepted by the Sports Athletic asset mirror."),
        );
      }
      if (request.status !== "accepted") {
        throw new Error(
          `Zenodo community request ${request.id} is ${request.status}`,
        );
      }
      return get(id);
    },
  };
}
