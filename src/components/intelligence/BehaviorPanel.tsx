import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Lightbulb,
  Minus,
  Sparkles,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceBehavior,
  type BehaviorConcentrationLabel,
  type BehaviorObservationTone,
  type BehaviorRegularity,
  type IntelligenceBehaviorEvolution,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import {
  CATEGORY_FALLBACK_COLORS,
  CHART_TOOLTIP_STYLE as TOOLTIP_STYLE,
} from "@/components/intelligence/chartTheme";
import {
  PanelError,
  PanelInsufficientData,
  PanelLoading,
} from "@/components/intelligence/PanelStates";

const CONCENTRATION_META: Record<
  BehaviorConcentrationLabel,
  { label: string; color: string; background: string }
> = {
  DIVERSIFIED: {
    label: "Répartition diversifiée",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
  },
  BALANCED: {
    label: "Répartition équilibrée",
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
  },
  CONCENTRATED: {
    label: "Répartition concentrée",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
  },
};

const TONE_META: Record<
  BehaviorObservationTone,
  { color: string; background: string; icon: typeof Lightbulb }
> = {
  INFO: {
    color: "hsl(var(--primary))",
    background: "hsl(var(--primary-dim))",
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

const REGULARITY_META: Record<
  BehaviorRegularity,
  { label: string; color: string; background: string }
> = {
  REGULAR: {
    label: "Régulière",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
  },
  OCCASIONAL: {
    label: "Occasionnelle",
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
  },
  RARE: {
    label: "Rare",
    color: "hsl(var(--muted-foreground))",
    background: "hsl(var(--secondary))",
  },
};

interface EvolutionMeta {
  label: string;
  color: string;
  background: string;
  icon: typeof Minus;
}

function getEvolutionMeta(evolution: IntelligenceBehaviorEvolution): EvolutionMeta {
  if (evolution.direction === "NEW") {
    return {
      label: "Nouvelle",
      color: "hsl(var(--info))",
      background: "hsl(var(--info-dim))",
      icon: Sparkles,
    };
  }
  if (evolution.direction === "STOPPED") {
    return {
      label: "Arrêtée",
      color: "hsl(var(--muted-foreground))",
      background: "hsl(var(--secondary))",
      icon: ArrowRight,
    };
  }
  const percent = evolution.changePercent;
  if (evolution.direction === "STABLE" || percent === null) {
    return {
      label: "Stable",
      color: "hsl(var(--muted-foreground))",
      background: "hsl(var(--secondary))",
      icon: Minus,
    };
  }
  const isUp = evolution.direction === "UP";
  return {
    label: `${isUp ? "+" : ""}${Math.round(percent)} %`,
    color: isUp ? "hsl(var(--destructive))" : "hsl(var(--success))",
    background: isUp ? "hsl(var(--destructive-dim))" : "hsl(var(--success-dim))",
    icon: isUp ? ArrowUpRight : ArrowDownRight,
  };
}

function KeyPoint({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
      <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
        {label}
      </p>
      <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
        {value}
      </p>
      {hint && (
        <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export default function BehaviorPanel() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();

  const behaviorQuery = useQuery({
    queryKey: ["pilgo-intelligence", "behavior", currentUserId, selectedActivityId ?? "all"],
    queryFn: () => getIntelligenceBehavior(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
  });

  if (behaviorQuery.isLoading) {
    return <PanelLoading message="Analyse de vos habitudes de dépense…" />;
  }

  if (behaviorQuery.isError) {
    return (
      <PanelError
        message="Impossible d’analyser vos habitudes pour le moment."
        onRetry={() => void behaviorQuery.refetch()}
      />
    );
  }

  const behavior = behaviorQuery.data;
  if (!behavior) {
    return (
      <PanelInsufficientData
        title="Habitudes indisponibles pour le moment"
        explanation="Aucune donnée disponible pour le moment."
        observedMonths={0}
        minimumMonths={2}
        progressDetail="0 / 2 mois minimum"
        footer="L’analyse s’appuie uniquement sur les dépenses réellement enregistrées."
      />
    );
  }

  if (!behavior.hasEnoughData) {
    return (
      <PanelInsufficientData
        title="Habitudes indisponibles pour le moment"
        explanation={behavior.explanation}
        observedMonths={behavior.observedMonths}
        minimumMonths={behavior.minimumMonths}
        progressDetail={`${behavior.observedMonths} / ${behavior.minimumMonths} mois minimum · ${behavior.transactionCount} / ${behavior.minimumTransactions} dépenses minimum`}
        footer={`Au moins ${behavior.minimumMonths} mois et ${behavior.minimumTransactions} dépenses sont nécessaires pour dégager des habitudes fiables. Continuez à enregistrer vos dépenses.`}
      />
    );
  }

  const firstMonth = behavior.monthlySeries[0]?.label ?? "";
  const lastMonth = behavior.monthlySeries[behavior.monthlySeries.length - 1]?.label ?? "";
  const averageTransactionsPerMonth =
    behavior.analysisMonths > 0 ? behavior.transactionCount / behavior.analysisMonths : 0;
  const concentrationMeta = behavior.concentrationLabel
    ? CONCENTRATION_META[behavior.concentrationLabel]
    : null;

  const leadingCategories = behavior.categories.slice(0, 6);
  const remainingTotal = behavior.categories
    .slice(6)
    .reduce((sum, category) => sum + category.total, 0);
  const pieData = [
    ...leadingCategories.map((category, index) => ({
      id: category.categoryId ?? `category-${index}`,
      name: category.categoryName,
      value: category.total,
      color: category.color || CATEGORY_FALLBACK_COLORS[index % CATEGORY_FALLBACK_COLORS.length],
    })),
    ...(remainingTotal > 0
      ? [{ id: "others", name: "Autres", value: remainingTotal, color: "hsl(224,22%,32%)" }]
      : []),
  ];

  const weekdayData = behavior.weekdays.map((weekday) => ({
    ...weekday,
    short: weekday.label.slice(0, 3),
    isPeak: weekday.index === behavior.weekdayPeak?.index,
  }));

  const weekend = behavior.weekendVsWeekday;
  const categoryRows = behavior.categories.slice(0, 8);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Profil de dépense
              </p>
              <p className="mt-1 font-display font-semibold text-lg" style={{ color: "hsl(var(--foreground))" }}>
                {firstMonth} → {lastMonth}
              </p>
              <p className="text-xs mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {behavior.transactionCount} dépenses sur {behavior.analysisMonths} mois complets analysés
              </p>
            </div>
            {concentrationMeta && (
              <span
                className="rounded-full px-2.5 py-1 text-xs font-medium"
                style={{ color: concentrationMeta.color, background: concentrationMeta.background }}
              >
                {concentrationMeta.label}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <KeyPoint label="Total analysé" value={formatCurrency(behavior.totalAmount)} />
            <KeyPoint
              label="Moyenne mensuelle"
              value={behavior.averageMonthlyAmount === null ? "—" : formatCurrency(behavior.averageMonthlyAmount)}
            />
            <KeyPoint
              label="Dépenses par mois"
              value={averageTransactionsPerMonth.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
              hint="transactions en moyenne"
            />
          </div>
        </div>

        <div className="stat-card space-y-3">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Repères clés
          </p>
          <ul className="text-sm space-y-2" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li className="flex items-start justify-between gap-3">
              <span>Catégorie dominante</span>
              <span className="text-right font-medium" style={{ color: "hsl(var(--foreground))" }}>
                {behavior.dominantCategory
                  ? `${behavior.dominantCategory.categoryName} · ${Math.round(behavior.dominantCategory.share * 100)} %`
                  : "—"}
              </span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span>Jour le plus dépensier</span>
              <span className="text-right font-medium" style={{ color: "hsl(var(--foreground))" }}>
                {behavior.weekdayPeak
                  ? `${behavior.weekdayPeak.label} · ${formatCurrency(behavior.weekdayPeak.averagePerDay)}/jour`
                  : "—"}
              </span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span>Période la plus dépensière</span>
              <span className="text-right font-medium" style={{ color: "hsl(var(--foreground))" }}>
                {behavior.periodPeak
                  ? `${behavior.periodPeak.label} · ${Math.round(behavior.periodPeak.share * 100)} %`
                  : "—"}
              </span>
            </li>
            <li className="flex items-start justify-between gap-3">
              <span>Week-end vs semaine</span>
              <span
                className="text-right font-medium"
                style={{
                  color:
                    weekend?.differencePercent === null || weekend?.differencePercent === undefined
                      ? "hsl(var(--foreground))"
                      : weekend.differencePercent > 0
                        ? "hsl(var(--destructive))"
                        : "hsl(var(--success))",
                }}
              >
                {weekend?.differencePercent === null || weekend?.differencePercent === undefined
                  ? "—"
                  : `${weekend.differencePercent > 0 ? "+" : ""}${Math.round(weekend.differencePercent)} % / jour`}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="stat-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Observations de Pilgo
            </p>
          </div>
          <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {behavior.observations.length} observation(s) confirmée(s) par vos données
          </span>
        </div>

        {behavior.observations.length === 0 ? (
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            Aucune habitude suffisamment marquée pour être confirmée sur cette période.
          </p>
        ) : (
          <ul className="space-y-2">
            {behavior.observations.map((observation) => {
              const tone = TONE_META[observation.tone];
              const ToneIcon = tone.icon;
              return (
                <li
                  key={observation.id}
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5"
                  style={{ background: "hsl(var(--secondary))" }}
                >
                  <span
                    className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg"
                    style={{ background: tone.background, color: tone.color }}
                  >
                    <ToneIcon size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
                      {observation.title}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {observation.message}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="stat-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Répartition par catégorie
            </p>
            <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              {behavior.categories.length} catégorie(s)
            </span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={82}
                dataKey="value"
                paddingAngle={3}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
          <ul className="mt-3 space-y-1.5">
            {pieData.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="flex min-w-0 items-center gap-2" style={{ color: "hsl(var(--foreground))" }}>
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: entry.color }} />
                  <span className="truncate">{entry.name}</span>
                </span>
                <span className="flex-shrink-0" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {formatCurrency(entry.value)} ·{" "}
                  {behavior.totalAmount > 0 ? Math.round((entry.value / behavior.totalAmount) * 100) : 0} %
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="stat-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Dépense moyenne par jour
            </p>
            <span className="badge-info">Par jour de la semaine</span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={weekdayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(224,22%,18%)" vertical={false} />
              <XAxis
                dataKey="short"
                tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "hsl(217,14%,55%)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
                tickFormatter={(value) => `${Math.round(value / 1000)}k`}
              />
              <Tooltip
                {...TOOLTIP_STYLE}
                cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Bar dataKey="averagePerDay" name="Moyenne / jour" radius={[6, 6, 0, 0]} maxBarSize={40}>
                {weekdayData.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={entry.isPeak ? "hsl(158,64%,52%)" : "hsl(217,45%,42%)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <KeyPoint
              label="Week-end"
              value={weekend ? `${formatCurrency(weekend.weekendAveragePerDay)}/jour` : "—"}
              hint={weekend ? `${Math.round(weekend.weekendShare * 100)} % des dépenses` : undefined}
            />
            <KeyPoint
              label="Jours ouvrables"
              value={weekend ? `${formatCurrency(weekend.weekdayAveragePerDay)}/jour` : "—"}
              hint={weekend ? `${weekend.weekdayTransactionCount} dépenses` : undefined}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="stat-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Périodes du mois
            </p>
            <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Début (1–10) · Milieu (11–20) · Fin (21+)
            </span>
          </div>
          {behavior.periods.map((period) => (
            <div key={period.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span style={{ color: "hsl(var(--foreground))" }}>{period.label}</span>
                <span className="font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                  {formatCurrency(period.total)}
                  <span className="ml-2 text-xs font-normal" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {Math.round(period.share * 100)} %
                  </span>
                </span>
              </div>
              <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(2, period.share * 100))}%`,
                    background:
                      period.key === behavior.periodPeak?.key
                        ? "hsl(38,92%,55%)"
                        : "hsl(217,91%,60%)",
                  }}
                />
              </div>
              <p className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                {formatCurrency(period.averagePerDay)} par jour · {period.transactionCount} dépense(s)
              </p>
            </div>
          ))}
        </div>

        <div className="stat-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Évolution mensuelle
            </p>
            <span className="badge-purple">{behavior.analysisMonths} mois</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={behavior.monthlySeries}>
              <defs>
                <linearGradient id="behaviorMonthly" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(158,64%,52%)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="hsl(158,64%,52%)" stopOpacity={0} />
                </linearGradient>
              </defs>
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
                width={52}
                tickFormatter={(value) => `${Math.round(value / 1000)}k`}
              />
              <Tooltip {...TOOLTIP_STYLE} formatter={(value: number) => formatCurrency(value)} />
              <Area
                type="monotone"
                dataKey="total"
                name="Dépenses"
                stroke="hsl(158,64%,52%)"
                fill="url(#behaviorMonthly)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            Les évolutions par catégorie comparent les {behavior.evolutionWindowMonths} derniers mois
            aux mois précédents.
          </p>
        </div>
      </div>

      <div className="stat-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Fréquence, régularité et évolution
          </p>
          <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {behavior.transactionCount} dépenses · {behavior.analysisMonths} mois
          </span>
        </div>

        <div className="space-y-2">
          {categoryRows.map((category, index) => {
            const evolution = getEvolutionMeta(category.evolution);
            const EvolutionIcon = evolution.icon;
            const regularity = REGULARITY_META[category.regularity];
            const color = category.color || CATEGORY_FALLBACK_COLORS[index % CATEGORY_FALLBACK_COLORS.length];
            return (
              <div
                key={category.categoryId ?? "uncategorized"}
                className="flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5"
                style={{ background: "hsl(var(--secondary))" }}
              >
                <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: color }} />
                <span className="min-w-32 flex-1 truncate text-sm" style={{ color: "hsl(var(--foreground))" }}>
                  {category.categoryName}
                </span>
                <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {category.transactionCount} dépense(s) ·{" "}
                  {category.monthlyFrequency.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}/mois
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{ color: regularity.color, background: regularity.background }}
                >
                  {regularity.label}
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{ color: evolution.color, background: evolution.background }}
                >
                  <EvolutionIcon size={12} />
                  {evolution.label}
                </span>
              </div>
            );
          })}
        </div>

        {behavior.categories.length > categoryRows.length && (
          <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {behavior.categories.length - categoryRows.length} catégorie(s) supplémentaire(s) non affichée(s).
          </p>
        )}
      </div>

      <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        {behavior.explanation}
      </p>
    </div>
  );
}
