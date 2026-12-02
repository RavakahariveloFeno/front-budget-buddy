import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Notifications internes à Pilgo Intelligence (indépendantes du système de
 * notifications global de l'application).
 *
 * Les alertes sont recalculées par le backend à partir des données réelles et
 * portent un identifiant déterministe (règle + activité + période). Seul l'état
 * « lu » est mémorisé ici, par utilisateur / profil.
 */
const MAX_READ_IDS_PER_SCOPE = 300;

interface IntelligenceNotificationStore {
  readIds: Record<string, string[]>;
  markAsRead: (scope: string, ids: string[]) => void;
}

export const useIntelligenceNotificationStore = create<IntelligenceNotificationStore>()(
  persist(
    (set) => ({
      readIds: {},
      markAsRead: (scope, ids) =>
        set((state) => {
          const current = state.readIds[scope] ?? [];
          const merged = Array.from(new Set([...current, ...ids]));
          if (merged.length === current.length) return state;
          return {
            readIds: {
              ...state.readIds,
              [scope]: merged.slice(-MAX_READ_IDS_PER_SCOPE),
            },
          };
        }),
    }),
    { name: "bb:pilgo-intelligence-read" },
  ),
);
