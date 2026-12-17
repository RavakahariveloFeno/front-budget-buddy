import { useEffect, useState } from "react";

/**
 * Returns false, then true once `delayMs` has elapsed after mount.
 * Lets background work (menu badges…) start after the page's own data,
 * instead of competing with it for the network and the server.
 * With `enabled = false` the value is true immediately.
 */
export function useDeferredStart(delayMs: number, enabled = true): boolean {
  const [started, setStarted] = useState(!enabled);

  useEffect(() => {
    if (!enabled) {
      setStarted(true);
      return;
    }
    const id = window.setTimeout(() => setStarted(true), delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs, enabled]);

  return started;
}
