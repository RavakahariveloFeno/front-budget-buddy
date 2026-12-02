import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  PiggyBank,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceSaving,
  type IntelligenceSavingObservation,
  type IntelligenceSavingScenario,
  type SavingTrend,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CHART_TOOLTIP_STYLE as TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import {
  PanelError,
  PanelInsufficientData,
  PanelLoading,
} from "@/components/intelligence/PanelStates";

const TONE_META: Record<
  IntelligenceSavingObservation["tone"],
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

const TREND_META: Record<
  SavingTrend,
  { label: string; color: string; background: string; icon: typeof TrendingUp }
> = {
  UP: {
    label: "En progression",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
    icon: TrendingUp,
  },
  DOWN: {
    label: "En diminution",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
    icon: TrendingDown,
  },
  STABLE: {
    label: "Stable",
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
    icon: Target,
  },
  IRREGULAR: {
    label: "Irrégulière",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
    icon: AlertTriangle,
  },
};

function StabilityBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 70
      ? "hsl(var(--success))"
      : value >= 45
        ? "hsl(var(--warning))"
        : "hsl(var(--destructive))";
  return (
    <div>
      <div className="flex items-center justify-between text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        <span>{label}</span>
        <span style={{ color: "hsl(var(--foreground))" }}>{value} %</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
        <div
          className="h-1.5 rounded-full transition-all"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
        />
      </div>
    </div>
  );
}

function monthsToReach(target: number, monthly: number): number | null {
  if (!Number.isFinite(target) || target <= 0) return null;
  if (!Number.isFinite(monthly) || monthly <= 0) return null;
  return Math.ceil(target / monthly);
}

function formatTargetDate(months: number): string {
  // 1er du mois cible : évite le débordement de setMonth (31 janv. + 1 mois → mars).
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + months, 1);
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

function scenarioReach(
  scenario: IntelligenceSavingScenario,
  target: number,
): { months: number | null; date: string | null } {
  const months = monthsToReach(target, scenario.monthlyAmount);
  return { months, date: months === null ? null : formatTargetDate(months) };
}

