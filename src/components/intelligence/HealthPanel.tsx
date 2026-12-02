import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Lightbulb,
  Target,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceHealth,
  type HealthLevel,
  type IntelligenceHealthIndicator,
  type IntelligenceHealthObservation,
  type IntelligenceHealthRecommendation,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import { CHART_TOOLTIP_STYLE as TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import {
  PanelError,
  PanelInsufficientData,
  PanelLoading,
} from "@/components/intelligence/PanelStates";

const LEVEL_META: Record<
  HealthLevel,
  { label: string; color: string; background: string }
> = {
  EXCELLENT: {
    label: "Très bonne santé financière",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
  },
  GOOD: {
    label: "Bonne santé financière",
    color: "hsl(var(--primary))",
    background: "hsl(var(--primary-dim))",
  },
  FRAGILE: {
    label: "Santé financière fragile",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
  },
  CRITICAL: {
    label: "Situation financière préoccupante",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
  },
};

const STATUS_COLOR: Record<IntelligenceHealthIndicator["status"], string> = {
  GOOD: "hsl(var(--success))",
  WARNING: "hsl(var(--warning))",
  CRITICAL: "hsl(var(--destructive))",
  NEUTRAL: "hsl(var(--muted-foreground))",
};

const TONE_META: Record<
  IntelligenceHealthObservation["tone"],
  { color: string; background: string; icon: typeof Lightbulb }
> = {
  INFO: {
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
    icon: Lightbulb,
  },
  POSITIVE: {
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
    icon: CheckCircle2,
  },
  WARNING: {
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
    icon: AlertTriangle,
  },
};

const PRIORITY_META: Record<
  IntelligenceHealthRecommendation["priority"],
  { label: string; color: string; background: string }
> = {
  HIGH: {
    label: "Priorité haute",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
  },
  MEDIUM: {
    label: "Priorité moyenne",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
  },
  LOW: {
    label: "Priorité basse",
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
  },
};

const RELIABILITY_LABEL: Record<"LOW" | "MEDIUM" | "HIGH", string> = {
  HIGH: "Fiabilité élevée",
  MEDIUM: "Fiabilité moyenne",
  LOW: "Fiabilité limitée",
};

function formatPercentValue(value: number | null): string {
  if (value === null) return "—";
  return `${Math.round(value).toLocaleString("fr-FR")} %`;
}

function formatIndicatorValue(indicator: IntelligenceHealthIndicator): string {
  if (indicator.value === null) return "—";
  if (indicator.unit === "MONTHS") {
    const months = Math.round(indicator.value * 10) / 10;
    return `${months.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} mois`;
  }
  return formatPercentValue(indicator.value);
}

export default function HealthPanel() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();

  const healthQuery = useQuery({
    queryKey: ["pilgo-intelligence", "health", currentUserId, selectedActivityId ?? "all"],
    queryFn: () => getIntelligenceHealth(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
  });

  if (healthQuery.isLoading) {
    return <PanelLoading message="Évaluation de votre santé financière…" />;
  }

  if (healthQuery.isError) {
    return (
      <PanelError
        message="Impossible d’évaluer votre santé financière pour le moment."
        onRetry={() => void healthQuery.refetch()}
      />
    );
  }

  const health = healthQuery.data;
  if (!health) {
    return (
      <PanelInsufficientData
        title="Évaluation indisponible pour le moment"
        explanation="Aucune donnée disponible pour le moment."
        observedMonths={0}
        minimumMonths={1}
        progressDetail="0 / 1 mois minimum"
        footer="L’évaluation s’appuie uniquement sur vos revenus, dépenses, prêts et budgets enregistrés."
      />
    );
  }

  if (!health.hasEnoughData || health.score === null) {
    return (
      <PanelInsufficientData
        title="Évaluation indisponible pour le moment"
        explanation={health.explanation}
        observedMonths={health.monthsAnalysed}
        minimumMonths={1}
        progressDetail={`${health.monthsAnalysed} mois analysé(s)`}
        footer="Enregistrez vos revenus et vos dépenses pour permettre le calcul des indicateurs de santé financière."
      />
    );
  }

  const level = health.level ? LEVEL_META[health.level] : LEVEL_META.CRITICAL;
  const reliability = health.reliability;
  const firstMonth = health.monthlySeries[0]?.label ?? "";
  const lastMonth = health.monthlySeries[health.monthlySeries.length - 1]?.label ?? "";
  const exceededBudgets = health.budget.items.filter((item) => item.exceeded).slice(0, 3);
  const savingsRate = health.savingsRate;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Score de santé financière
              </p>
              <div className="mt-2 flex items-end gap-2">
                <span className="text-4xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {health.score}
                </span>
                <span className="text-sm mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  / 100
                </span>
              </div>
              <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {firstMonth} → {lastMonth} · {health.monthsAnalysed} mois complets
              </p>
            </div>
            <span
              className="rounded-full px-3 py-1 text-xs font-medium"
              style={{ color: level.color, background: level.background }}
            >
              {level.label}
            </span>
          </div>

          <div className="h-2 rounded-full" style={{ background: "hsl(var(--border))" }}>
            <div
              className="h-2 rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, health.score))}%`, background: level.color }}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Revenus totaux
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--success))" }}>
                {formatCurrency(health.totalIncome)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {formatCurrency(health.averageMonthlyIncome)} / mois
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Dépenses totales
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--destructive))" }}>
                {formatCurrency(health.totalExpenses)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {formatCurrency(health.averageMonthlyExpenses)} / mois
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Solde net
              </p>
              <p
                className="text-sm font-semibold mt-1"
                style={{ color: health.netCashFlow >= 0 ? "hsl(var(--success))" : "hsl(var(--destructive))" }}
              >
                {formatCurrency(health.netCashFlow)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                Capacité d’épargne {formatPercentValue(savingsRate)}
              </p>
            </div>
          </div>
        </div>

        <div className="stat-card flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Gauge size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Fiabilité du score
            </p>
          </div>
          {reliability ? (
            <>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {reliability.score}
                </span>
                <span className="text-xs mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  / 100
                </span>
                <span className="ml-auto text-[11px] font-medium" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {RELIABILITY_LABEL[reliability.level]}
                </span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{ width: `${reliability.score}%`, background: "hsl(var(--primary))" }}
                />
              </div>
              <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                <li>
                  Indicateurs exploitables :{" "}
                  <span style={{ color: "hsl(var(--foreground))" }}>{reliability.availableWeight} %</span> de la pondération
                </li>
                <li>
                  Historique : <span style={{ color: "hsl(var(--foreground))" }}>{health.monthsAnalysed} mois</span> analysés
                </li>
                <li>Les indicateurs non mesurables sont exclus et leur poids est redistribué.</li>
              </ul>
            </>
          ) : (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Indicateur indisponible.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {health.indicators.map((indicator) => {
          const color = STATUS_COLOR[indicator.status];
          return (
            <div key={indicator.key} className="stat-card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
                  {indicator.label}
                </p>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}
                >
                  {indicator.weight} %
                </span>
              </div>

              <div>
                <p className="text-2xl font-display font-bold" style={{ color: indicator.available ? color : "hsl(var(--muted-foreground))" }}>
                  {indicator.available ? formatIndicatorValue(indicator) : "Non mesurable"}
                </p>
                <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                  <div
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: `${indicator.score === null ? 0 : Math.min(100, Math.max(0, indicator.score))}%`,
                      background: color,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {indicator.note ?? ""}
                </p>
                {indicator.score !== null && (
                  <span className="text-[11px] font-semibold" style={{ color }}>
                    {indicator.score}/100
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="stat-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Évolution financière
          </p>
          <span className="badge-info">Revenus · Dépenses · Solde cumulé</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={health.monthlySeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(224,22%,18%)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            />
            <Tooltip
              {...TOOLTIP_STYLE}
              cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Bar dataKey="income" name="Revenus" fill="hsl(158,64%,52%)" radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Bar dataKey="expense" name="Dépenses" fill="hsl(351,75%,58%)" radius={[4, 4, 0, 0]} maxBarSize={26} />
            <Line
              type="monotone"
              dataKey="cumulative"
              name="Solde cumulé"
              stroke="hsl(217,91%,60%)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Le solde cumulé additionne les écarts mensuels entre revenus et dépenses sur la période analysée.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card space-y-3">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Endettement
          </p>
          <div>
            <p className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
              {formatPercentValue(health.debt.repaymentRatio)}
            </p>
            <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
              de vos revenus mensuels remboursés
            </p>
          </div>
          <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li>
              Remboursement moyen :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>{formatCurrency(health.debt.monthlyRepayment)}</span> / mois
            </li>
            <li>
              Prêts en cours :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {health.debt.activeBorrowedCount} · {formatCurrency(health.debt.outstandingBorrowed)}
              </span>{" "}
              restant
            </li>
            <li>
              Sommes prêtées en attente :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {health.debt.activeLentCount} · {formatCurrency(health.debt.outstandingLent)}
              </span>
            </li>
          </ul>
          {health.debt.outstandingLent > 0 && (
            <p className="text-[11px] rounded-lg px-2.5 py-2" style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}>
              Les sommes prêtées à des tiers ne sont pas considérées comme immédiatement disponibles.
            </p>
          )}
        </div>

        <div className="stat-card space-y-3">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Revenus
          </p>
          <div>
            <p className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
              {formatCurrency(health.income.averageMonthly)}
            </p>
            <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
              revenus moyens par mois
            </p>
          </div>
          <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li>
              Régularité :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {health.income.volatility === null
                  ? "non mesurable"
                  : `variation de ${Math.round(health.income.volatility * 100)} %`}
              </span>
            </li>
            <li>
              Part récurrente :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>{formatPercentValue(health.income.recurringShare)}</span>
            </li>
            <li>
              Mois avec revenus :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {health.income.monthsWithIncome} / {health.monthsAnalysed}
              </span>
            </li>
          </ul>
        </div>

        <div className="stat-card space-y-3">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Maîtrise du budget
          </p>
          {health.budget.budgetCount === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucun budget défini sur la période.
            </p>
          ) : (
            <>
              <div>
                <p className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {formatPercentValue(health.budget.averageUsageRatio)}
                </p>
                <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  consommation moyenne de vos budgets ({health.budget.budgetCount} budget(s))
                </p>
              </div>
              {health.budget.monthlyBudgeted > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                    <span>Budgets mensuels</span>
                    <span style={{ color: "hsl(var(--foreground))" }}>
                      {formatCurrency(health.budget.monthlySpent)} / {formatCurrency(health.budget.monthlyBudgeted)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            2,
                            health.budget.monthlyBudgeted > 0
                              ? (health.budget.monthlySpent / health.budget.monthlyBudgeted) * 100
                              : 0,
                          ),
                        )}%`,
                        background:
                          health.budget.monthlySpent > health.budget.monthlyBudgeted
                            ? "hsl(var(--destructive))"
                            : "hsl(var(--primary))",
                      }}
                    />
                  </div>
                </div>
              )}
              {exceededBudgets.length > 0 && (
                <ul className="text-xs space-y-1" style={{ color: "hsl(var(--destructive))" }}>
                  {exceededBudgets.map((item) => (
                    <li key={item.id}>
                      {item.activityName ?? "Budget global"} · {formatCurrency(item.spent)} / {formatCurrency(item.amount)}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} style={{ color: "hsl(var(--success))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Points forts
            </p>
          </div>
          {health.strengths.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucun point fort marqué sur la période.
            </p>
          ) : (
            <ul className="text-sm space-y-2" style={{ color: "hsl(var(--muted-foreground))" }}>
              {health.strengths.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: "hsl(var(--success))" }} />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} style={{ color: "hsl(var(--warning))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Points à améliorer
            </p>
          </div>
          {health.improvements.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucun point faible détecté sur les indicateurs mesurables.
            </p>
          ) : (
            <ul className="text-sm space-y-2" style={{ color: "hsl(var(--muted-foreground))" }}>
              {health.improvements.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: "hsl(var(--warning))" }} />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Observations de Pilgo
            </p>
          </div>
          {health.observations.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucune observation confirmée par les données sur la période.
            </p>
          ) : (
            <ul className="space-y-2">
              {health.observations.map((observation) => {
                const tone = TONE_META[observation.tone];
                const ToneIcon = tone.icon;
                return (
                  <li
                    key={observation.id}
                    className="flex items-start gap-3 rounded-xl px-3 py-2.5"
                    style={{ background: "hsl(var(--secondary))" }}
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg"
                      style={{ background: tone.background, color: tone.color }}
                    >
                      <ToneIcon size={13} />
                    </span>
                    <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {observation.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <Target size={18} style={{ color: "hsl(var(--info))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Recommandations
            </p>
          </div>
          {health.recommendations.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucune recommandation nécessaire sur la période.
            </p>
          ) : (
            <ul className="space-y-2">
              {health.recommendations.map((recommendation) => {
                const priority = PRIORITY_META[recommendation.priority];
                return (
                  <li
                    key={recommendation.id}
                    className="rounded-xl px-3 py-2.5"
                    style={{ background: "hsl(var(--secondary))" }}
                  >
                    <span
                      className="inline-block rounded-full px-2 py-0.5 text-[10px] font-medium"
                      style={{ color: priority.color, background: priority.background }}
                    >
                      {priority.label}
                    </span>
                    <p className="text-xs mt-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {recommendation.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        {health.explanation}
      </p>
    </div>
  );
}
