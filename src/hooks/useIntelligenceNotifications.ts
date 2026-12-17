import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUser, getCurrentUserId } from "@/api/authApi";
import { getIntelligenceNotificationCounts, getPilgoIntelligenceSettings } from "@/api/intelligenceApi";
import { useScopeActivities } from "@/hooks/useScopeActivities";
import { useIntelligenceNotificationStore } from "@/stores/intelligenceNotificationStore";
import { useComparativeNotifications } from "@/hooks/useComparativeNotifications";
import { useDeferredStart } from "@/hooks/useDeferredStart";
import { runWithSilentFetches } from "@/lib/fetch-tracker";

const TABS = ["anomalies", "forecast", "behavior", "health", "recurring", "saving"] as const;
type AnalysisTab = (typeof TABS)[number];
export type NotificationTab = AnalysisTab | "comparative";
type TabCounts = Record<AnalysisTab, number>;

/** Délai avant le premier calcul des badges quand ils sont différés (menu latéral). */
const DEFERRED_START_MS = 2_000;
/** Les analyses sont coûteuses côté serveur : rafraîchissement espacé. */
export const INTELLIGENCE_BADGES_REFETCH_MS = 5 * 60_000;

const emptyCounts = (): TabCounts => ({ anomalies: 0, forecast: 0, behavior: 0, health: 0, recurring: 0, saving: 0 });

/**
 * Alertes non lues de Pilgo Intelligence (page et entrée du menu).
 * Les résumés sont calculés activité par activité, jamais sur les activités combinées :
 * avec « Toutes les activités », les badges des onglets sont la somme des activités.
 *
 * Tous les compteurs arrivent en une seule requête (au lieu de 6 par activité),
 * hors chargeur global, sans rafraîchissement au retour sur l'onglet.
 * `deferStart` (menu latéral) laisse d'abord la page charger ses propres données.
 */
export function useIntelligenceNotifications(options: { deferStart?: boolean } = {}) {
  const userId = getCurrentUserId();
  const profileId = getCurrentUser()?.profileId ?? null;
  const { scopeActivityIds } = useScopeActivities();
  const settings = useQuery({ queryKey: ["pilgo-intelligence", "settings", userId], queryFn: getPilgoIntelligenceSettings, enabled: Boolean(userId), staleTime: 15_000 });
  const enabled = Boolean(settings.data?.enabled);
  const started = useDeferredStart(DEFERRED_START_MS, Boolean(options.deferStart));

  const activityIds = useMemo(() => [...scopeActivityIds].sort(), [scopeActivityIds]);
  const countsQuery = useQuery({
    // Sous ["pilgo-intelligence", "summary"] : les panneaux qui invalident ce préfixe
    // (ex. anomalies marquées comme vues) rafraîchissent aussi les badges.
    queryKey: ["pilgo-intelligence", "summary", "badge-counts", userId, activityIds],
    queryFn: () => runWithSilentFetches(() => getIntelligenceNotificationCounts(activityIds)),
    meta: { silentLoading: true },
    enabled: Boolean(userId) && enabled && started && activityIds.length > 0,
    staleTime: 60_000,
    refetchInterval: INTELLIGENCE_BADGES_REFETCH_MS,
    refetchOnWindowFocus: false,
  });
  const comparative = useComparativeNotifications(enabled && started);

  const scopeFor = useCallback(
    (activityId: string) => `${userId ?? "anonymous"}:${profileId ?? "owner"}:${activityId}`,
    [profileId, userId],
  );
  const readIdsByScope = useIntelligenceNotificationStore((state) => state.readIds);
  const markIds = useIntelligenceNotificationStore((state) => state.markAsRead);

  /** Nombre total d'alertes (lues ou non) par activité et par onglet. */
  const rawCountsByActivity = useMemo(() => {
    const fetched = countsQuery.data?.activities ?? {};
    const result: Record<string, TabCounts> = {};
    for (const activityId of activityIds) {
      result[activityId] = { ...emptyCounts(), ...fetched[activityId] };
    }
    return result;
  }, [activityIds, countsQuery.data]);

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
