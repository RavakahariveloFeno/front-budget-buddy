import { useCallback, useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { getCurrentUser, getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceAnomalySummary,
  getIntelligenceBehaviorSummary,
  getIntelligenceForecastSummary,
  getIntelligenceHealthSummary,
  getIntelligenceRecurringSummary,
  getIntelligenceSavingSummary,
  getPilgoIntelligenceSettings,
} from "@/api/intelligenceApi";
import { useScopeActivities } from "@/hooks/useScopeActivities";
import { useIntelligenceNotificationStore } from "@/stores/intelligenceNotificationStore";
import { useComparativeNotifications } from "@/hooks/useComparativeNotifications";
import { runWithSilentFetches } from "@/lib/fetch-tracker";

const TABS = ["anomalies", "forecast", "behavior", "health", "recurring", "saving"] as const;
type AnalysisTab = (typeof TABS)[number];
export type NotificationTab = AnalysisTab | "comparative";
type TabCounts = Record<AnalysisTab, number>;

/** Requête de résumé par onglet ; la clé reste celle utilisée par les panneaux pour l'invalidation. */
const SUMMARY_SOURCES: Record<AnalysisTab, { key: string; fetch: (activityId: string) => Promise<number> }> = {
  anomalies: { key: "summary", fetch: async (id) => (await getIntelligenceAnomalySummary(id)).attentionCount ?? 0 },
  forecast: { key: "forecast-summary", fetch: async (id) => (await getIntelligenceForecastSummary(id)).alertCount ?? 0 },
  behavior: { key: "behavior-summary", fetch: async (id) => (await getIntelligenceBehaviorSummary(id)).attentionCount ?? 0 },
  health: { key: "health-summary", fetch: async (id) => (await getIntelligenceHealthSummary(id)).attentionCount ?? 0 },
  recurring: { key: "recurring-summary", fetch: async (id) => (await getIntelligenceRecurringSummary(id)).attentionCount ?? 0 },
  saving: { key: "saving-summary", fetch: async (id) => (await getIntelligenceSavingSummary(id)).attentionCount ?? 0 },
};

const emptyCounts = (): TabCounts => ({ anomalies: 0, forecast: 0, behavior: 0, health: 0, recurring: 0, saving: 0 });

/**
 * Alertes non lues de Pilgo Intelligence (page et entrée du menu).
 * Les résumés sont calculés activité par activité, jamais sur les activités combinées :
 * avec « Toutes les activités », les badges des onglets sont la somme des activités.
 */
export function useIntelligenceNotifications() {
  const userId = getCurrentUserId();
  const profileId = getCurrentUser()?.profileId ?? null;
  const { scopeActivityIds } = useScopeActivities();
  const settings = useQuery({ queryKey: ["pilgo-intelligence", "settings", userId], queryFn: getPilgoIntelligenceSettings, enabled: Boolean(userId), staleTime: 15_000 });
  const enabled = Boolean(settings.data?.enabled);

  const requests = useMemo(
    () => scopeActivityIds.flatMap((activityId) => TABS.map((tab) => ({ tab, activityId }))),
    [scopeActivityIds],
  );
  const summaries = useQueries({
    queries: requests.map(({ tab, activityId }) => ({
      queryKey: ["pilgo-intelligence", SUMMARY_SOURCES[tab].key, userId, activityId],
      // Menu badges load in the background: they must not hold the top loader.
      queryFn: () => runWithSilentFetches(() => SUMMARY_SOURCES[tab].fetch(activityId)),
      meta: { silentLoading: true },
      enabled: Boolean(userId) && enabled,
      staleTime: 30_000,
      refetchInterval: 120_000,
    })),
  });
  const comparative = useComparativeNotifications(enabled);

  const scopeFor = useCallback(
    (activityId: string) => `${userId ?? "anonymous"}:${profileId ?? "owner"}:${activityId}`,
    [profileId, userId],
  );
  const readIdsByScope = useIntelligenceNotificationStore((state) => state.readIds);
  const markIds = useIntelligenceNotificationStore((state) => state.markAsRead);

  const summaryData = summaries.map((query) => query.data);
  const summaryDataKey = JSON.stringify(summaryData);

  /** Nombre total d'alertes (lues ou non) par activité et par onglet. */
  const rawCountsByActivity = useMemo(() => {
    const result: Record<string, TabCounts> = {};
    requests.forEach(({ tab, activityId }, index) => {
      result[activityId] ??= emptyCounts();
      result[activityId][tab] = summaryData[index] ?? 0;
    });
    return result;
    // summaryDataKey couvre le contenu de summaryData (nouveau tableau à chaque rendu).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests, summaryDataKey]);

  /** Alertes non lues par activité et par onglet. */
  const countsByActivity = useMemo(() => {
    const result: Record<string, TabCounts> = {};
    for (const [activityId, counts] of Object.entries(rawCountsByActivity)) {
      const readSet = new Set(readIdsByScope[scopeFor(activityId)] ?? []);
      const unread = emptyCounts();
      for (const tab of TABS) {
        unread[tab] = Array.from({ length: counts[tab] }, (_, index) => `${tab}:${index}`)
          .filter((id) => !readSet.has(id)).length;
      }
      result[activityId] = unread;
    }
    return result;
  }, [rawCountsByActivity, readIdsByScope, scopeFor]);

  const counts = useMemo(() => {
    const totals = emptyCounts();
    for (const activityCounts of Object.values(countsByActivity)) {
      for (const tab of TABS) totals[tab] += activityCounts[tab];
    }
    return { ...totals, comparative: comparative.unreadCount };
  }, [comparative.unreadCount, countsByActivity]);

  /**
   * Marque les alertes d'un onglet comme lues, pour l'activité consultée
   * (ou pour toutes les activités du périmètre si aucune n'est précisée).
   */
  const markTabAsRead = useCallback((tab: NotificationTab, activityId?: string) => {
    if (tab === "comparative") {
      comparative.markAsRead(comparative.unreadIds);
      return;
    }
    const targets = activityId ? [activityId] : Object.keys(rawCountsByActivity);
    for (const target of targets) {
      const total = rawCountsByActivity[target]?.[tab] ?? 0;
      const ids = Array.from({ length: total }, (_, index) => `${tab}:${index}`);
      if (ids.length) markIds(scopeFor(target), ids);
    }
  }, [comparative.markAsRead, comparative.unreadIds, markIds, rawCountsByActivity, scopeFor]);

  /** Alertes non lues d'un onglet pour chaque activité (badges du sélecteur d'activité). */
  const countsForTab = useCallback((tab: string): Record<string, number> => {
    if (!(TABS as readonly string[]).includes(tab)) return {};
    const result: Record<string, number> = {};
    for (const [activityId, activityCounts] of Object.entries(countsByActivity)) {
      result[activityId] = activityCounts[tab as AnalysisTab];
    }
    return result;
  }, [countsByActivity]);

  return {
    enabled,
    settingsLoading: settings.isLoading,
    counts,
    countsForTab,
    totalUnreadCount: Object.values(counts).reduce((total, count) => total + count, 0),
    markTabAsRead,
  };
}
