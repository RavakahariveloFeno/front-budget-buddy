import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Eye, LoaderCircle } from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceAnomalies,
  markAllIntelligenceAnomaliesAsSeen,
  updateIntelligenceAnomalyState,
  type IntelligenceAnomaly,
} from "@/api/intelligenceApi";
import { formatCurrency, formatDate } from "@/data/staticData";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useActivityFilterStore } from "@/stores/activityFilterStore";

const ANOMALY_PAGE_SIZE = 10;
const ANOMALY_REFETCH_INTERVAL_MS = 120_000;

function getLevelLabel(level: IntelligenceAnomaly["level"]): string {
  if (level === "HIGH") return "Alerte élevée";
  if (level === "MEDIUM") return "À surveiller";
  return "Écart inhabituel";
}

function getStateLabel(anomaly: IntelligenceAnomaly): string {
  if (anomaly.state === "RESOLVED") return "Traitée";
  if (anomaly.state === "SEEN") return "Consultée";
  return "Nouvelle";
}

export default function AnomalyDetectionPanel() {
  const queryClient = useQueryClient();
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const [anomalyPage, setAnomalyPage] = useState(1);

  useEffect(() => {
    setAnomalyPage(1);
  }, [selectedActivityId]);

  const currentUserId = getCurrentUserId();
  const anomaliesKey = [
    "pilgo-intelligence",
    "anomalies",
    currentUserId,
    selectedActivityId ?? "all",
    anomalyPage,
    ANOMALY_PAGE_SIZE,
  ];

  const anomaliesQuery = useQuery({
    queryKey: anomaliesKey,
    queryFn: () => getIntelligenceAnomalies(selectedActivityId ?? undefined, anomalyPage, ANOMALY_PAGE_SIZE),
    enabled: Boolean(currentUserId),
    placeholderData: keepPreviousData,
    refetchInterval: ANOMALY_REFETCH_INTERVAL_MS,
  });

  // Seules les requêtes liées aux anomalies (liste, badge de l'onglet, badge du
  // menu) sont rafraîchies : les autres analyses ne dépendent pas de cet état.
  const refreshAnomalyQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["pilgo-intelligence", "anomalies"] });
    void queryClient.invalidateQueries({ queryKey: ["pilgo-intelligence", "summary"] });
  };
  const notifyError = (error: unknown) => {
    toast({
      title: "Action impossible",
      description: error instanceof Error ? error.message : "Réessayez dans un instant.",
      variant: "destructive",
    });
  };

  const stateMutation = useMutation({
    mutationFn: ({ expenseId, status }: { expenseId: string; status: "SEEN" | "RESOLVED" }) =>
      updateIntelligenceAnomalyState(expenseId, status),
    onSuccess: refreshAnomalyQueries,
    onError: notifyError,
  });

  const markAllSeenMutation = useMutation({
    mutationFn: () => markAllIntelligenceAnomaliesAsSeen(selectedActivityId ?? undefined),
    onSuccess: refreshAnomalyQueries,
    onError: notifyError,
  });
  const pendingExpenseId = stateMutation.isPending ? stateMutation.variables?.expenseId : undefined;

  const items = anomaliesQuery.data?.items ?? [];
  const totalCount = anomaliesQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ANOMALY_PAGE_SIZE));
  const resultStart = totalCount === 0 ? 0 : (anomalyPage - 1) * ANOMALY_PAGE_SIZE + 1;
  const resultEnd = Math.min(totalCount, anomalyPage * ANOMALY_PAGE_SIZE);

  useEffect(() => {
    if (anomaliesQuery.data && anomalyPage > totalPages) {
      setAnomalyPage(totalPages);
    }
  }, [anomaliesQuery.data, anomalyPage, totalPages]);

  return (
    <>
      <div
        className="rounded-2xl border p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "hsl(var(--primary-dim))", color: "hsl(var(--primary))" }}
          >
            <AlertTriangle size={19} />
          </div>
          <div>
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Dépenses anormales
            </p>
            <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
              Chaque dépense est comparée à l’historique de sa catégorie (24 derniers mois) ; une alerte exige au moins 1,5× l’habitude médiane. Les achats de stock générés par les ventes sont exclus.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="text-sm sm:text-right" style={{ color: "hsl(var(--muted-foreground))" }}>
            <span className="font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              {anomaliesQuery.data?.attentionCount ?? 0}
            </span>{" "}
            nouvelle(s) anomalie(s)
          </div>
          {(anomaliesQuery.data?.attentionCount ?? 0) > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={stateMutation.isPending || markAllSeenMutation.isPending}
              onClick={() => markAllSeenMutation.mutate()}
            >
              {markAllSeenMutation.isPending ? (
                <LoaderCircle size={14} className="mr-2 animate-spin" />
              ) : (
                <Eye size={14} className="mr-2" />
              )}
              Tout marquer comme consulté
            </Button>
          )}
        </div>
      </div>

      {anomaliesQuery.isLoading ? (
        <div className="stat-card flex items-center gap-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          <LoaderCircle size={16} className="animate-spin" />
          Analyse de l’historique des dépenses…
        </div>
      ) : anomaliesQuery.isError ? (
        <div className="rounded-xl border p-5" style={{ borderColor: "hsl(var(--destructive) / 0.35)", color: "hsl(var(--destructive))" }}>
          <p>Impossible de charger les anomalies pour le moment.</p>
          <Button variant="outline" className="mt-3" onClick={() => void anomaliesQuery.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border p-8 text-center" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}>
          <Check size={24} className="mx-auto" style={{ color: "hsl(var(--success))" }} />
          <p className="mt-3 font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Aucune anomalie détectée
          </p>
          <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            Vos dépenses restent conformes à vos habitudes. Une catégorie doit compter au moins{" "}
            {anomaliesQuery.data?.minimumHistory ?? 5} dépenses antérieures pour être analysée.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((anomaly) => (
            <article
              key={anomaly.expenseId}
              className="rounded-2xl border p-5"
              style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle
                      size={17}
                      style={{
                        color:
                          anomaly.level === "HIGH"
                            ? "hsl(var(--destructive))"
                            : anomaly.level === "MEDIUM"
                              ? "hsl(var(--warning))"
                              : "hsl(var(--primary))",
                      }}
                    />
                    <span className="text-xs px-2.5 py-1 rounded-full border font-medium" style={{
                      color: anomaly.level === "HIGH"
                        ? "hsl(var(--destructive))"
                        : anomaly.level === "MEDIUM"
                          ? "hsl(var(--warning))"
                          : "hsl(var(--primary))",
                      borderColor: anomaly.level === "HIGH"
                        ? "hsl(var(--destructive) / 0.35)"
                        : anomaly.level === "MEDIUM"
                          ? "hsl(var(--warning) / 0.35)"
                          : "hsl(var(--primary) / 0.35)",
                    }}>
                      {getLevelLabel(anomaly.level)}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full border" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}>
                      {getStateLabel(anomaly)}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-lg font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                      {formatCurrency(anomaly.amount)}
                    </h2>
                    <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {formatDate(anomaly.date)}
                    </span>
                  </div>
                  <p className="text-sm mt-1" style={{ color: "hsl(var(--foreground))" }}>
                    {anomaly.description || anomaly.categoryName || "Dépense"}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {[anomaly.categoryName, anomaly.activityName].filter(Boolean).join(" · ") || "Sans catégorie"}
                  </p>
                </div>

                <div className="rounded-xl p-4 min-w-56" style={{ background: "hsl(var(--secondary))" }}>
                  <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                    Comparaison historique
                  </p>
                  <p className="text-sm mt-2" style={{ color: "hsl(var(--foreground))" }}>
                    Habitude médiane : <strong>{formatCurrency(anomaly.baseline.median)}</strong>
                  </p>
                  <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                    Moyenne : {formatCurrency(anomaly.baseline.average)} · {anomaly.baseline.sampleCount} dépenses de référence
                  </p>
                  <p className="text-xs mt-2" style={{ color: "hsl(var(--foreground))" }}>
                    {anomaly.deviationRatio.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}× la médiane ·{" "}
                    {anomaly.method === "IQR" ? "intervalle interquartile" : "Z-Score"}
                  </p>
                </div>
              </div>

              {anomaly.state !== "RESOLVED" && (
                <div className="flex justify-end gap-2 mt-4 pt-4 border-t" style={{ borderColor: "hsl(var(--border))" }}>
                  {anomaly.state === null ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pendingExpenseId !== undefined || markAllSeenMutation.isPending}
                      onClick={() => stateMutation.mutate({ expenseId: anomaly.expenseId, status: "SEEN" })}
                    >
                      {pendingExpenseId === anomaly.expenseId ? <LoaderCircle size={14} className="mr-2 animate-spin" /> : <Eye size={14} className="mr-2" />}
                      Marquer comme consultée
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pendingExpenseId !== undefined || markAllSeenMutation.isPending}
                      onClick={() => stateMutation.mutate({ expenseId: anomaly.expenseId, status: "RESOLVED" })}
                    >
                      {pendingExpenseId === anomaly.expenseId ? <LoaderCircle size={14} className="mr-2 animate-spin" /> : <Check size={14} className="mr-2" />}
                      Marquer comme traitée
                    </Button>
                  )}
                </div>
              )}
            </article>
          ))}
          {totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row" style={{ borderColor: "hsl(var(--border))" }}>
              <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                {resultStart}–{resultEnd} sur {totalCount} anomalies
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={anomalyPage <= 1}
                  onClick={() => setAnomalyPage((currentPage) => Math.max(1, currentPage - 1))}
                >
                  <ChevronLeft size={14} className="mr-1" />
                  Précédent
                </Button>
                <span className="min-w-14 text-center text-xs font-medium" style={{ color: "hsl(var(--foreground))" }}>
                  {anomalyPage} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={anomalyPage >= totalPages}
                  onClick={() => setAnomalyPage((currentPage) => Math.min(totalPages, currentPage + 1))}
                >
                  Suivant
                  <ChevronRight size={14} className="ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
