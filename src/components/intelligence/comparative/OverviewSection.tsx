import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, HelpCircle, Layers, PieChart as PieIcon, Wallet } from "lucide-react";
import type { ComparativeActivity, IntelligenceComparative } from "@/api/intelligenceApi";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  AXIS_TICK,
  EmptyHint,
  GRID_STROKE,
  GrowthBadge,
  KpiTile,
  MutedText,
  RiskBadge,
  SectionCard,
  SortableTable,
  formatAxis,
  formatMoney,
  formatPct,
  signColor,
  type SortableColumn,
} from "./shared";

interface Props {
  data: IntelligenceComparative;
  colorById: Map<string, string>;
}

function SharePie({
  title,
  activities,
  value,
  colorById,
}: {
  title: string;
  activities: ComparativeActivity[];
  value: (activity: ComparativeActivity) => number;
  colorById: Map<string, string>;
}) {
  const slices = activities
    .map((activity) => ({ id: activity.id, name: activity.name, value: value(activity) }))
    .filter((slice) => slice.value > 0);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div>
      <p className="mb-2 text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
        {title}
      </p>
      {slices.length === 0 ? (
        <EmptyHint>Aucun montant sur la période.</EmptyHint>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
              {slices.map((slice) => (
                <Cell key={slice.id} fill={colorById.get(slice.id)} stroke="transparent" />
              ))}
            </Pie>
            <Tooltip
              {...CHART_TOOLTIP_STYLE}
              formatter={(amount: number, name: string) => [
                `${formatMoney(amount)} (${formatPct((amount / total) * 100)})`,
                name,
              ]}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function OverviewSection({ data, colorById }: Props) {
  const portfolio = data.portfolio!;
  const period = data.period!;
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [onlyWithData, setOnlyWithData] = useState(true);

  const rankingWinner = (key: string) => data.rankings.find((ranking) => ranking.key === key);
  const developRecommendation = data.recommendations.find((item) => item.id.startsWith("develop:"));
  const topAlert = data.recommendations.find((item) => item.kind === "ALERT");

  const answers = [
    { question: "Quelle est mon activité la plus rentable ?", ranking: rankingWinner("most-profitable") },
    { question: "Quelle activité génère le plus de bénéfices ?", ranking: rankingWinner("largest-net") },
    { question: "Quelle activité progresse le plus rapidement ?", ranking: rankingWinner("best-growth") },
    { question: "Quelle activité présente le plus de risques ?", ranking: rankingWinner("highest-risk") },
    { question: "Quelle activité utilise le mieux ses ressources ?", ranking: rankingWinner("most-efficient") },
  ];

  const filtered = useMemo(
    () =>
      data.activities.filter(
        (activity) =>
          (!onlyWithData || activity.hasData) &&
          (typeFilter === "ALL" || activity.type === typeFilter) &&
          activity.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [data.activities, onlyWithData, typeFilter, search],
  );

  const chartData = data.activities
    .filter((activity) => activity.hasData)
    .map((activity) => ({
      name: activity.name,
      Revenus: activity.income,
      Dépenses: activity.expenses + activity.fees,
      "Résultat net": activity.netResult,
    }));

  const columns: SortableColumn<ComparativeActivity>[] = [
    {
      key: "name",
      label: "Activité",
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorById.get(row.id) }} />
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
              {row.typeLabel}
            </p>
          </div>
        </div>
      ),
    },
    { key: "income", label: "Revenus", align: "right", sortValue: (row) => row.income, render: (row) => formatMoney(row.income) },
    {
      key: "expenses",
      label: "Dépenses",
      align: "right",
      sortValue: (row) => row.expenses + row.fees,
      render: (row) => formatMoney(row.expenses + row.fees),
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
      label: "Marge / épargne",
      align: "right",
      sortValue: (row) => row.netMargin,
      render: (row) => formatPct(row.netMargin),
    },
    {
      key: "incomeShare",
      label: "Part revenus",
      align: "right",
      sortValue: (row) => row.shares.income,
      render: (row) => formatPct(row.shares.income),
    },
    {
      key: "expenseShare",
      label: "Part dépenses",
      align: "right",
      sortValue: (row) => row.shares.expenses,
      render: (row) => formatPct(row.shares.expenses),
    },
    {
      key: "investments",
      label: "Invest. reçus / envoyés",
      align: "right",
      sortValue: (row) => row.investments.receivedPeriod - row.investments.sentPeriod,
      render: (row) =>
        row.investments.receivedPeriod + row.investments.sentPeriod > 0
          ? `${formatMoney(row.investments.receivedPeriod)} / ${formatMoney(row.investments.sentPeriod)}`
          : "—",
    },
    {
      key: "balance",
      label: "Solde disponible",
      align: "right",
      sortValue: (row) => row.balance?.available ?? null,
      render: (row) => formatMoney(row.balance?.available),
    },
    {
      key: "evolution",
      label: "Évolution",
      sortValue: (row) => row.changes.incomePct,
      render: (row) => <GrowthBadge status={row.growthStatus} />,
    },
    {
      key: "score",
      label: "SPF",
      align: "right",
      sortValue: (row) => row.score.total,
      render: (row) => (row.score.total === null ? "n/c" : `${row.score.total}/100`),
    },
    {
      key: "risk",
      label: "Risque",
      sortValue: (row) => (row.risk.level === "INSUFFICIENT" ? null : row.risk.points),
      render: (row) => <RiskBadge level={row.risk.level} />,
    },
  ];

  return (
    <div className="space-y-5">
      <SectionCard
        title="Synthèse de toutes vos activités"
        icon={Wallet}
        aside={<span className="badge-info">{period.label}</span>}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile
            label="Revenus totaux"
            value={formatMoney(portfolio.income)}
            valueColor="hsl(var(--success))"
            hint={`${formatPct(portfolio.changes.incomePct, true)} vs ${period.previousLabel}`}
          />
          <KpiTile
            label="Dépenses totales"
            value={formatMoney(portfolio.expenses + portfolio.fees)}
            valueColor="hsl(var(--destructive))"
            hint={
              portfolio.fees > 0
                ? `dont ${formatMoney(portfolio.fees)} de frais · ${formatPct(portfolio.changes.expensesPct, true)}`
                : `${formatPct(portfolio.changes.expensesPct, true)} vs période précédente`
            }
          />
          <KpiTile
            label="Résultat net"
            value={formatMoney(portfolio.netResult)}
            valueColor={signColor(portfolio.netResult)}
            hint={`Marge nette ${formatPct(portfolio.netMargin)}`}
          />
          <KpiTile
            label="Capacité d’épargne"
            value={`${formatMoney(portfolio.monthlySavingCapacity)} / mois`}
            valueColor={signColor(portfolio.monthlySavingCapacity)}
            hint="Résultat net ramené au mois"
          />
          <KpiTile
            label="Solde total des activités"
            value={formatMoney(portfolio.balance?.total)}
            hint={
              portfolio.balance
                ? `${formatMoney(portfolio.balance.available)} disponibles · ${formatMoney(portfolio.balance.reserved)} indisponibles`
                : "Solde non disponible"
            }
          />
          <KpiTile
            label="Fonds détenus par des tiers"
            value={formatMoney(portfolio.balance?.lentOutstanding ?? 0)}
            hint="Prêts accordés restant à percevoir"
          />
          <KpiTile
            label="Emprunts restant dus"
            value={formatMoney(portfolio.balance?.borrowedOutstanding ?? 0)}
            hint="Hors résultat (flux de financement)"
          />
          <KpiTile
            label="Transferts entre activités"
            value={formatMoney(portfolio.internalInvestments)}
            hint={`${portfolio.activeActivityCount} / ${portfolio.activityCount} activités actives · exclus du résultat`}
          />
        </div>
      </SectionCard>

      <SectionCard title="Réponses rapides" icon={HelpCircle}>
        <div className="grid gap-3 md:grid-cols-2">
          {answers.map(({ question, ranking }) => (
            <div key={question} className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                {question}
              </p>
              <p className="mt-1 text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                {ranking?.winner ? `${ranking.winner.name} · ${ranking.winner.display}` : "Données insuffisantes"}
              </p>
              <MutedText className="mt-1">{ranking?.explanation}</MutedText>
            </div>
          ))}
          <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
            <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Quelle activité contribue le plus à ma richesse globale ?
            </p>
            <p className="mt-1 text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              {data.highlights?.topWealthContributor
                ? `${data.highlights.topWealthContributor.name} · ${data.highlights.topWealthContributor.display}`
                : "Aucune activité bénéficiaire en cumulé"}
            </p>
            <MutedText className="mt-1">Résultat net cumulé depuis le démarrage de chaque activité.</MutedText>
          </div>
          <div className="rounded-xl p-3 md:col-span-2" style={{ background: "hsl(var(--primary-dim))" }}>
            <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Où concentrer mes efforts et comment améliorer la performance globale ?
            </p>
            <p className="mt-1 text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              {developRecommendation?.title ?? topAlert?.title ?? "Aucune action prioritaire détectée"}
            </p>
            <MutedText className="mt-1">
              {developRecommendation?.action ?? topAlert?.action ?? "Consultez l’onglet Recommandations pour le détail."}
            </MutedText>
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard title="Revenus, dépenses et résultat par activité" icon={BarChart3} className="xl:col-span-2">
          {chartData.length === 0 ? (
            <EmptyHint>Aucune activité n’a de flux sur la période.</EmptyHint>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={formatAxis} />
                <Tooltip
                  {...CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
                  formatter={(value: number) => formatMoney(value)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Revenus" fill="hsl(158,64%,52%)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Dépenses" fill="hsl(351,75%,58%)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Résultat net" fill="hsl(217,91%,60%)" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
        <SectionCard title="Répartition" icon={PieIcon}>
          <SharePie
            title="Part des revenus"
            activities={data.activities}
            value={(activity) => activity.income}
            colorById={colorById}
          />
          <SharePie
            title="Part des dépenses"
            activities={data.activities}
            value={(activity) => activity.expenses + activity.fees}
            colorById={colorById}
          />
        </SectionCard>
      </div>

      <SectionCard title="Tableau comparatif" icon={Layers}>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher une activité…"
            className="h-9 w-56"
          />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tous les types</SelectItem>
              <SelectItem value="BUSINESS">Commerce / entreprise</SelectItem>
              <SelectItem value="FREELANCE">Freelance</SelectItem>
              <SelectItem value="SALARY">Salaire</SelectItem>
              <SelectItem value="OTHER">Autre</SelectItem>
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            <Switch checked={onlyWithData} onCheckedChange={setOnlyWithData} />
            Masquer les activités sans données
          </label>
        </div>
        <SortableTable
          rows={filtered}
          columns={columns}
          initialSort={{ key: "net", direction: "desc" }}
          emptyMessage="Aucune activité ne correspond aux filtres."
        />
        <MutedText>
          Cliquez sur un en-tête pour trier. Les dépenses incluent les frais de transaction. Pour un salaire, la marge
          correspond au taux d’épargne.
        </MutedText>
      </SectionCard>
    </div>
  );
}
