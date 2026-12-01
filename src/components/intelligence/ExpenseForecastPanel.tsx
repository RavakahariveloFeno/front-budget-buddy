import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Gauge,
  Info,
  LoaderCircle,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceForecast,
  type ForecastReliabilityLevel,
  type ForecastTrend,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { Button } from "@/components/ui/button";
import { useActivityFilterStore } from "@/stores/activityFilterStore";

const TOOLTIP_STYLE = {
  contentStyle: {
    background: "hsl(225, 27%, 12%)",
    border: "1px solid hsl(224, 22%, 18%)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "hsl(213, 31%, 93%)",
  },
};

const CATEGORY_FALLBACK_COLORS = [
  "hsl(158,64%,52%)",
  "hsl(217,91%,60%)",
  "hsl(38,92%,55%)",
  "hsl(263,70%,62%)",
  "hsl(351,75%,58%)",
  "hsl(186,74%,56%)",
];

const TREND_META: Record<
  ForecastTrend,
  { label: string; color: string; background: string; icon: typeof TrendingUp }
> = {
  UP: {
    label: "Tendance à la hausse",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
    icon: TrendingUp,
  },
  DOWN: {
    label: "Tendance à la baisse",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
    icon: TrendingDown,
  },
  STABLE: {
    label: "Tendance stable",
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
    icon: Minus,
  },
};

const RELIABILITY_META: Record<
  ForecastReliabilityLevel,
  { label: string; color: string; background: string }
> = {
  HIGH: {
    label: "Fiabilité élevée",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
  },
  MEDIUM: {
    label: "Fiabilité moyenne",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
  },
  LOW: {
    label: "Fiabilité limitée",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
  },
};

function formatPercent(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}

function ForecastLoading() {
  return (
    <div className="stat-card flex items-center gap-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
      <LoaderCircle size={16} className="animate-spin" />
      Calcul des prévisions à partir de votre historique…
    </div>
  );
}

interface InsufficientDataProps {
  observedMonths: number;
  minimumMonths: number;
  explanation: string;
}

