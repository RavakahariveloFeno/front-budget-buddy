import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Coins, Flame, LineChart as LineIcon, TrendingDown, Trophy } from "lucide-react";
import type { ComparativeActivity, IntelligenceComparative } from "@/api/intelligenceApi";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import {
  AXIS_TICK,
  EmptyHint,
  GRID_STROKE,
  MutedText,
  Pill,
  SectionCard,
  SortableTable,
  TREND_META,
  formatAxis,
  formatMoney,
  formatPct,
  formatPts,
  signColor,
  type SortableColumn,
} from "./shared";

interface Props {
  data: IntelligenceComparative;
  colorById: Map<string, string>;
}

function HighlightCard({
  icon: Icon,
  label,
  name,
  value,
  tone,
}: {
  icon: typeof Trophy;
  label: string;
  name: string | null;
  value: string | null;
  tone: string;
}) {
  return (
    <div className="stat-card flex items-start gap-3">
      <div
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ background: `hsl(var(--${tone}-dim))`, color: `hsl(var(--${tone}))` }}
      >
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
          {label}
        </p>
        <p className="truncate text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
          {name ?? "—"}
        </p>
        <p className="text-xs" style={{ color: `hsl(var(--${tone}))` }}>
          {value ?? "Données insuffisantes"}
        </p>
      </div>
    </div>
  );
}

