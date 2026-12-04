import { createContext, useContext } from "react";

/**
 * Portée d'affichage d'une page de module.
 * - showAllActivities = false : seule l'activité de l'URL (cas général) ;
 * - showAllActivities = true : toutes les activités, combinées. Réservé au
 *   module Calendrier & automatisation (option « Toutes » de la barre).
 */
export interface ModuleScope {
  showAllActivities: boolean;
}

export const ModuleScopeContext = createContext<ModuleScope>({ showAllActivities: false });

export function useModuleScope(): ModuleScope {
  return useContext(ModuleScopeContext);
}
