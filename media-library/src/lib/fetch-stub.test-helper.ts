/** Replaces the global fetch with a stub that answers from a list. */
import { afterEach, beforeEach } from "node:test";

export type Call = {
  url: string;
  method: string;
  /** Header names in lower case. */
  headers: Record<string, string>;
};

/** A response that never arrives; the request ends only when aborted. */
export const HANG = Symbol("hang");

type Answer = Response | Error | typeof HANG;

export function stubFetch(): {
  calls: Call[];
  respond: (...responses: Answer[]) => void;
} {
  const calls: Call[] = [];
  let queue: Answer[] = [];
  const original = globalThis.fetch;

  beforeEach(() => {
    calls.length = 0;
    queue = [];
    globalThis.fetch = (input, init) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        headers: Object.fromEntries(new Headers(init?.headers)),
      });
      const next = queue.shift();
      if (!next) throw new Error(`Unexpected request to ${String(input)}`);
      if (next === HANG) {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        });
      }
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
