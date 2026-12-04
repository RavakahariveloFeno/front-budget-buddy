import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { getActivityModules } from "@/api/moduleApi";
import { getCurrentUser } from "@/api/authApi";
import { useActiveManagedProfile } from "@/hooks/useActiveManagedProfile";
import { useScopeActivities } from "@/hooks/useScopeActivities";
import { PREDEFINED_MODULES, type Activity, type AppModule } from "@/data/staticData";
import { isModuleBlockedByStatus, useModuleCatalogStore } from "@/stores/moduleCatalogStore";

export interface ModuleUsage {
  module: AppModule;
  /** Activités (dans le filtre du header) qui utilisent ce module. */
  activities: Activity[];
}

/**
 * Modules utilisés par les activités du filtre du header, chacun avec la liste
 * des activités qui l'utilisent. Le filtre du header n'est jamais modifié.
 */
export function useModuleActivities() {
  const isManagedProfile = Boolean(getCurrentUser()?.profileId);
  const { data: managedProfile } = useActiveManagedProfile();
  const { visibleActivities, scopeActivityIds, isLoading: activitiesLoading } = useScopeActivities();
  const getModuleStatus = useModuleCatalogStore((s) => s.getModuleStatus);

  const scopeActivities = useMemo(
    () => visibleActivities.filter((activity) => scopeActivityIds.includes(activity.id)),
    [scopeActivityIds, visibleActivities],
  );

  // Même clé de cache que la page Modules, qui l'invalide après modification.
  const moduleQueries = useQueries({
    queries: scopeActivities.map((activity) => ({
      queryKey: ["activityModules", activity.id],
      queryFn: () => getActivityModules(activity.id),
      staleTime: 30_000,
    })),
  });

  const moduleIdsKey = JSON.stringify(moduleQueries.map((query) => query.data ?? null));
  const modulesLoading = moduleQueries.some((query) => query.isLoading);

  const usages = useMemo<ModuleUsage[]>(() => {
    const allowedLinks = new Set(managedProfile?.moduleLinks ?? []);
    const moduleIdsByActivity = JSON.parse(moduleIdsKey) as (string[] | null)[];

    return PREDEFINED_MODULES.filter((module) => !isModuleBlockedByStatus(getModuleStatus(module.id)))
      .map((module) => ({
        module,
        activities: scopeActivities.filter((activity, index) => {
          if (!(moduleIdsByActivity[index] ?? []).includes(module.id)) return false;
          return !isManagedProfile || allowedLinks.has(`${activity.id}::${module.id}`);
        }),
      }))
      .filter((usage) => usage.activities.length > 0);
  }, [getModuleStatus, isManagedProfile, managedProfile?.moduleLinks, moduleIdsKey, scopeActivities]);

  const getModuleActivities = (moduleId: string | undefined): Activity[] =>
    usages.find((usage) => usage.module.id === moduleId)?.activities ?? [];

  return {
    usages,
    getModuleActivities,
    isLoading: activitiesLoading || modulesLoading,
  };
}
