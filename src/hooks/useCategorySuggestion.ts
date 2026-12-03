import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCurrentUserId } from "@/api/authApi";
import {
  getPilgoIntelligenceSettings,
  suggestExpenseCategory,
  type CategorySuggestionInput,
} from "@/api/intelligenceApi";

const DEBOUNCE_MS = 350;
const MIN_DESCRIPTION_LENGTH = 2;

/**
 * Category suggestions from Pilgo Intelligence for an expense being typed.
 * Does nothing when the module is off, the form is closed or `active` is false
 * (e.g. the user already picked a category).
 */
export function useCategorySuggestion(input: CategorySuggestionInput, active: boolean) {
  const userId = getCurrentUserId();
  const settings = useQuery({
    queryKey: ["pilgo-intelligence", "settings", userId],
    queryFn: getPilgoIntelligenceSettings,
    enabled: Boolean(userId) && active,
    staleTime: 15_000,
  });

  const [debounced, setDebounced] = useState(input);
  const { description, amount, paymentType, date, activityId } = input;
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebounced({ description: description.trim(), amount, paymentType, date, activityId }),
      DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [description, amount, paymentType, date, activityId]);

  const enabled =
    active &&
    Boolean(settings.data?.enabled) &&
    debounced.description.length >= MIN_DESCRIPTION_LENGTH;

  const query = useQuery({
    queryKey: ["pilgo-intelligence", "category-suggestion", userId, debounced],
    queryFn: ({ signal }) => suggestExpenseCategory(debounced, signal),
    enabled,
    staleTime: 60_000,
    retry: false,
    placeholderData: keepPreviousData,
  });

  return {
    enabled,
    result: enabled ? query.data : undefined,
    loading: enabled && query.isFetching,
  };
}
