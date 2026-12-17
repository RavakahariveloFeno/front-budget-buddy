import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUser, getCurrentUserId } from "@/api/authApi";
import { getIntelligenceComparativeSummary } from "@/api/intelligenceApi";
import { useIntelligenceNotificationStore } from "@/stores/intelligenceNotificationStore";
import { runWithSilentFetches } from "@/lib/fetch-tracker";

const EMPTY: string[] = [];

/**
 * Alertes non lues de l'intelligence comparative (toutes activités confondues).
 * Partagé par le menu latéral et la page Pilgo Intelligence.
 */
export function useComparativeNotifications(enabled: boolean) {
  const currentUserId = getCurrentUserId();
  const profileId = getCurrentUser()?.profileId ?? null;
  const scope = `${currentUserId ?? "anonymous"}:${profileId ?? "owner"}`;

  const summaryQuery = useQuery({
    queryKey: ["pilgo-intelligence", "comparative-summary", currentUserId, profileId ?? "owner"],
    // Menu badge loaded in the background: it must not hold the top loader.
    queryFn: () => runWithSilentFetches(getIntelligenceComparativeSummary),
    meta: { silentLoading: true },
    enabled: Boolean(currentUserId) && enabled,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  const readIds = useIntelligenceNotificationStore((state) => state.readIds[scope] ?? EMPTY);
  const markAsReadInStore = useIntelligenceNotificationStore((state) => state.markAsRead);

  const alertIds = summaryQuery.data?.alertIds ?? EMPTY;
  const unreadIds = useMemo(() => {
    const read = new Set(readIds);
    return alertIds.filter((id) => !read.has(id));
  }, [alertIds, readIds]);

  const markAsRead = useCallback(
    (ids: string[]) => {
      if (ids.length > 0) markAsReadInStore(scope, ids);
    },
    [markAsReadInStore, scope],
  );

  return {
    unreadIds,
    unreadCount: unreadIds.length,
    readIds,
    markAsRead,
  };
}
