import { useQuery } from "@tanstack/react-query";
import {
  BrainCircuit,
  CalendarClock,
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
import { useComparativeNotifications } from "@/hooks/useComparativeNotifications";
import Header from "@/components/layout/Header";
import AnomalyDetectionPanel from "@/components/intelligence/AnomalyDetectionPanel";
import BehaviorPanel from "@/components/intelligence/BehaviorPanel";
import BudgetSimulationPanel from "@/components/intelligence/BudgetSimulationPanel";
import ExpenseForecastPanel from "@/components/intelligence/ExpenseForecastPanel";
import HealthPanel from "@/components/intelligence/HealthPanel";
import RecurringPanel from "@/components/intelligence/RecurringPanel";
import SavingPanel from "@/components/intelligence/SavingPanel";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getCurrentUserId } from "@/api/authApi";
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
import { useNavigate } from "react-router-dom";

const SUMMARY_REFETCH_INTERVAL_MS = 120_000;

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
  const selectedActivityId = useActivityFilterStore(
    (state) => state.selectedActivityId,
  );
  const currentUserId = getCurrentUserId();

  const settingsKey = ["pilgo-intelligence", "settings", currentUserId];
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: settingsKey,
    queryFn: getPilgoIntelligenceSettings,
    enabled: Boolean(currentUserId),
  });

  const moduleEnabled = Boolean(settings?.enabled);

  const anomalySummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceAnomalySummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const forecastSummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "forecast-summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceForecastSummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const behaviorSummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "behavior-summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceBehaviorSummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const healthSummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "health-summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceHealthSummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const recurringSummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "recurring-summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceRecurringSummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const savingSummaryQuery = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "saving-summary",
      currentUserId,
      selectedActivityId ?? "all",
    ],
    queryFn: () =>
      getIntelligenceSavingSummary(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId) && moduleEnabled,
    staleTime: 30_000,
    refetchInterval: SUMMARY_REFETCH_INTERVAL_MS,
  });

  const anomalyAlertCount = anomalySummaryQuery.data?.attentionCount ?? 0;
  const forecastAlertCount = forecastSummaryQuery.data?.alertCount ?? 0;
  const behaviorAlertCount = behaviorSummaryQuery.data?.attentionCount ?? 0;
  const healthAlertCount = healthSummaryQuery.data?.attentionCount ?? 0;
  const recurringAlertCount = recurringSummaryQuery.data?.attentionCount ?? 0;
  const savingAlertCount = savingSummaryQuery.data?.attentionCount ?? 0;
  const comparativeNotifications = useComparativeNotifications(moduleEnabled);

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
        ) : !settings?.enabled ? (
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
                  Ce module global analyse les dépenses de toutes vos activités.
                  Vous pouvez l’activer depuis la page Modules.
                </p>
                <Button className="mt-4" onClick={() => navigate("/modules")}>
                  Ouvrir les modules
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="anomalies" className="space-y-5">
            <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border bg-secondary p-1">
              <TabsTrigger
                value="anomalies"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <ShieldAlert size={15} />
                Anomalies
                <TabBadge count={anomalyAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="forecast"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <TrendingUp size={15} />
                Prévisions
                <TabBadge count={forecastAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="behavior"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <Repeat size={15} />
                Habitudes
                <TabBadge count={behaviorAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="health"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <HeartPulse size={15} />
                Santé
                <TabBadge count={healthAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="recurring"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <CalendarClock size={15} />
                Récurrentes
                <TabBadge count={recurringAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="saving"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <PiggyBank size={15} />
                Épargne
                <TabBadge count={savingAlertCount} />
              </TabsTrigger>
              <TabsTrigger
                value="simulation"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
              >
                <SlidersHorizontal size={15} />
                Simulation
              </TabsTrigger>
              <TabsTrigger
                value="comparative"
                className="gap-2 whitespace-nowrap px-3 py-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary"
                title="Intelligence comparative et rentabilité des activités"
              >
                <Scale size={15} />
                Comparatif des activités
                <TabBadge count={comparativeNotifications.unreadCount} />
              </TabsTrigger>
            </TabsList>

            <TabsContent value="anomalies" className="space-y-5">
              <AnomalyDetectionPanel />
            </TabsContent>

            <TabsContent value="forecast" className="space-y-5">
              <ExpenseForecastPanel />
            </TabsContent>

            <TabsContent value="behavior" className="space-y-5">
              <BehaviorPanel />
            </TabsContent>

            <TabsContent value="health" className="space-y-5">
              <HealthPanel />
            </TabsContent>

            <TabsContent value="recurring" className="space-y-5">
              <RecurringPanel />
            </TabsContent>

            <TabsContent value="saving" className="space-y-5">
              <SavingPanel />
            </TabsContent>
            <TabsContent value="simulation" className="space-y-5">
              <BudgetSimulationPanel />
            </TabsContent>
            <TabsContent value="comparative" className="space-y-5">
              <ComparativePanel
                unreadIds={comparativeNotifications.unreadIds}
                onAlertsViewed={comparativeNotifications.markAsRead}
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
