/** Replaces the global fetch with a stub that answers from a list. */
import { afterEach, beforeEach } from "node:test";

export type Call = {
  url: string;
  method: string;
  /** Header names in lower case. */
  headers: Record<string, string>;
  /** The request body, if it was a string such as JSON. */
  body?: string;
};

export function stubFetch(): {
  calls: Call[];
  respond: (...responses: (Response | Error)[]) => void;
} {
  const calls: Call[] = [];
  let queue: (Response | Error)[] = [];
  const original = globalThis.fetch;

  beforeEach(() => {
    calls.length = 0;
    queue = [];
    globalThis.fetch = (input, init) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        headers: Object.fromEntries(new Headers(init?.headers)),
        body: typeof init?.body === "string" ? init.body : undefined,
      });
      const next = queue.shift();
      if (!next) throw new Error(`Unexpected request to ${String(input)}`);
      return next instanceof Error
        ? Promise.reject(next)
        : Promise.resolve(next);
    };
  });
  afterEach(() => {
    globalThis.fetch = original;
  });

  return { calls, respond: (...responses) => queue.push(...responses) };
}

export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });
