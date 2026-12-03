import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import { useIntelligenceNotificationStore } from "@/stores/intelligenceNotificationStore";
import { useComparativeNotifications } from "@/hooks/useComparativeNotifications";

const TABS = ["anomalies", "forecast", "behavior", "health", "recurring", "saving"] as const;
type NotificationTab = (typeof TABS)[number] | "comparative";
const EMPTY_IDS: string[] = [];

/** Shared unread alert counts for the Intelligence page and its sidebar entry. */
export function useIntelligenceNotifications() {
  const userId = getCurrentUserId();
  const profileId = getCurrentUser()?.profileId ?? null;
  const activityId = useActivityFilterStore((state) => state.selectedActivityId);
  const scope = `${userId ?? "anonymous"}:${profileId ?? "owner"}:${activityId ?? "all"}`;
  const settings = useQuery({ queryKey: ["pilgo-intelligence", "settings", userId], queryFn: getPilgoIntelligenceSettings, enabled: Boolean(userId), staleTime: 15_000 });
  const enabled = Boolean(settings.data?.enabled);
  const options = { enabled: Boolean(userId) && enabled, staleTime: 30_000, refetchInterval: 120_000 };
  const anomaly = useQuery({ queryKey: ["pilgo-intelligence", "summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceAnomalySummary(activityId ?? undefined), ...options });
  const forecast = useQuery({ queryKey: ["pilgo-intelligence", "forecast-summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceForecastSummary(activityId ?? undefined), ...options });
  const behavior = useQuery({ queryKey: ["pilgo-intelligence", "behavior-summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceBehaviorSummary(activityId ?? undefined), ...options });
  const health = useQuery({ queryKey: ["pilgo-intelligence", "health-summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceHealthSummary(activityId ?? undefined), ...options });
  const recurring = useQuery({ queryKey: ["pilgo-intelligence", "recurring-summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceRecurringSummary(activityId ?? undefined), ...options });
  const saving = useQuery({ queryKey: ["pilgo-intelligence", "saving-summary", userId, activityId ?? "all"], queryFn: () => getIntelligenceSavingSummary(activityId ?? undefined), ...options });
  const comparative = useComparativeNotifications(enabled);
  const readIds = useIntelligenceNotificationStore((state) => state.readIds[scope] ?? EMPTY_IDS);
  const markIds = useIntelligenceNotificationStore((state) => state.markAsRead);
  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const counts = useMemo(() => ({
    anomalies: anomaly.data?.attentionCount ?? 0,
    forecast: forecast.data?.alertCount ?? 0,
    behavior: behavior.data?.attentionCount ?? 0,
    health: health.data?.attentionCount ?? 0,
    recurring: recurring.data?.attentionCount ?? 0,
    saving: saving.data?.attentionCount ?? 0,
    comparative: comparative.unreadCount,
  }), [anomaly.data, behavior.data, comparative.unreadCount, forecast.data, health.data, recurring.data, saving.data]);
  const unreadCounts = useMemo(() => {
    const result = { ...counts };
    for (const tab of TABS) {
      result[tab] = Array.from({ length: counts[tab] }, (_, index) => `${tab}:${index}`).filter((id) => !readSet.has(id)).length;
    }
    return result;
  }, [counts, readSet]);
  const markTabAsRead = useCallback((tab: NotificationTab) => {
    if (tab === "comparative") {
      comparative.markAsRead(comparative.unreadIds);
      return;
    }
    const ids = Array.from({ length: counts[tab] }, (_, index) => `${tab}:${index}`);
    if (ids.length) markIds(scope, ids);
  }, [comparative.markAsRead, comparative.unreadIds, counts, markIds, scope]);
  return {
    enabled,
    settingsLoading: settings.isLoading,
    counts: unreadCounts,
    totalUnreadCount: Object.values(unreadCounts).reduce((total, count) => total + count, 0),
    markTabAsRead,
  };
}