function InsufficientDataCard({ forecast }: { forecast: InsufficientDataProps }) {
  const progress = forecast.minimumMonths > 0
    ? Math.min(100, Math.round((forecast.observedMonths / forecast.minimumMonths) * 100))
    : 0;

  return (
    <div
      className="rounded-2xl border p-6"
      style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "hsl(var(--info-dim))", color: "hsl(var(--info))" }}
        >
          <Info size={19} />
        </div>
        <div className="flex-1">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Prévision indisponible pour le moment
          </p>
          <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            {forecast.explanation}
          </p>

          <div className="mt-4 rounded-xl p-4" style={{ background: "hsl(var(--secondary))" }}>
            <div className="flex items-center justify-between text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              <span>Historique disponible</span>
              <span style={{ color: "hsl(var(--foreground))" }}>
                {forecast.observedMonths} / {forecast.minimumMonths} mois minimum
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
              <div
                className="h-1.5 rounded-full transition-all"
                style={{ width: `${progress}%`, background: "hsl(var(--info))" }}
              />
            </div>
          </div>

          <p className="text-xs mt-3" style={{ color: "hsl(var(--muted-foreground))" }}>
            Les prévisions ne sont affichées que lorsque l’historique est suffisant, afin d’éviter des estimations trompeuses.
            Continuez à enregistrer vos dépenses pour débloquer cette fonctionnalité.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ExpenseForecastPanel() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();

  const forecastQuery = useQuery({
    queryKey: ["pilgo-intelligence", "forecast", currentUserId, selectedActivityId ?? "all"],
    queryFn: () => getIntelligenceForecast(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
  });

  if (forecastQuery.isLoading) {
    return <ForecastLoading />;
  }

  if (forecastQuery.isError) {
    return (
      <div className="rounded-xl border p-5" style={{ borderColor: "hsl(var(--destructive) / 0.35)", color: "hsl(var(--destructive))" }}>
        <p>Impossible de calculer les prévisions pour le moment.</p>
        <Button variant="outline" className="mt-3" onClick={() => void forecastQuery.refetch()}>
          Réessayer
        </Button>
      </div>
    );
  }

  const forecast = forecastQuery.data;
  if (!forecast) {
    return (
      <InsufficientDataCard
        forecast={{ observedMonths: 0, minimumMonths: 3, explanation: "Aucune donnée disponible pour le moment." }}
      />
    );
  }

  if (!forecast.hasEnoughData || forecast.forecast === null) {
    return <InsufficientDataCard forecast={forecast} />;
  }

  const trend = TREND_META[forecast.trend];
  const TrendIcon = trend.icon;
  const reliability = forecast.reliability;
  const reliabilityMeta = reliability ? RELIABILITY_META[reliability.level] : null;

  const chartData = forecast.series.map((point) => ({
    label: point.partial ? `${point.label} (en cours)` : point.label,
    actual: point.actual,
    forecast: point.forecast,
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Prévision {forecast.targetMonth ? `· ${forecast.targetMonth.label}` : ""}
              </p>
              <p className="mt-2 text-3xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {formatCurrency(forecast.forecast)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                style={{ color: trend.color, background: trend.background }}
              >
                <TrendIcon size={14} />
                {trend.label}
              </span>
              {reliabilityMeta && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{ color: reliabilityMeta.color, background: reliabilityMeta.background }}
                >
                  <Gauge size={14} />
                  {reliabilityMeta.label}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Mois dernier
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
                {forecast.previousMonth ? formatCurrency(forecast.previousMonth.total) : "—"}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {forecast.previousMonth?.label ?? ""}
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Évolution prévue
              </p>
              <p
                className="text-sm font-semibold mt-1"
                style={{
                  color:
                    forecast.changePercent === null
                      ? "hsl(var(--foreground))"
                      : forecast.changePercent > 0
                        ? "hsl(var(--destructive))"
                        : forecast.changePercent < 0
                          ? "hsl(var(--success))"
                          : "hsl(var(--foreground))",
                }}
              >
                {formatPercent(forecast.changePercent)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {forecast.changeAmount === null
                  ? "Comparaison indisponible"
                  : `${forecast.changeAmount > 0 ? "+" : ""}${formatCurrency(forecast.changeAmount)}`}
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Moyenne mensuelle
              </p>
              <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
                {forecast.averageMonthly === null ? "—" : formatCurrency(forecast.averageMonthly)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                Sur {forecast.historyMonths} mois analysés
              </p>
            </div>
          </div>

          <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {forecast.currentMonth
              ? `Mois en cours (${forecast.currentMonth.label}) : ${formatCurrency(forecast.currentMonth.total)} déjà enregistrés, non utilisé pour le calcul.`
              : ""}
          </p>
        </div>

        <div className="stat-card flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Gauge size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Fiabilité
            </p>
          </div>
          {reliability && reliabilityMeta ? (
            <>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {reliability.score}
                </span>
                <span className="text-xs mb-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  / 100
                </span>
                <span
                  className="ml-auto rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{ color: reliabilityMeta.color, background: reliabilityMeta.background }}
                >
                  {reliabilityMeta.label}
                </span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{ width: `${reliability.score}%`, background: reliabilityMeta.color }}
                />
              </div>
              <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                <li>
                  <span style={{ color: "hsl(var(--foreground))" }}>{reliability.monthsWithData}</span> mois avec dépenses sur{" "}
                  {forecast.historyMonths} analysés
                </li>
                <li>
                  Variation moyenne :{" "}
                  <span style={{ color: "hsl(var(--foreground))" }}>
                    {(reliability.volatility * 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} %
                  </span>{" "}
                  (plus c’est faible, plus c’est prévisible)
                </li>
                <li>Fenêtre de calcul : {forecast.weightedWindowMonths} mois pondérés</li>
              </ul>
            </>
          ) : (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Indicateur indisponible.
            </p>
          )}
        </div>
      </div>

      {forecast.alerts.length > 0 && (
        <div
          className="rounded-2xl border p-5 space-y-3"
          style={{ borderColor: "hsl(var(--warning) / 0.35)", background: "hsl(var(--card))" }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} style={{ color: "hsl(var(--warning))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Points d’attention prévisionnels
            </p>
          </div>
          <ul className="space-y-2">
            {forecast.alerts.map((alert) => (
              <li
                key={alert.id}
                className="rounded-xl px-3 py-2 text-sm"
                style={{
                  background: alert.level === "HIGH" ? "hsl(var(--destructive-dim))" : "hsl(var(--warning-dim))",
                  color: alert.level === "HIGH" ? "hsl(var(--destructive))" : "hsl(var(--warning))",
                }}
              >
                {alert.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="stat-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Dépenses réelles et prévision
          </p>
          <span className="badge-info">Moyenne mobile pondérée</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={chartData}>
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
            <Tooltip
              {...TOOLTIP_STYLE}
              cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Bar dataKey="actual" name="Réel" radius={[6, 6, 0, 0]} fill="hsl(158,64%,52%)" maxBarSize={44} />
            <Bar dataKey="forecast" name="Prévision" radius={[6, 6, 0, 0]} fill="hsl(38,92%,55%)" maxBarSize={44} />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          La barre orange correspond au mois à venir. Le mois en cours est affiché pour information et n’entre pas dans le calcul.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Prévisions par catégorie
            </p>
            <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Total : {formatCurrency(forecast.forecast)}
            </span>
          </div>

          {forecast.categories.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucune catégorie avec un historique suffisant.
            </p>
          ) : (
            <div className="space-y-4">
              {forecast.categories.map((category, index) => {
                const barColor = category.color || CATEGORY_FALLBACK_COLORS[index % CATEGORY_FALLBACK_COLORS.length];
                return (
                  <div key={category.categoryId ?? "uncategorized"}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2" style={{ color: "hsl(var(--foreground))" }}>
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: barColor }} />
                        {category.categoryName}
                        {category.lowConfidence && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ background: "hsl(var(--warning-dim))", color: "hsl(var(--warning))" }}
                          >
                            historique limité
                          </span>
                        )}
                      </span>
                      <span className="font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                        {formatCurrency(category.forecast)}
                        <span className="ml-2 text-xs font-normal" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {(category.share * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %
                        </span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
                      <div
                        className="h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.max(2, category.share * 100))}%`, background: barColor }}
                      />
                    </div>
                    <p className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      Mois dernier : {formatCurrency(category.previousMonth)} · Évolution prévue{" "}
                      {formatPercent(category.changePercent)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="stat-card space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Méthode de calcul
            </p>
          </div>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {forecast.explanation}
          </p>
          <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li>• Moyenne mobile pondérée : {forecast.weightedWindowMonths} derniers mois, poids croissants.</li>
            <li>
              • Régression linéaire :{" "}
              {forecast.regressionRSquared === null
                ? "non retenue (tendance trop irrégulière)"
                : `R² = ${forecast.regressionRSquared.toLocaleString("fr-FR")}`}
            </li>
            <li>• Tendance : {trend.label.toLowerCase()} ({formatPercent(forecast.trendChangePercent)} par mois).</li>
            <li>• Calcul effectué côté serveur à partir de vos dépenses enregistrées uniquement.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
