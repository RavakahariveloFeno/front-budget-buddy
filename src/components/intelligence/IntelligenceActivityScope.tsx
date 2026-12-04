import { createContext, useContext, type ReactNode } from "react";

/**
 * Activité analysée par les panneaux Pilgo Intelligence.
 * Toujours une activité précise : les analyses ne combinent jamais plusieurs activités.
 */
const IntelligenceActivityContext = createContext<string | null>(null);

export function IntelligenceActivityProvider({
  activityId,
  children,
}: {
  activityId: string;
  children: ReactNode;
}) {
  return (
    <IntelligenceActivityContext.Provider value={activityId}>
      {children}
    </IntelligenceActivityContext.Provider>
  );
}

export function useIntelligenceActivityId(): string {
  const activityId = useContext(IntelligenceActivityContext);
  if (!activityId) {
    throw new Error("useIntelligenceActivityId doit être utilisé dans IntelligenceActivityProvider.");
  }
  return activityId;
}
