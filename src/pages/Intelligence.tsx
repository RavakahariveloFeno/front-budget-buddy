import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BrainCircuit, Check, AlertTriangle, Eye, LoaderCircle } from "lucide-react";
import Header from "@/components/layout/Header";
import { getCurrentUser, getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceAnomalies,
  markAllIntelligenceAnomaliesAsSeen,
  getPilgoIntelligenceSettings,
  updateIntelligenceAnomalyState,
  type IntelligenceAnomaly,
} from "@/api/intelligenceApi";
import { formatCurrency, formatDate } from "@/data/staticData";
import { Button } from "@/components/ui/button";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import { useNavigate } from "react-router-dom";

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

export default function Intelligence() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();
  const settingsKey = ["pilgo-intelligence", "settings", currentUserId];
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: settingsKey,
    queryFn: getPilgoIntelligenceSettings,
    enabled: Boolean(currentUserId),
  });
  const anomaliesKey = [
    "pilgo-intelligence",
    "anomalies",
    currentUserId,
    selectedActivityId ?? "all",
  ];
  const anomaliesQuery = useQuery({
    queryKey: anomaliesKey,
    queryFn: () => getIntelligenceAnomalies(selectedActivityId ?? undefined),
    enabled: Boolean(settings?.enabled),
    refetchInterval: settings?.enabled ? 30_000 : false,
  });
  const stateMutation = useMutation({
    mutationFn: ({ expenseId, status }: { expenseId: string; status: "SEEN" | "RESOLVED" }) =>
      updateIntelligenceAnomalyState(expenseId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["pilgo-intelligence"] });
    },
  });

  const markAllSeenMutation = useMutation({
    mutationFn: () => markAllIntelligenceAnomaliesAsSeen(selectedActivityId ?? undefined),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["pilgo-intelligence"] });
    },
  });

  const items = anomaliesQuery.data?.items ?? [];
  const newAnomalyCount = items.filter((item) => item.state === null).length;

  return (
    <div className="animate-fade-in">
      <Header
        title="Pilgo Intelligence"
        subtitle="Détection des dépenses inhabituelles"
      />

      <div className="p-6 space-y-5">
        {settingsLoading ? (
          <div className="stat-card flex items-center gap-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            <LoaderCircle size={16} className="animate-spin" />
            Chargement de Pilgo Intelligence…
          </div>
        ) : !settings?.enabled ? (
          <div
            className="rounded-2xl border p-6"
            style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
          >
            <div className="flex items-start gap-3">
              <BrainCircuit size={21} style={{ color: "hsl(var(--primary))" }} />
              <div className="flex-1">
                <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                  Activez Pilgo Intelligence
                </p>
                <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Ce module global analyse les dépenses de toutes vos activités. Vous pouvez l’activer depuis la page Modules.
                </p>
                <Button className="mt-4" onClick={() => navigate("/modules")}>
                  Ouvrir les modules
                </Button>
              </div>
            </div>
          </div>
        ) : (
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
                  <BrainCircuit size={19} />
                </div>
                <div>
                  <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                    Dépenses anormales
                  </p>
                  <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                    Les montants sont comparés aux dépenses antérieures de leur catégorie, ou à l’historique global si la catégorie manque de données.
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
                {newAnomalyCount > 0 && (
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
                  Il faut au moins {anomaliesQuery.data?.minimumHistory ?? 5} dépenses antérieures pour établir une comparaison fiable.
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
                            disabled={stateMutation.isPending}
                            onClick={() => stateMutation.mutate({ expenseId: anomaly.expenseId, status: "SEEN" })}
                          >
                            <Eye size={14} className="mr-2" />
                            Marquer comme consultée
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={stateMutation.isPending}
                            onClick={() => stateMutation.mutate({ expenseId: anomaly.expenseId, status: "RESOLVED" })}
                          >
                            <Check size={14} className="mr-2" />
                            Marquer comme traitée
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
