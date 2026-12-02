import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, ChevronDown, ChevronUp, Gauge, Medal, TrendingUp } from "lucide-react";
import type { ComparativeActivity, IntelligenceComparative } from "@/api/intelligenceApi";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AXIS_TICK,
  EmptyHint,
  GRID_STROKE,
  GROWTH_META,
  GrowthBadge,
  MutedText,
  ScoreBar,
  ScoreCircle,
  SectionCard,
  formatAxis,
  formatMoney,
  formatPct,
  signColor,
} from "./shared";

interface Props {
  data: IntelligenceComparative;
  colorById: Map<string, string>;
}

type Metric = "income" | "expenses" | "net";
const METRIC_LABELS: Record<Metric, string> = {
  income: "Revenus",
  expenses: "Dépenses",
  net: "Résultat net",
};

function ScoreDetail({ activity }: { activity: ComparativeActivity }) {
  const [open, setOpen] = useState(false);
  const { score } = activity;
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: "hsl(var(--border))" }}>
      <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setOpen((value) => !value)}>
        <ScoreCircle score={score.total} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {score.rank !== null && (
              <span className="text-xs font-semibold" style={{ color: "hsl(var(--primary))" }}>
                #{score.rank}
              </span>
            )}
            <p className="truncate font-medium" style={{ color: "hsl(var(--foreground))" }}>
              {activity.name}
            </p>
            <span className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
              {activity.typeLabel}
            </span>
          </div>
          <MutedText className="mt-0.5">{score.explanation}</MutedText>
        </div>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {score.criteria.map((criterion) => (
              <div key={criterion.key} className="rounded-lg p-3" style={{ background: "hsl(var(--secondary))" }}>
                <ScoreBar
                  score={criterion.score}
                  label={`${criterion.label} · ${criterion.score === null ? "non évalué" : `poids ${criterion.effectiveWeight} %`}`}
                />
                <MutedText className="mt-1.5">{criterion.explanation}</MutedText>
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="text-xs font-medium" style={{ color: "hsl(var(--success))" }}>
                Points forts
              </p>
              {score.strengths.length === 0 ? (
                <MutedText className="mt-1">Aucun critère au-dessus de 70/100.</MutedText>
              ) : (
                <ul className="mt-1 space-y-1 text-xs" style={{ color: "hsl(var(--foreground))" }}>
                  {score.strengths.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: "hsl(var(--destructive))" }}>
                Points faibles
              </p>
              {score.weaknesses.length === 0 ? (
                <MutedText className="mt-1">Aucun critère sous 40/100.</MutedText>
              ) : (
                <ul className="mt-1 space-y-1 text-xs" style={{ color: "hsl(var(--foreground))" }}>
                  {score.weaknesses.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PerformanceSection({ data, colorById }: Props) {
  const [metric, setMetric] = useState<Metric>("income");
  const period = data.period!;
  const months = data.portfolio?.monthly ?? [];
  const tracked = data.activities.filter((activity) => activity.monthsWithData > 0);

  const evolution = months.map((month, index) => {
    const point: Record<string, string | number> = { label: month.label };
    for (const activity of tracked) point[activity.id] = activity.monthly[index]?.[metric] ?? 0;
    return point;
  });

  const comparison = data.activities
    .filter((activity) => activity.hasData || activity.previous.hasData)
    .map((activity) => ({
      name: activity.name,
      "Période précédente": activity.previous.income,
      "Période analysée": activity.income,
    }));

  const statusCounts = (["GROWTH", "STAGNATION", "DECLINE"] as const).map((status) => ({
    status,
    count: data.activities.filter((activity) => activity.growthStatus === status).length,
  }));

  const ranked = [...data.activities].sort(
    (a, b) => (a.score.rank ?? Number.MAX_SAFE_INTEGER) - (b.score.rank ?? Number.MAX_SAFE_INTEGER),
  );

  return (
    <div className="space-y-5">
      <SectionCard title="Croissance par activité" icon={TrendingUp} aside={<span className="badge-info">vs {period.previousLabel}</span>}>
        <div className="grid gap-3 sm:grid-cols-3">
          {statusCounts.map(({ status, count }) => (
            <div key={status} className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <GrowthBadge status={status} />
              <p className="mt-2 text-xl font-display font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {count}
              </p>
              <MutedText>
                {data.activities
                  .filter((activity) => activity.growthStatus === status)
                  .map((activity) => activity.name)
                  .join(", ") || "Aucune"}
              </MutedText>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "hsl(var(--border))" }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}>
                <th className="px-3 py-2 text-left text-[11px] uppercase">Activité</th>
                <th className="px-3 py-2 text-right text-[11px] uppercase">Revenus</th>
                <th className="px-3 py-2 text-right text-[11px] uppercase">Dépenses</th>
                <th className="px-3 py-2 text-right text-[11px] uppercase">Variation du résultat</th>
                <th className="px-3 py-2 text-right text-[11px] uppercase">Régularité</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase">Statut</th>
              </tr>
            </thead>
            <tbody>
              {data.activities.map((activity) => (
                <tr key={activity.id} className="border-t" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}>
                  <td className="px-3 py-2">{activity.name}</td>
                  <td className="px-3 py-2 text-right" style={{ color: signColor(activity.changes.incomePct) }}>
                    {formatPct(activity.changes.incomePct, true)}
                  </td>
                  <td
                    className="px-3 py-2 text-right"
                    style={{ color: signColor(activity.changes.expensesPct === null ? null : -activity.changes.expensesPct) }}
                  >
                    {formatPct(activity.changes.expensesPct, true)}
                  </td>
                  <td className="px-3 py-2 text-right" style={{ color: signColor(activity.changes.netDelta) }}>
                    {activity.changes.netDelta === null ? "—" : formatMoney(activity.changes.netDelta)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {activity.stability.score === null ? (
                      <span style={{ color: "hsl(var(--muted-foreground))" }}>n/c</span>
                    ) : (
                      `${activity.stability.score}/100`
                    )}
                  </td>
                  <td className="px-3 py-2" title={GROWTH_META[activity.growthStatus].label}>
                    <GrowthBadge status={activity.growthStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <MutedText>
          Croissance = évolution des revenus d’au moins ±5 % par rapport à la période précédente. La régularité mesure la
          variation mensuelle des revenus et la part des mois à l’équilibre (3 mois complets minimum).
        </MutedText>
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard
          title={`Évolution mensuelle · ${METRIC_LABELS[metric]}`}
          icon={Activity}
          aside={
            <ToggleGroup type="single" size="sm" value={metric} onValueChange={(value) => value && setMetric(value as Metric)}>
              {(Object.keys(METRIC_LABELS) as Metric[]).map((key) => (
                <ToggleGroupItem key={key} value={key} className="text-xs">
                  {METRIC_LABELS[key]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          }
        >
          {tracked.length === 0 ? (
            <EmptyHint>Aucun flux sur les 12 derniers mois.</EmptyHint>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={evolution}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={formatAxis} />
                <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(value: number) => formatMoney(value)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {tracked.map((activity) => (
                  <Line
                    key={activity.id}
                    type="monotone"
                    dataKey={activity.id}
                    name={activity.name}
                    stroke={colorById.get(activity.id)}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        <SectionCard title="Revenus : période analysée vs précédente" icon={TrendingUp}>
          {comparison.length === 0 ? (
            <EmptyHint>Aucune donnée sur les deux périodes.</EmptyHint>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparison}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={formatAxis} />
                <Tooltip
                  {...CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
                  formatter={(value: number) => formatMoney(value)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Période précédente" fill="hsl(217,14%,45%)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Période analysée" fill="hsl(158,64%,52%)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Classements" icon={Medal}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {data.rankings.map((ranking) => (
            <div key={ranking.key} className="flex flex-col rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                {ranking.title}
              </p>
              <p className="mt-1 text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                {ranking.winner?.name ?? "—"}
              </p>
              <p className="text-xs" style={{ color: "hsl(var(--primary))" }}>
                {ranking.winner?.display ?? "Données insuffisantes"}
              </p>
              <MutedText className="mt-2 flex-1">{ranking.explanation}</MutedText>
              {ranking.items.length > 1 && (
                <ol className="mt-2 space-y-0.5 border-t pt-2 text-[11px]" style={{ borderColor: "hsl(var(--border))" }}>
                  {ranking.items.slice(1, 4).map((item, index) => (
                    <li key={item.activityId} className="flex justify-between gap-2" style={{ color: "hsl(var(--muted-foreground))" }}>
                      <span className="truncate">
                        {index + 2}. {item.name}
                      </span>
                      <span>{item.display}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Score de performance financière (SPF)" icon={Gauge}>
        <MutedText>
          Score sur 100 : rentabilité 30 %, croissance 20 %, stabilité 15 %, capacité d’épargne 15 %, maîtrise des
          dépenses 10 %, efficacité des ressources 10 %. Pour un salaire : 25 / 10 / 25 / 20 / 15 / 5, la rentabilité
          étant mesurée par le taux d’épargne. Un critère sans données est exclu et son poids redistribué, sans
          pénalité. Cliquez sur une activité pour le détail.
        </MutedText>
        <div className="space-y-3">
          {ranked.map((activity) => (
            <ScoreDetail key={activity.id} activity={activity} />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