export default function SavingPanel() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();
  const [targetInput, setTargetInput] = useState<string>("");

  const savingQuery = useQuery({
    queryKey: ["pilgo-intelligence", "saving", currentUserId, selectedActivityId ?? "all"],
    queryFn: () => getIntelligenceSaving(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
  });

  if (savingQuery.isLoading) {
    return <PanelLoading message="Analyse de votre capacité d’épargne…" />;
  }

  if (savingQuery.isError) {
    return (
      <PanelError
        message="Impossible d’analyser votre capacité d’épargne pour le moment."
        onRetry={() => void savingQuery.refetch()}
      />
    );
  }

  const saving = savingQuery.data;
  if (!saving) {
    return (
      <PanelInsufficientData
        title="Analyse indisponible pour le moment"
        explanation="Aucune donnée disponible pour le moment."
        observedMonths={0}
        minimumMonths={2}
        progressDetail="0 / 2 mois minimum"
        footer="L’analyse s’appuie uniquement sur vos revenus et dépenses réellement enregistrés."
      />
    );
  }

  if (!saving.hasEnoughData) {
    return (
      <PanelInsufficientData
        title="Analyse indisponible pour le moment"
        explanation={saving.explanation}
        observedMonths={saving.monthsAnalysed}
        minimumMonths={2}
        progressDetail={`${saving.monthsAnalysed} / 2 mois minimum`}
        footer="Au moins deux mois de revenus et quelques dépenses sont nécessaires pour estimer une capacité d’épargne fiable."
      />
    );
  }

  const trend = TREND_META[saving.marginTrend];
  const TrendIcon = trend.icon;
  const rateTrend = TREND_META[saving.savingsRateTrend];
  const capacity = saving.monthlyCapacityAfterCommitments;

  const parsedTarget = Number.parseFloat(targetInput.replace(",", "."));
  const target =
    Number.isFinite(parsedTarget) && parsedTarget > 0
      ? parsedTarget
      : capacity > 0
        ? Math.round(capacity * 6)
        : 0;
  const hasTarget = target > 0;
  const targetMonths = hasTarget ? monthsToReach(target, capacity) : null;

  const projectionMonths = Math.min(targetMonths ?? 24, 36);
  const projectionData = Array.from({ length: projectionMonths + 1 }, (_, index) => ({
    month: index,
    saved: Math.round(capacity * index),
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Capacité d’épargne mensuelle estimée
              </p>
              <p className="mt-2 text-3xl font-display font-bold" style={{ color: "hsl(var(--primary))" }}>
                {formatCurrency(capacity)}
              </p>
              <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                soit environ {formatCurrency(saving.annualCapacity)} par an
                {saving.monthlyLoanRepayment > 0
                  ? ` · ${formatCurrency(saving.monthlyLoanRepayment)} de remboursements déjà déduits`
                  : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                style={{ color: trend.color, background: trend.background }}
              >
                <TrendIcon size={14} />
                Marge {trend.label.toLowerCase()}
              </span>
              {saving.reliability && (
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{
                    color:
                      saving.reliability.level === "HIGH"
                        ? "hsl(var(--success))"
                        : saving.reliability.level === "MEDIUM"
                          ? "hsl(var(--warning))"
                          : "hsl(var(--destructive))",
                    background:
                      saving.reliability.level === "HIGH"
                        ? "hsl(var(--success-dim))"
                        : saving.reliability.level === "MEDIUM"
                          ? "hsl(var(--warning-dim))"
                          : "hsl(var(--destructive-dim))",
                  }}
                >
                  Fiabilité {saving.reliability.score}/100
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Revenus moyens
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--success))" }}>
                {formatCurrency(saving.averageMonthlyIncome)}
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Dépenses moyennes
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--destructive))" }}>
                {formatCurrency(saving.averageMonthlyExpenses)}
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Marge moyenne
              </p>
              <p
                className="text-sm font-semibold mt-1"
                style={{
                  color:
                    saving.averageMargin >= 0 ? "hsl(var(--foreground))" : "hsl(var(--destructive))",
                }}
              >
                {formatCurrency(saving.averageMargin)}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                médiane {formatCurrency(saving.medianMargin)}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Taux d’épargne indicatif
              </p>
              <div className="mt-1 flex items-center gap-2">
                <p className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                  {saving.savingsRate === null ? "—" : `${Math.round(saving.savingsRate)} %`}
                </p>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{ color: rateTrend.color, background: rateTrend.background }}
                >
                  {rateTrend.label}
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                (revenus − dépenses) / revenus
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Réserve de prudence
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
                {formatCurrency(saving.prudenceBuffer)}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                écart entre marge médiane et capacité retenue
              </p>
            </div>
          </div>
        </div>

        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <PiggyBank size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Stabilité
            </p>
          </div>
          <StabilityBar label="Revenus" value={saving.incomeStability} />
          <StabilityBar label="Dépenses" value={saving.expenseStability} />
          <StabilityBar label="Marge financière" value={saving.marginStability} />
          <ul className="text-xs space-y-1.5 pt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li>
              Charges récurrentes :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {formatCurrency(saving.recurringMonthlyTotal)} / mois
              </span>{" "}
              ({saving.recurringCount})
            </li>
            <li>
              Dépenses variables :{" "}
              <span style={{ color: "hsl(var(--foreground))" }}>
                {formatCurrency(saving.variableMonthlyExpenses)} / mois
              </span>
            </li>
            <li>
              Historique : <span style={{ color: "hsl(var(--foreground))" }}>{saving.monthsAnalysed} mois</span> analysés
            </li>
          </ul>
        </div>
      </div>

      <div className="stat-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Évolution de la capacité d’épargne
          </p>
          <span className="badge-info">Marge mensuelle · cumul · capacité</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={saving.monthlySeries}>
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
            <ReferenceLine
              y={saving.monthlyCapacity}
              stroke="hsl(38,92%,55%)"
              strokeDasharray="4 4"
              label={{ value: "Marge prudente (avant prêts)", fill: "hsl(38,92%,55%)", fontSize: 10, position: "insideTopRight" }}
            />
            <Bar dataKey="margin" name="Marge du mois" radius={[4, 4, 0, 0]} maxBarSize={36}>
              {saving.monthlySeries.map((month) => (
                <Cell
                  key={month.key}
                  fill={month.margin >= 0 ? "hsl(158,64%,52%)" : "hsl(351,75%,58%)"}
                />
              ))}
            </Bar>
            <Line
              type="monotone"
              dataKey="cumulativeMargin"
              name="Marge cumulée"
              stroke="hsl(217,91%,60%)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          La capacité retenue correspond au quartile défavorable de vos marges mensuelles, et non au meilleur mois.
        </p>
      </div>

      <div className="stat-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target size={18} style={{ color: "hsl(var(--info))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Simulation d’objectif d’épargne
            </p>
          </div>
          <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            Simulation indicative · aucune donnée n’est modifiée
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full max-w-56">
            <Label htmlFor="saving-target" className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Montant cible
            </Label>
            <Input
              id="saving-target"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder={capacity > 0 ? String(Math.round(capacity * 6)) : "0"}
              value={targetInput}
              onChange={(event) => setTargetInput(event.target.value)}
              className="mt-1"
            />
          </div>
          <div className="flex-1 min-w-48">
            <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Objectif retenu
            </p>
            <p className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              {hasTarget ? formatCurrency(target) : "—"}
            </p>
          </div>
          <div className="flex-1 min-w-48">
            <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Durée estimée
            </p>
            <p className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              {targetMonths === null
                ? "Non atteignable avec la capacité actuelle"
                : `≈ ${targetMonths} mois (${formatTargetDate(targetMonths)})`}
            </p>
          </div>
        </div>

        {saving.scenarios.length === 0 ? (
          <p className="text-sm" style={{ color: "hsl(var(--warning))" }}>
            Votre capacité d’épargne estimée est nulle : aucun objectif ne peut être projeté sans réduire les dépenses
            ou augmenter les revenus.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="text-left">Scénario</th>
                    <th className="text-right">Épargne mensuelle</th>
                    <th className="text-right">Durée estimée</th>
                    <th className="text-right">Atteinte</th>
                  </tr>
                </thead>
                <tbody>
                  {saving.scenarios.map((scenario) => {
                    const reach = scenarioReach(scenario, target);
                    return (
                      <tr key={scenario.id}>
                        <td>{scenario.label}</td>
                        <td className="text-right" style={{ color: "hsl(var(--foreground))" }}>
                          {formatCurrency(scenario.monthlyAmount)}
                        </td>
                        <td className="text-right">
                          {reach.months === null ? "—" : `${reach.months} mois`}
                        </td>
                        <td className="text-right" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {reach.date ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {hasTarget && projectionData.length > 1 && (
              <ResponsiveContainer width="100%" height={200}>
                <ComposedChart data={projectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(224,22%,18%)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `${value} m`}
                  />
                  <YAxis
                    tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tickFormatter={(value) => `${Math.round(value / 1000)}k`}
                  />
                  <Tooltip {...TOOLTIP_STYLE} formatter={(value: number) => formatCurrency(value)} />
                  <ReferenceLine
                    y={target}
                    stroke="hsl(38,92%,55%)"
                    strokeDasharray="4 4"
                    label={{ value: "Objectif", fill: "hsl(38,92%,55%)", fontSize: 10, position: "insideTopRight" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="saved"
                    name="Épargne projetée"
                    stroke="hsl(158,64%,52%)"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </>
        )}
      </div>

      <div className="stat-card space-y-3">
        <div className="flex items-center gap-2">
          <Lightbulb size={18} style={{ color: "hsl(var(--primary))" }} />
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Observations de Pilgo
          </p>
        </div>
        {saving.observations.length === 0 ? (
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            Aucune observation confirmée par les données sur la période.
          </p>
        ) : (
          <ul className="space-y-2">
            {saving.observations.map((observation) => {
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

      <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        {saving.explanation}
      </p>
    </div>
  );
}
