import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRightLeft, FlaskConical, Info, Lightbulb, LoaderCircle, RotateCcw, Scale } from "lucide-react";
import {
  simulateIntelligenceComparative,
  type ComparativePeriodParams,
  type ComparativeResourceItem,
  type ComparativeRevenueMode,
  type IntelligenceComparative,
} from "@/api/intelligenceApi";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AXIS_TICK,
  EmptyHint,
  GRID_STROKE,
  KpiTile,
  MutedText,
  Pill,
  SectionCard,
  SortableTable,
  formatMoney,
  formatPct,
  signColor,
  type SortableColumn,
} from "./shared";

interface Props {
  data: IntelligenceComparative;
  params: ComparativePeriodParams;
  colorById: Map<string, string>;
}

const CLASSIFICATION_META: Record<
  ComparativeResourceItem["classification"],
  { label: string; tone: "success" | "info" | "destructive" | "muted" | "purple" | "warning" }
> = {
  EFFICIENT: { label: "Efficace", tone: "success" },
  BALANCED: { label: "Équilibrée", tone: "info" },
  LOW_YIELD: { label: "Faible rendement", tone: "destructive" },
  COST_CENTER: { label: "Centre de coûts", tone: "warning" },
  INCOME_SOURCE: { label: "Source de revenus", tone: "purple" },
  NO_DATA: { label: "Sans données", tone: "muted" },
};

interface DraftRow {
  expenseDelta: string;
  revenueMode: ComparativeRevenueMode;
  revenueDelta: string;
}

