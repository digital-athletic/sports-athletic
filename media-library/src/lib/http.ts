/**
 * Throttled fetch with retries.
 *
 * Zenodo allows 100 requests per minute and 5,000 per hour for a logged-in
 * user, so every request waits for its slot (`minIntervalMs` apart). Rate
 * limit answers (429) are always retried with backoff, because the server
 * rejected the request without running it. Server errors (5xx) and network
 * errors are retried only for requests that are safe to send twice: by
 * default GET and HEAD. A POST that timed out may still have run, and
 * sending it again could create a second Zenodo draft record. Any other
 * error status throws an `HttpError`. Every attempt has a timeout
 * (`timeoutMs`), so a stalled connection fails like a network error
 * instead of hanging the run.
 */

export type RequestOptions = {
  method?: string;
  headers?: Record<string, string>;
  body?: string | Blob;
  /**
   * Retry server and network errors. Defaults to true for GET and HEAD,
   * false otherwise. Set it for a request that is safe to send twice, such
   * as a PUT that replaces a file.
   */
  retryServerErrors?: boolean;
  /** Overrides the client's `timeoutMs`, e.g. for a large upload. */
  timeoutMs?: number;
};

export type HttpClient = {
  request: (url: string, options?: RequestOptions) => Promise<Response>;
  json: <T>(url: string, options?: RequestOptions) => Promise<T>;
};

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, url: string, body: string) {
    super(`HTTP ${status} for ${url}: ${body.slice(0, 500)}`);
    this.status = status;
  }
}

/**
 * Sent with every request. zenodo.org answers 403 to requests with Node's
 * default user agent (`node`) or none; the sandbox does not.
 */
const USER_AGENT =
  "sports-athletic-media-library (+https://github.com/digital-athletic/sports-athletic)";

/**
 * True for errors that say nothing about the request itself: a server
 * error, a rate limit, a timeout or a broken connection. Repeating the
 * same step later may succeed.
 */
export function isTransientError(error: unknown): boolean {
  if (error instanceof HttpError) {
    return error.status === 429 || error.status >= 500;
  }
  // fetch rejects a broken connection with this TypeError.
  if (error instanceof TypeError) return error.message === "fetch failed";
  return error instanceof DOMException && error.name === "TimeoutError";
}

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const backoffMs = (attempt: number): number =>
  Math.min(60_000, 2_000 * 2 ** attempt);

function retryDelayMs(response: Response, attempt: number): number {
  const retryAfterSeconds = Number(response.headers.get("retry-after"));
  return retryAfterSeconds > 0 ? retryAfterSeconds * 1000 : backoffMs(attempt);
}

export function createHttpClient(config: {
  minIntervalMs: number;
  maxRetries: number;
  /** Time limit per attempt, including reading the response body. */
  timeoutMs: number;
  headers?: Record<string, string>;
}): HttpClient {
  let nextSlot = 0;

  async function waitForSlot(): Promise<void> {
    const now = Date.now();
    const wait = nextSlot - now;
    nextSlot = Math.max(now, nextSlot) + config.minIntervalMs;
    if (wait > 0) await sleep(wait);
  }

  async function request(
    url: string,
    options: RequestOptions = {},
  ): Promise<Response> {
    const method = options.method ?? "GET";
    const retryServerErrors =
      options.retryServerErrors ?? (method === "GET" || method === "HEAD");
    for (let attempt = 0; ; attempt++) {
      await waitForSlot();
      let response: Response;
      try {
        response = await fetch(url, {
          method,
          headers: {
            "User-Agent": USER_AGENT,
            ...config.headers,
            ...options.headers,
          },
          body: options.body,
          signal: AbortSignal.timeout(options.timeoutMs ?? config.timeoutMs),
        });
      } catch (error: unknown) {
        if (!retryServerErrors || attempt >= config.maxRetries) throw error;
        await sleep(backoffMs(attempt));
        continue;
      }
      if (response.ok) return response;

      const body = await response.text();
      const retryable =
        response.status === 429 ||
        (retryServerErrors && response.status >= 500);
      if (!retryable || attempt >= config.maxRetries) {
        throw new HttpError(response.status, url, body);
      }
      await sleep(retryDelayMs(response, attempt));
    }
  }

  async function json<T>(url: string, options?: RequestOptions): Promise<T> {
    const response = await request(url, options);
    const data: unknown = await response.json();
    // The APIs are trusted; callers read only the fields they declare in T.
    return data as T;
  }

  return { request, json };
}