export default function ProfitabilitySection({ data, colorById }: Props) {
  const highlights = data.highlights!;
  const withData = data.activities.filter((activity) => activity.hasData);
  const months = data.portfolio?.monthly ?? [];

  // Activités affichées dans l'évolution de la marge : celles qui ont des revenus.
  const marginActivities = data.activities.filter((activity) =>
    activity.monthly.some((month) => month.margin !== null),
  );
  const marginSeries = months.map((month, index) => {
    const point: Record<string, string | number | null> = { label: month.label };
    for (const activity of marginActivities) {
      point[activity.id] = activity.monthly[index]?.margin ?? null;
    }
    return point;
  });

  const columns: SortableColumn<ComparativeActivity>[] = [
    {
      key: "name",
      label: "Activité",
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorById.get(row.id) }} />
          {row.name}
        </div>
      ),
    },
    {
      key: "net",
      label: "Résultat net",
      align: "right",
      sortValue: (row) => row.netResult,
      render: (row) => <span style={{ color: signColor(row.netResult) }}>{formatMoney(row.netResult)}</span>,
    },
    {
      key: "margin",
      label: "Marge nette",
      align: "right",
      sortValue: (row) => row.netMargin,
      render: (row) => (
        <span title={row.marginLabel}>
          {formatPct(row.netMargin)}
          {row.type === "SALARY" && row.netMargin !== null ? " *" : ""}
        </span>
      ),
    },
    {
      key: "rate",
      label: "Taux de rentabilité",
      align: "right",
      sortValue: (row) => row.profitabilityRate,
      render: (row) => formatPct(row.profitabilityRate),
    },
    {
      key: "ratio",
      label: "Dépenses / revenus",
      align: "right",
      sortValue: (row) => row.expenseRatio,
      render: (row) => formatPct(row.expenseRatio),
    },
    {
      key: "roi",
      label: "Rendement des fonds investis",
      align: "right",
      sortValue: (row) => row.investmentReturn,
      render: (row) => formatPct(row.investmentReturn),
    },
    {
      key: "delta",
      label: "Évolution de la marge",
      align: "right",
      sortValue: (row) => row.changes.marginDeltaPts,
      render: (row) =>
        row.profitabilityTrend ? (
          <div className="flex items-center justify-end gap-2">
            <span style={{ color: signColor(row.changes.marginDeltaPts) }}>{formatPts(row.changes.marginDeltaPts)}</span>
            <Pill tone={TREND_META[row.profitabilityTrend].tone}>{TREND_META[row.profitabilityTrend].label}</Pill>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <HighlightCard
          icon={Trophy}
          label="Plus grand résultat net"
          name={highlights.largestNetResult?.name ?? null}
          value={highlights.largestNetResult?.display ?? null}
          tone="success"
        />
        <HighlightCard
          icon={Award}
          label="Meilleure marge"
          name={highlights.bestMargin?.name ?? null}
          value={highlights.bestMargin?.display ?? null}
          tone="primary"
        />
        <HighlightCard
          icon={Flame}
          label="Consomme le plus de ressources"
          name={highlights.biggestResourceConsumer?.name ?? null}
          value={highlights.biggestResourceConsumer?.display ?? null}
          tone="warning"
        />
        <HighlightCard
          icon={Coins}
          label="Contribution cumulée la plus forte"
          name={highlights.topWealthContributor?.name ?? null}
          value={highlights.topWealthContributor?.display ?? null}
          tone="info"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Activités déficitaires" icon={TrendingDown}>
          {highlights.deficitActivities.length === 0 ? (
            <EmptyHint>Aucune activité déficitaire sur la période.</EmptyHint>
          ) : (
            <ul className="space-y-2">
              {highlights.deficitActivities.map((item) => (
                <li key={item.activityId} className="flex items-center justify-between text-sm">
                  <span style={{ color: "hsl(var(--foreground))" }}>{item.name}</span>
                  <span style={{ color: "hsl(var(--destructive))" }}>{item.display}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Rentabilité en dégradation" icon={TrendingDown}>
          {highlights.degradingActivities.length === 0 ? (
            <EmptyHint>Aucune baisse de marge significative (plus de 5 points) par rapport à la période précédente.</EmptyHint>
          ) : (
            <ul className="space-y-2">
              {highlights.degradingActivities.map((item) => (
                <li key={item.activityId} className="flex items-center justify-between text-sm">
                  <span style={{ color: "hsl(var(--foreground))" }}>{item.name}</span>
                  <span style={{ color: "hsl(var(--destructive))" }}>{item.display}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Résultat net par activité" icon={Trophy}>
        {withData.length === 0 ? (
          <EmptyHint>Aucune activité n’a de flux sur la période.</EmptyHint>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={withData.map((activity) => ({ id: activity.id, name: activity.name, net: activity.netResult }))}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={formatAxis} />
              <ReferenceLine y={0} stroke="hsl(217,14%,40%)" />
              <Tooltip
                {...CHART_TOOLTIP_STYLE}
                cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
                formatter={(value: number) => [formatMoney(value), "Résultat net"]}
              />
              <Bar dataKey="net" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {withData.map((activity) => (
                  <Cell key={activity.id} fill={activity.netResult >= 0 ? "hsl(158,64%,52%)" : "hsl(351,75%,58%)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </SectionCard>

      <SectionCard title="Indicateurs de rentabilité" icon={Award}>
        <SortableTable
          rows={data.activities.filter((activity) => activity.hasData)}
          columns={columns}
          initialSort={{ key: "margin", direction: "desc" }}
          emptyMessage="Aucune activité n’a de flux sur la période."
        />
        <MutedText>
          Marge nette = résultat net / revenus. Taux de rentabilité = résultat net / ressources consommées (dépenses et
          frais) : ce sont deux indicateurs distincts du montant du résultat. Rendement des fonds investis = résultat
          cumulé / fonds reçus d’autres activités (indicatif). * Pour un salaire, la marge correspond au taux d’épargne ;
          le taux de rentabilité n’est pas calculé.
        </MutedText>
      </SectionCard>

      <SectionCard title="Évolution de la marge nette (12 mois)" icon={LineIcon}>
        {marginActivities.length === 0 ? (
          <EmptyHint>Aucune activité n’a de revenus sur les 12 derniers mois.</EmptyHint>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={marginSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={48} tickFormatter={(value) => `${value}%`} />
              <ReferenceLine y={0} stroke="hsl(217,14%,40%)" />
              <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(value: number) => formatPct(value)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {marginActivities.map((activity) => (
                <Line
                  key={activity.id}
                  type="monotone"
                  dataKey={activity.id}
                  name={activity.name}
                  stroke={colorById.get(activity.id)}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
        <MutedText>Les mois sans revenus n’ont pas de marge calculable et ne sont pas tracés.</MutedText>
      </SectionCard>
    </div>
  );
}