function parseAmount(value: string): number {
  const parsed = Number.parseFloat(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function SimulationCard({ data, params }: { data: IntelligenceComparative; params: ComparativePeriodParams }) {
  const activities = data.activities;
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [transfer, setTransfer] = useState({ from: "", to: "", amount: "" });

  const simulation = useMutation({
    mutationFn: () =>
      simulateIntelligenceComparative(
        params,
        Object.entries(drafts)
          .map(([activityId, row]) => ({
            activityId,
            expenseDelta: parseAmount(row.expenseDelta),
            revenueMode: row.revenueMode,
            revenueDelta: row.revenueMode === "CUSTOM" ? parseAmount(row.revenueDelta) : 0,
          }))
          .filter((row) => row.expenseDelta !== 0 || row.revenueDelta !== 0 || row.revenueMode !== "UNCHANGED"),
      ),
  });

  const rowOf = (id: string): DraftRow => drafts[id] ?? { expenseDelta: "", revenueMode: "UNCHANGED", revenueDelta: "" };
  const update = (id: string, patch: Partial<DraftRow>) =>
    setDrafts((current) => ({ ...current, [id]: { ...rowOf(id), ...patch } }));

  const applyTransfer = () => {
    const amount = parseAmount(transfer.amount);
    if (!transfer.from || !transfer.to || transfer.from === transfer.to || amount <= 0) return;
    const from = rowOf(transfer.from);
    const to = rowOf(transfer.to);
    setDrafts((current) => ({
      ...current,
      [transfer.from]: { ...from, expenseDelta: String(parseAmount(from.expenseDelta) - amount) },
      [transfer.to]: { ...to, expenseDelta: String(parseAmount(to.expenseDelta) + amount) },
    }));
    setTransfer({ from: "", to: "", amount: "" });
  };

  const reset = () => {
    setDrafts({});
    simulation.reset();
  };

  const result = simulation.data;

  return (
    <SectionCard
      title="Simulation de redistribution des ressources"
      icon={FlaskConical}
      aside={<Pill tone="info">Aucune donnée réelle n’est modifiée</Pill>}
    >
      <MutedText>
        Testez une autre répartition de vos dépenses sur une période comparable à {data.period!.label}. Choisissez pour
        chaque activité comment ses revenus réagissent : inchangés (hypothèse prudente), proportionnels au rendement
        observé, ou saisis manuellement.
      </MutedText>

      <div className="flex flex-wrap items-end gap-2 rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
        <ArrowRightLeft size={16} className="mb-2.5" style={{ color: "hsl(var(--primary))" }} />
        <div className="space-y-1">
          <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            Réduire les dépenses de
          </p>
          <Select value={transfer.from} onValueChange={(value) => setTransfer((current) => ({ ...current, from: value }))}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="Activité" />
            </SelectTrigger>
            <SelectContent>
              {activities.map((activity) => (
                <SelectItem key={activity.id} value={activity.id}>
                  {activity.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            pour les affecter à
          </p>
          <Select value={transfer.to} onValueChange={(value) => setTransfer((current) => ({ ...current, to: value }))}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="Activité" />
            </SelectTrigger>
            <SelectContent>
              {activities.map((activity) => (
                <SelectItem key={activity.id} value={activity.id}>
                  {activity.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            Montant (MGA)
          </p>
          <Input
            inputMode="decimal"
            className="h-9 w-36"
            value={transfer.amount}
            onChange={(event) => setTransfer((current) => ({ ...current, amount: event.target.value }))}
          />
        </div>
        <Button variant="outline" size="sm" className="h-9" onClick={applyTransfer}>
          Appliquer au scénario
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "hsl(var(--border))" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}>
              <th className="px-3 py-2 text-left text-[11px] uppercase">Activité</th>
              <th className="px-3 py-2 text-right text-[11px] uppercase">Dépenses actuelles</th>
              <th className="px-3 py-2 text-left text-[11px] uppercase">Variation des dépenses (MGA)</th>
              <th className="px-3 py-2 text-left text-[11px] uppercase">Effet sur les revenus</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => {
              const row = rowOf(activity.id);
              return (
                <tr key={activity.id} className="border-t" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}>
                  <td className="px-3 py-2">
                    {activity.name}
                    <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {activity.typeLabel}
                    </p>
                  </td>
                  <td className="px-3 py-2 text-right">{formatMoney(activity.expenses + activity.fees)}</td>
                  <td className="px-3 py-2">
                    <Input
                      inputMode="decimal"
                      placeholder="ex. -50000"
                      className="h-8 w-36"
                      value={row.expenseDelta}
                      onChange={(event) => update(activity.id, { expenseDelta: event.target.value })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Select
                        value={row.revenueMode}
                        onValueChange={(value) => update(activity.id, { revenueMode: value as ComparativeRevenueMode })}
                      >
                        <SelectTrigger className="h-8 w-52">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UNCHANGED">Revenus inchangés</SelectItem>
                          <SelectItem value="PROPORTIONAL" disabled={activity.type === "SALARY"}>
                            Proportionnels au rendement observé
                          </SelectItem>
                          <SelectItem value="CUSTOM">Variation saisie</SelectItem>
                        </SelectContent>
                      </Select>
                      {row.revenueMode === "CUSTOM" && (
                        <Input
                          inputMode="decimal"
                          placeholder="MGA"
                          className="h-8 w-32"
                          value={row.revenueDelta}
                          onChange={(event) => update(activity.id, { revenueDelta: event.target.value })}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => simulation.mutate()} disabled={simulation.isPending}>
          {simulation.isPending ? <LoaderCircle size={15} className="mr-2 animate-spin" /> : <FlaskConical size={15} className="mr-2" />}
          Simuler
        </Button>
        <Button variant="outline" onClick={reset}>
          <RotateCcw size={15} className="mr-2" />
          Réinitialiser
        </Button>
      </div>

      {simulation.isError && (
        <p className="text-sm" style={{ color: "hsl(var(--destructive))" }}>
          {(simulation.error as Error).message || "La simulation a échoué."}
        </p>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiTile
              label="Résultat net simulé"
              value={formatMoney(result.simulated.netResult)}
              valueColor={signColor(result.simulated.netResult)}
              hint={`Actuel : ${formatMoney(result.baseline.netResult)}`}
            />
            <KpiTile
              label="Impact sur le résultat"
              value={formatMoney(result.netDelta)}
              valueColor={signColor(result.netDelta)}
            />
            <KpiTile
              label="Marge nette simulée"
              value={formatPct(result.simulated.netMargin)}
              hint={`Actuelle : ${formatPct(result.baseline.netMargin)}`}
            />
            <KpiTile
              label="Solde des dépenses déplacées"
              value={formatMoney(result.expenseBalance)}
              hint={result.expenseBalance === 0 ? "Redistribution à budget constant" : "Variation nette des dépenses"}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "hsl(var(--border))" }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "hsl(var(--secondary))", color: "hsl(var(--muted-foreground))" }}>
                  <th className="px-3 py-2 text-left text-[11px] uppercase">Activité</th>
                  <th className="px-3 py-2 text-right text-[11px] uppercase">Revenus</th>
                  <th className="px-3 py-2 text-right text-[11px] uppercase">Dépenses</th>
                  <th className="px-3 py-2 text-right text-[11px] uppercase">Résultat net</th>
                  <th className="px-3 py-2 text-right text-[11px] uppercase">Impact</th>
                </tr>
              </thead>
              <tbody>
                {result.activities.map((item) => (
                  <tr key={item.activityId} className="border-t align-top" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}>
                    <td className="px-3 py-2">
                      {item.name}
                      {item.assumption && (
                        <p className="max-w-md text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {item.assumption}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatMoney(item.simulated.income)}
                      <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {formatMoney(item.baseline.income)}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatMoney(item.simulated.expenses)}
                      <p className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {formatMoney(item.baseline.expenses)}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-right" style={{ color: signColor(item.simulated.netResult) }}>
                      {formatMoney(item.simulated.netResult)}
                    </td>
                    <td className="px-3 py-2 text-right" style={{ color: signColor(item.netDelta) }}>
                      {formatMoney(item.netDelta)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.warnings.length > 0 && (
            <ul className="space-y-1 text-xs" style={{ color: "hsl(var(--warning))" }}>
              {result.warnings.map((warning) => (
                <li key={warning}>• {warning}</li>
              ))}
            </ul>
          )}
          <ul className="space-y-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {result.assumptions.map((assumption) => (
              <li key={assumption} className="flex gap-1.5">
                <Info size={12} className="mt-0.5 flex-shrink-0" />
                {assumption}
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  );
}

export default function ResourcesSection({ data, params, colorById }: Props) {
  const resources = data.resources!;
  const rows = useMemo(
    () => resources.items.map((item) => ({ ...item, id: item.activityId })),
    [resources.items],
  );
  const chartData = resources.items
    .filter((item) => item.classification !== "NO_DATA")
    .map((item) => ({
      name: item.name,
      "Part des ressources": item.resourceShare ?? 0,
      "Part des revenus": item.incomeShare ?? 0,
    }));

  const columns: SortableColumn<ComparativeResourceItem & { id: string }>[] = [
    {
      key: "name",
      label: "Activité",
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorById.get(row.activityId) }} />
          {row.name}
        </div>
      ),
    },
    {
      key: "resources",
      label: "Ressources consommées",
      align: "right",
      sortValue: (row) => row.resourcesMobilized,
      render: (row) => formatMoney(row.resourcesMobilized),
    },
    {
      key: "resourceShare",
      label: "Part ressources",
      align: "right",
      sortValue: (row) => row.resourceShare,
      render: (row) => formatPct(row.resourceShare),
    },
    {
      key: "incomeShare",
      label: "Part revenus",
      align: "right",
      sortValue: (row) => row.incomeShare,
      render: (row) => formatPct(row.incomeShare),
    },
    {
      key: "gap",
      label: "Écart",
      align: "right",
      sortValue: (row) => row.efficiencyGap,
      render: (row) => (
        <span style={{ color: signColor(row.efficiencyGap) }}>
          {row.efficiencyGap === null ? "—" : `${row.efficiencyGap > 0 ? "+" : ""}${row.efficiencyGap} pts`}
        </span>
      ),
    },
    {
      key: "incomePerResource",
      label: "Revenus / 1 MGA",
      align: "right",
      sortValue: (row) => row.incomePerResource,
      render: (row) => (row.incomePerResource === null ? "—" : row.incomePerResource.toFixed(2).replace(".", ",")),
    },
    {
      key: "efficiency",
      label: "Résultat / 100 MGA",
      align: "right",
      sortValue: (row) => row.efficiency,
      render: (row) => formatMoney(row.efficiency),
    },
    {
      key: "classification",
      label: "Diagnostic",
      render: (row) => (
        <Pill tone={CLASSIFICATION_META[row.classification].tone}>{CLASSIFICATION_META[row.classification].label}</Pill>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard title="Allocation des ressources" icon={Scale} className="xl:col-span-2">
          {chartData.length === 0 ? (
            <EmptyHint>Aucune ressource consommée sur la période.</EmptyHint>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} tickFormatter={(value) => `${value}%`} />
                <Tooltip
                  {...CHART_TOOLTIP_STYLE}
                  cursor={{ fill: "hsl(224,22%,18%,0.35)" }}
                  formatter={(value: number) => formatPct(value)}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Part des ressources" fill="hsl(38,92%,55%)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Part des revenus" fill="hsl(158,64%,52%)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
          <MutedText>
            Une activité dont la part des ressources dépasse nettement sa part des revenus produit peu au regard de ce
            qu’elle consomme. Ressources = dépenses et frais de la période (les investissements reçus, déjà inclus dans
            les dépenses qu’ils financent, ne sont pas recomptés).
          </MutedText>
        </SectionCard>

        <SectionCard title="Constats" icon={Lightbulb}>
          <div className="space-y-2 text-xs">
            <p style={{ color: "hsl(var(--muted-foreground))" }}>Mobilisent le plus de fonds</p>
            {resources.topConsumers.length === 0 ? (
              <MutedText>—</MutedText>
            ) : (
              resources.topConsumers.map((item) => (
                <div key={item.activityId} className="flex justify-between gap-2" style={{ color: "hsl(var(--foreground))" }}>
                  <span>{item.name}</span>
                  <span>{item.display}</span>
                </div>
              ))
            )}
            <p className="pt-2" style={{ color: "hsl(var(--muted-foreground))" }}>
              Meilleur rendement des ressources
            </p>
            {resources.bestReturns.length === 0 ? (
              <MutedText>—</MutedText>
            ) : (
              resources.bestReturns.map((item) => (
                <div key={item.activityId} className="flex justify-between gap-2" style={{ color: "hsl(var(--success))" }}>
                  <span>{item.name}</span>
                  <span>{item.display}</span>
                </div>
              ))
            )}
            {resources.lowYield.length > 0 && (
              <>
                <p className="pt-2" style={{ color: "hsl(var(--muted-foreground))" }}>
                  Beaucoup de dépenses pour peu de résultat
                </p>
                {resources.lowYield.map((item) => (
                  <div key={item.activityId} className="flex justify-between gap-2" style={{ color: "hsl(var(--destructive))" }}>
                    <span>{item.name}</span>
                    <span>{item.display}</span>
                  </div>
                ))}
              </>
            )}
          </div>
          {resources.suggestions.length > 0 && (
            <ul className="space-y-2 border-t pt-3 text-xs" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--foreground))" }}>
              {resources.suggestions.map((suggestion) => (
                <li key={suggestion} className="flex gap-1.5">
                  <Lightbulb size={12} className="mt-0.5 flex-shrink-0" style={{ color: "hsl(var(--info))" }} />
                  {suggestion}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Efficacité des ressources par activité" icon={Scale}>
        <SortableTable rows={rows} columns={columns} initialSort={{ key: "resources", direction: "desc" }} />
      </SectionCard>

      <SimulationCard key={JSON.stringify(params)} data={data} params={params} />
    </div>
  );
}
