import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCurrentUserId } from "@/api/authApi";
import { getExpenseAutofill, getPilgoIntelligenceSettings } from "@/api/intelligenceApi";

const DEBOUNCE_MS = 150;
const MIN_QUERY_LENGTH = 2;

/** Past expenses matching the typed description (browser-style autofill). */
export function useExpenseAutofill(text: string, activityId: string | undefined, active: boolean) {
  const userId = getCurrentUserId();
  const settings = useQuery({
    queryKey: ["pilgo-intelligence", "settings", userId],
    queryFn: getPilgoIntelligenceSettings,
    enabled: Boolean(userId) && active,
    staleTime: 15_000,
  });

  const [debounced, setDebounced] = useState(text.trim());
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebounced(text.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [text]);

  const enabled = active && Boolean(settings.data?.enabled) && debounced.length >= MIN_QUERY_LENGTH;
  const query = useQuery({
    queryKey: ["pilgo-intelligence", "expense-autofill", userId, debounced, activityId ?? null],
    queryFn: ({ signal }) => getExpenseAutofill(debounced, activityId, signal),
    enabled,
    staleTime: 30_000,
    retry: false,
    placeholderData: keepPreviousData,
  });

  return enabled ? query.data?.items ?? [] : [];
}
