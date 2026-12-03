import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Gauge,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceForecast,
  type ForecastMethod,
  type ForecastReliabilityLevel,
  type ForecastTrend,
} from "@/api/intelligenceApi";

const METHOD_LABEL: Record<ForecastMethod, string> = {
  AVERAGE: "Moyenne historique",
  WEIGHTED_MOVING_AVERAGE: "Moyenne mobile pondÃ©rÃ©e",
  WMA_WITH_REGRESSION: "Moyenne pondÃ©rÃ©e + rÃ©gression",
  TENSORFLOW_JS: "Modèle TensorFlow.js évalué",
};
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

const TREND_META: Record<
  ForecastTrend,
  { label: string; color: string; background: string; icon: typeof TrendingUp }
> = {
  UP: {
    label: "Tendance Ã  la hausse",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
    icon: TrendingUp,
  },
  DOWN: {
    label: "Tendance Ã  la baisse",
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
    label: "FiabilitÃ© Ã©levÃ©e",
    color: "hsl(var(--success))",
    background: "hsl(var(--success-dim))",
  },
  MEDIUM: {
    label: "FiabilitÃ© moyenne",
    color: "hsl(var(--warning))",
    background: "hsl(var(--warning-dim))",
  },
  LOW: {
    label: "FiabilitÃ© limitÃ©e",
    color: "hsl(var(--destructive))",
    background: "hsl(var(--destructive-dim))",
  },
};

function formatPercent(value: number | null): string {
  if (value === null) return "â€”";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
}

function ForecastLoading() {
  return <PanelLoading message="Calcul des prÃ©visions Ã  partir de votre historiqueâ€¦" />;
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
      <PanelError
        message="Impossible de calculer les prÃ©visions pour le moment."
        onRetry={() => void forecastQuery.refetch()}
      />
    );
  }

  const forecast = forecastQuery.data;
  if (!forecast) {
    return (
      <PanelInsufficientData
        title="PrÃ©vision indisponible pour le moment"
        explanation="Aucune donnÃ©e disponible pour le moment."
        observedMonths={0}
        minimumMonths={3}
        progressDetail="0 / 3 mois minimum"
        footer="Les prÃ©visions ne sont affichÃ©es que lorsque lâ€™historique est suffisant, afin dâ€™Ã©viter des estimations trompeuses."
      />
    );
  }

  if (!forecast.hasEnoughData || forecast.forecast === null) {
    return (
      <PanelInsufficientData
        title="PrÃ©vision indisponible pour le moment"
        explanation={forecast.explanation}
        observedMonths={forecast.observedMonths}
        minimumMonths={forecast.minimumMonths}
        progressDetail={`${forecast.observedMonths} / ${forecast.minimumMonths} mois minimum`}
        footer="Les prÃ©visions ne sont affichÃ©es que lorsque lâ€™historique est suffisant, afin dâ€™Ã©viter des estimations trompeuses. Continuez Ã  enregistrer vos dÃ©penses pour dÃ©bloquer cette fonctionnalitÃ©."
      />
    );
  }

  const trend = TREND_META[forecast.trend];
  const TrendIcon = trend.icon;
  const reliability = forecast.reliability;
  const reliabilityMeta = reliability ? RELIABILITY_META[reliability.level] : null;

  const chartData = forecast.series.map((point) => ({
    label: point.partial ? `${point.label} (en cours)` : point.label,
    actual: point.actual,
    forecast: point.forecast,
    partial: point.partial,
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                PrÃ©vision {forecast.targetMonth ? `Â· ${forecast.targetMonth.label}` : ""}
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
                {forecast.previousMonth ? formatCurrency(forecast.previousMonth.total) : "â€”"}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                {forecast.previousMonth?.label ?? ""}
              </p>
            </div>
            <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                Ã‰volution prÃ©vue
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
                {forecast.averageMonthly === null ? "â€”" : formatCurrency(forecast.averageMonthly)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                Sur {forecast.historyMonths} mois analysÃ©s
              </p>
            </div>
          </div>

          <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {forecast.currentMonth
              ? `Mois en cours (${forecast.currentMonth.label}) : ${formatCurrency(forecast.currentMonth.total)} dÃ©jÃ  enregistrÃ©s, non utilisÃ© pour le calcul.`
              : ""}
          </p>
        </div>

        <div className="stat-card flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Gauge size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              FiabilitÃ©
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
                  <span style={{ color: "hsl(var(--foreground))" }}>{reliability.monthsWithData}</span> mois avec dÃ©penses sur{" "}
                  {forecast.historyMonths} analysÃ©s
                </li>
                <li>
                  Variation moyenne :{" "}
                  <span style={{ color: "hsl(var(--foreground))" }}>
                    {(reliability.volatility * 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} %
                  </span>{" "}
                  (plus câ€™est faible, plus câ€™est prÃ©visible)
                </li>
                <li>FenÃªtre de calcul : {forecast.weightedWindowMonths} mois pondÃ©rÃ©s</li>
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
              Points dâ€™attention prÃ©visionnels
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
            DÃ©penses rÃ©elles et prÃ©vision
          </p>
          <span className="badge-info">{METHOD_LABEL[forecast.method] ?? "Moyenne mobile pondÃ©rÃ©e"}</span>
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
            <Bar dataKey="actual" name="RÃ©el" radius={[6, 6, 0, 0]} fill="hsl(158,64%,52%)" maxBarSize={44}>
              {chartData.map((point) => (
                <Cell
                  key={point.label}
                  fill={point.partial ? "hsl(158,64%,52%,0.35)" : "hsl(158,64%,52%)"}
                  stroke={point.partial ? "hsl(158,64%,52%)" : undefined}
                  strokeDasharray={point.partial ? "4 3" : undefined}
                />
              ))}
            </Bar>
            <Bar dataKey="forecast" name="PrÃ©vision" radius={[6, 6, 0, 0]} fill="hsl(38,92%,55%)" maxBarSize={44} />
          </ComposedChart>
        </ResponsiveContainer>
        <p className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          La barre orange correspond au mois Ã  venir. Le mois en cours (barre claire en pointillÃ©s) est incomplet : il est
          affichÃ© pour information et nâ€™entre pas dans le calcul.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="stat-card lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              PrÃ©visions par catÃ©gorie
            </p>
            <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Total : {formatCurrency(forecast.forecast)}
            </span>
          </div>

          {forecast.categories.length === 0 ? (
            <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
              Aucune catÃ©gorie avec un historique suffisant.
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
                            historique limitÃ©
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
                      Mois dernier : {formatCurrency(category.previousMonth)} Â· Ã‰volution prÃ©vue{" "}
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
              MÃ©thode de calcul
            </p>
          </div>
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {forecast.explanation}
          </p>
          <ul className="text-xs space-y-1.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            <li>â€¢ MÃ©thode retenue : {METHOD_LABEL[forecast.method] ?? forecast.method}.</li>
            <li>â€¢ Moyenne mobile pondÃ©rÃ©e : {forecast.weightedWindowMonths} derniers mois, poids croissants.</li>
            <li>
              â€¢ RÃ©gression linÃ©aire :{" "}
              {forecast.regressionRSquared === null
                ? "non retenue (tendance trop irrÃ©guliÃ¨re)"
                : `RÂ² = ${forecast.regressionRSquared.toLocaleString("fr-FR")}`}
            </li>
            <li>â€¢ Tendance historique : {trend.label.toLowerCase()} ({formatPercent(forecast.trendChangePercent)} par mois).</li>
            <li>â€¢ Calcul effectuÃ© cÃ´tÃ© serveur Ã  partir de vos dÃ©penses enregistrÃ©es uniquement.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

