import { beforeAll, describe, expect, it, vi } from "vitest";
import { getPendingFetchCount, initFetchTracking, runWithSilentFetches } from "./fetch-tracker";

type Deferred = { resolve: () => void };
const pending: Deferred[] = [];

beforeAll(() => {
  window.fetch = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        pending.push({ resolve: () => resolve(new Response("{}", { status: 200 })) });
      }),
  ) as typeof window.fetch;
  initFetchTracking();
});

async function flushAll() {
  pending.splice(0).forEach((deferred) => deferred.resolve());
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("fetch-tracker", () => {
  it("counts regular fetches for the top loader", async () => {
    const request = fetch("/api/page-data");
    expect(getPendingFetchCount()).toBe(1);
    await flushAll();
    await request;
    expect(getPendingFetchCount()).toBe(0);
  });

  it("ignores fetches started inside runWithSilentFetches", async () => {
    const requests = runWithSilentFetches(() => [fetch("/api/a"), fetch("/api/b")]);
    expect(getPendingFetchCount()).toBe(0);
    await flushAll();
    await Promise.all(requests);
    expect(getPendingFetchCount()).toBe(0);
  });

  it("still counts page fetches started while a silent batch is pending", async () => {
    const background = runWithSilentFetches(() => fetch("/api/notifications"));
    const page = fetch("/api/dashboard");
    expect(getPendingFetchCount()).toBe(1);
    await flushAll();
    await Promise.all([background, page]);
    expect(getPendingFetchCount()).toBe(0);
  });
});
