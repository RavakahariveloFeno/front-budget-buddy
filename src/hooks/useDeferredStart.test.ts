import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDeferredStart } from "./useDeferredStart";

describe("useDeferredStart", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("starts after the delay", () => {
    const { result } = renderHook(() => useDeferredStart(2000));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1999));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it("starts immediately when deferral is disabled", () => {
    const { result } = renderHook(() => useDeferredStart(2000, false));
    expect(result.current).toBe(true);
  });
});
