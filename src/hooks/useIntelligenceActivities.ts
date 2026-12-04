import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getActivities } from "@/api/activityApi";
import { getCurrentUser } from "@/api/authApi";
import { useActiveManagedProfile } from "@/hooks/useActiveManagedProfile";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import type { Activity } from "@/data/staticData";

/**
 * Activités que Pilgo Intelligence doit analyser.
 *
 * Les analyses ne sont jamais calculées sur plusieurs activités combinées :
 * - une activité est sélectionnée dans le header → seule celle-ci est analysée ;
 * - « Toutes les activités » → chaque activité visible est analysée séparément.
 */
export function useIntelligenceActivities() {
  const isManagedProfile = Boolean(getCurrentUser()?.profileId);
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const activitiesQuery = useQuery({
    queryKey: ["activities"],
    queryFn: getActivities,
    staleTime: 30_000,
  });
  const managedProfile = useActiveManagedProfile();

  const visibleActivities = useMemo<Activity[]>(() => {
    const activities = activitiesQuery.data ?? [];
    if (!isManagedProfile) return activities;
    const allowed = new Set(managedProfile.data?.activities ?? []);
    return activities.filter((activity) => allowed.has(activity.id));
  }, [activitiesQuery.data, isManagedProfile, managedProfile.data?.activities]);

  const scopeActivityIds = useMemo(
    () => (selectedActivityId ? [selectedActivityId] : visibleActivities.map((activity) => activity.id)),
    [selectedActivityId, visibleActivities],
  );

  return {
    /** true quand le header est sur « Toutes les activités ». */
    allActivitiesSelected: !selectedActivityId,
    selectedActivityId,
    visibleActivities,
    /** Identifiants analysés (un seul si une activité est sélectionnée). */
    scopeActivityIds,
    isLoading: activitiesQuery.isLoading || (isManagedProfile && managedProfile.isLoading),
  };
}
