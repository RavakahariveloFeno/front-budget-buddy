import { create } from "zustand";

/**
 * Dernière activité consultée pour chaque module, afin qu'un clic sur le module
 * dans le menu gauche ramène à l'activité sur laquelle on travaillait.
 * Indépendant du filtre d'activité du header.
 */
interface ModuleNavigationStore {
  lastActivityByModule: Record<string, string>;
  rememberActivity: (moduleId: string, activityId: string) => void;
}

export const useModuleNavigationStore = create<ModuleNavigationStore>()((set) => ({
  lastActivityByModule: {},
  rememberActivity: (moduleId, activityId) =>
    set((state) =>
      state.lastActivityByModule[moduleId] === activityId
        ? state
        : { lastActivityByModule: { ...state.lastActivityByModule, [moduleId]: activityId } },
    ),
}));
