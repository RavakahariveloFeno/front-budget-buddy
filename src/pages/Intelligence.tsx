import { useState, type ReactNode } from "react";
import {
  BrainCircuit,
  CalendarClock,
  FolderOpen,
  HeartPulse,
  LoaderCircle,
  PiggyBank,
  Repeat,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import ComparativePanel from "@/components/intelligence/comparative/ComparativePanel";
import { useIntelligenceNotifications, type NotificationTab } from "@/hooks/useIntelligenceNotifications";
import { useScopeActivities } from "@/hooks/useScopeActivities";
import Header from "@/components/layout/Header";
import AnomalyDetectionPanel from "@/components/intelligence/AnomalyDetectionPanel";
import BehaviorPanel from "@/components/intelligence/BehaviorPanel";
import BudgetSimulationPanel from "@/components/intelligence/BudgetSimulationPanel";
import ExpenseForecastPanel from "@/components/intelligence/ExpenseForecastPanel";
import HealthPanel from "@/components/intelligence/HealthPanel";
import { IntelligenceActivityProvider } from "@/components/intelligence/IntelligenceActivityScope";
import ActivityScopeSwitcher from "@/components/layout/ActivityScopeSwitcher";
import RecurringPanel from "@/components/intelligence/RecurringPanel";
import SavingPanel from "@/components/intelligence/SavingPanel";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";

function TabBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none"
      style={{
        background: "hsl(var(--destructive))",
        color: "hsl(var(--destructive-foreground))",
      }}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function Intelligence() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("anomalies");
  const notifications = useIntelligenceNotifications();
  const moduleEnabled = notifications.enabled;
  const settingsLoading = notifications.settingsLoading;
  const {
    allActivitiesSelected,
    selectedActivityId,
    visibleActivities,
    isLoading: activitiesLoading,
  } = useScopeActivities();

  // « Toutes les activités » : les analyses ne sont jamais combinées. Chaque
  // activité a sa propre analyse, l'utilisateur passe de l'une à l'autre.
  const [browsedActivityId, setBrowsedActivityId] = useState<string | null>(null);
  const browsedActivity =
    visibleActivities.find((activity) => activity.id === browsedActivityId) ??
    visibleActivities[0] ??
    null;
  const analysedActivityId = allActivitiesSelected
    ? browsedActivity?.id ?? null
    : selectedActivityId;

  // Quand l'utilisateur ouvre un onglet ou une activité, les alertes affichées
  // sont marquées comme lues pour cette activité uniquement.
  const markViewed = (tab: string, activityId: string | null) => {
    if (tab === "simulation") return;
    if (tab === "comparative") {
      notifications.markTabAsRead("comparative");
      return;
    }
    if (activityId) notifications.markTabAsRead(tab as NotificationTab, activityId);
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    markViewed(tab, analysedActivityId);
  };

  const handleActivityChange = (activityId: string) => {
    setBrowsedActivityId(activityId);
    markViewed(activeTab, activityId);
  };

  const showActivitySwitcher =
    allActivitiesSelected &&
    activeTab !== "comparative" &&
    visibleActivities.length > 1 &&
    browsedActivity !== null;

  const renderAnalysis = (panel: ReactNode) => {
    if (!analysedActivityId) {
      if (activitiesLoading) {
        return (
          <div
            className="stat-card flex items-center gap-3 text-sm"
            style={{ color: "hsl(var(--muted-foreground))" }}
          >
            <LoaderCircle size={16} className="animate-spin" />
            Chargement des activités…
          </div>
        );
      }
      return (
        <div
          className="rounded-2xl border p-6"
          style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
        >
          <div className="flex items-start gap-3">
            <FolderOpen size={21} style={{ color: "hsl(var(--primary))" }} />
            <div className="flex-1">
              <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                Aucune activité à analyser
              </p>
              <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                Pilgo Intelligence analyse chaque activité séparément. Créez une activité pour
                obtenir vos premières analyses.
              </p>
              <Button className="mt-4" onClick={() => navigate("/activities")}>
                Gérer les activités
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <IntelligenceActivityProvider activityId={analysedActivityId}>
        {panel}
      </IntelligenceActivityProvider>
    );
  };

  return (
    <div className="animate-fade-in">
      <Header
        title="Pilgo Intelligence"
        subtitle="Analyses, prévisions et simulation de vos finances"
      />

      <div className="p-6 space-y-5">
        {settingsLoading ? (
          <div
            className="stat-card flex items-center gap-3 text-sm"
            style={{ color: "hsl(var(--muted-foreground))" }}
          >
            <LoaderCircle size={16} className="animate-spin" />
            Chargement de Pilgo Intelligence…
          </div>
        ) : !moduleEnabled ? (
          <div
            className="rounded-2xl border p-6"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--card))",
            }}
          >
            <div className="flex items-start gap-3">
              <BrainCircuit
                size={21}
                style={{ color: "hsl(var(--primary))" }}
              />
              <div className="flex-1">
                <p
                  className="font-display font-semibold"
                  style={{ color: "hsl(var(--foreground))" }}
                >
                  Activez Pilgo Intelligence
                </p>
                <p
                  className="text-sm mt-1"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  Ce module global analyse les dépenses de chacune de vos activités.
                  Vous pouvez l’activer depuis la page Modules.
                </p>
                <Button className="mt-4" onClick={() => navigate("/modules")}>
                  Ouvrir les modules
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="space-y-5"
          >
            <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border bg-secondary p-1">
              <TabsTrigger
                value="anomalies"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <ShieldAlert size={15} />
                Dépenses inhabituelles
                <TabBadge count={notifications.counts.anomalies} />
              </TabsTrigger>
              <TabsTrigger
                value="forecast"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <TrendingUp size={15} />
                Prévisions de dépenses
                <TabBadge count={notifications.counts.forecast} />
              </TabsTrigger>
              <TabsTrigger
                value="behavior"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <Repeat size={15} />
                Habitudes de dépense
                <TabBadge count={notifications.counts.behavior} />
              </TabsTrigger>
              <TabsTrigger
                value="health"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <HeartPulse size={15} />
                Santé financière
                <TabBadge count={notifications.counts.health} />
              </TabsTrigger>
              <TabsTrigger
                value="recurring"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <CalendarClock size={15} />
                Dépenses récurrentes
                <TabBadge count={notifications.counts.recurring} />
              </TabsTrigger>
              <TabsTrigger
                value="saving"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <PiggyBank size={15} />
                Capacité d’épargne
                <TabBadge count={notifications.counts.saving} />
              </TabsTrigger>
              <TabsTrigger
                value="simulation"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <SlidersHorizontal size={15} />
                Simulation de budget
              </TabsTrigger>
              <TabsTrigger
                value="comparative"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
                title="Intelligence comparative et rentabilité des activités"
              >
                <Scale size={15} />
                Comparatif des activités
                <TabBadge count={notifications.counts.comparative} />
              </TabsTrigger>
            </TabsList>

            {showActivitySwitcher && browsedActivity && (
              <ActivityScopeSwitcher
                activities={visibleActivities}
                activeActivityId={browsedActivity.id}
                onChange={handleActivityChange}
                alertCounts={notifications.countsForTab(activeTab)}
              />
            )}

            <TabsContent value="anomalies" className="space-y-5">
              {renderAnalysis(<AnomalyDetectionPanel />)}
            </TabsContent>

            <TabsContent value="forecast" className="space-y-5">
              {renderAnalysis(<ExpenseForecastPanel />)}
            </TabsContent>

            <TabsContent value="behavior" className="space-y-5">
              {renderAnalysis(<BehaviorPanel />)}
            </TabsContent>

            <TabsContent value="health" className="space-y-5">
              {renderAnalysis(<HealthPanel />)}
            </TabsContent>

            <TabsContent value="recurring" className="space-y-5">
              {renderAnalysis(<RecurringPanel />)}
            </TabsContent>

            <TabsContent value="saving" className="space-y-5">
              {renderAnalysis(<SavingPanel />)}
            </TabsContent>

            <TabsContent value="simulation" className="space-y-5">
              {renderAnalysis(<BudgetSimulationPanel />)}
            </TabsContent>

            <TabsContent value="comparative" className="space-y-5">
              <ComparativePanel
                unreadIds={[]}
                onAlertsViewed={() => notifications.markTabAsRead("comparative")}
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
