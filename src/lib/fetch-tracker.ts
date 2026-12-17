type Subscriber = () => void;

let pendingCount = 0;
let silentScopeDepth = 0;
const subscribers = new Set<Subscriber>();

/**
 * Runs `start` with the global top loader disabled for every fetch it starts.
 * Use it for background work (notifications, polling) that must not look like
 * a page load.
 *
 * The scope is synchronous: only fetches called before `start` returns are
 * silenced, so `start` must call the API functions directly (each one calling
 * fetch before its first await), e.g. `() => [getA(), getB()] as const`.
 * A fetch started later simply shows the loader as usual.
 */
export function runWithSilentFetches<T>(start: () => T): T {
  silentScopeDepth += 1;
  try {
    return start();
  } finally {
    silentScopeDepth -= 1;
  }
}

function notify(): void {
  subscribers.forEach((subscriber) => subscriber());
}

export function getPendingFetchCount(): number {
  return pendingCount;
}

export function subscribeToPendingFetchCount(subscriber: Subscriber): () => void {
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
}

function getHeaderValue(headers: HeadersInit | undefined, name: string): string | null {
  if (!headers) {
    return null;
  }
  if (headers instanceof Headers) {
    return headers.get(name);
  }
  if (Array.isArray(headers)) {
    const entry = headers.find(([key]) => key.toLowerCase() === name.toLowerCase());
    return entry ? entry[1] : null;
  }
  const record = headers as Record<string, string>;
  const direct = record[name];
  if (typeof direct === "string") {
    return direct;
  }
  const lowerKey = Object.keys(record).find((key) => key.toLowerCase() === name.toLowerCase());
  return lowerKey ? record[lowerKey] ?? null : null;
}

function isSilentRequest(init: RequestInit | undefined): boolean {
  const value = getHeaderValue(init?.headers, "x-bb-silent-loading");
  if (!value) {
    return false;
  }
  return value === "1" || value.toLowerCase() === "true";
}

function shouldIgnoreFetchInput(input: RequestInfo | URL): boolean {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  return url.includes("/@vite/") || url.includes("@vite/client") || url.includes("vite-hmr");
}

async function readResponseMessage(response: Response): Promise<string> {
  try {
    const data = (await response.clone().json()) as any;
    const message = data?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
    if (Array.isArray(message) && message.length) {
      return String(message[0] ?? "");
    }
  } catch {
    // ignore
  }

  try {
    const text = await response.clone().text();
    return text.trim();
  } catch {
    return "";
  }
}

function dispatchAccountDisabled(message: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const anyWindow = window as unknown as { __bbAccountDisabledNotified?: boolean };
  if (anyWindow.__bbAccountDisabledNotified) {
    return;
  }
  anyWindow.__bbAccountDisabledNotified = true;

  window.dispatchEvent(
    new CustomEvent("bb:account-disabled", {
      detail: { message },
    }),
  );
}

export function initFetchTracking(): void {
  if (typeof window === "undefined") {
    return;
  }

  const anyWindow = window as unknown as { __bbFetchTrackingInitialized?: boolean };
  if (anyWindow.__bbFetchTrackingInitialized) {
    return;
  }
  anyWindow.__bbFetchTrackingInitialized = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const silent = silentScopeDepth > 0 || isSilentRequest(init) || shouldIgnoreFetchInput(input);
    if (!silent) {
      pendingCount += 1;
      notify();
    }

    try {
      const response = await originalFetch(input, init);
      if (response.status === 401) {
        const message = await readResponseMessage(response);
        const normalized = message.toLowerCase();
        if (
          normalized.includes("account disabled") ||
          normalized.includes("profile disabled")
        ) {
          dispatchAccountDisabled(message);
        }
      }
      return response;
    } finally {
      if (!silent) {
        pendingCount = Math.max(0, pendingCount - 1);
        notify();
      }
    }
  };
}
