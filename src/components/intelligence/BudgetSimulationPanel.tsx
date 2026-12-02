import { useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock3,
  Lightbulb,
  LoaderCircle,
  PiggyBank,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  deleteIntelligenceBudgetSimulation,
  getIntelligenceBudgetSimulation,
  previewIntelligenceBudgetSimulation,
  saveIntelligenceBudgetSimulation,
  updateIntelligenceBudgetSimulation,
  type IntelligenceBudgetSimulationConfiguration,
  type IntelligenceBudgetSimulationResult,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import {
  PanelError,
  PanelLoading,
} from "@/components/intelligence/PanelStates";

const emptyConfiguration = (): IntelligenceBudgetSimulationConfiguration => ({
  durationMonths: 12,
  monthlyIncomeAdjustment: 0,
  monthlyExpenseAdjustment: 0,
  categoryAdjustments: [],
  oneTimeIncome: 0,
  oneTimeExpense: 0,
  monthlyCommitmentAddition: 0,
  oneTimeCommitment: 0,
  monthlySavingsAllocation: null,
});

function percent(value: number | null) {
  return value === null
    ? "—"
    : value.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";
}

function signedCurrency(value: number) {
  return (
    (value > 0 ? "+" : value < 0 ? "−" : "") + formatCurrency(Math.abs(value))
  );
}

function MoneyField({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
}) {
  // Saisie conservée en texte brut : on peut effacer le champ ou taper « - »
  // sans que la valeur soit immédiatement remplacée par 0.
  const [text, setText] = useState(() =>
    Number.isFinite(value) ? String(value) : "0",
  );
  useEffect(() => {
    setText((current) => {
      const parsed = Number(current.replace(",", "."));
      if (current.trim() !== "" && current !== "-" && parsed === value) {
        return current;
      }
      if ((current.trim() === "" || current === "-") && value === 0) {
        return current;
      }
      return Number.isFinite(value) ? String(value) : "0";
    });
  }, [value]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(event) => {
          const raw = event.target.value;
          if (!/^-?\d*([.,]\d*)?$/.test(raw.replace(/\s/g, ""))) return;
          setText(raw);
          const parsed = Number(raw.replace(/\s/g, "").replace(",", "."));
          onChange(Number.isFinite(parsed) ? parsed : 0);
        }}
      />
      {hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
  tone = "normal",
}: {
  label: string;
  value: string;
  detail: string;
  tone?: "normal" | "good" | "bad";
}) {
  const color =
    tone === "good"
      ? "hsl(var(--success))"
      : tone === "bad"
        ? "hsl(var(--destructive))"
        : "hsl(var(--foreground))";
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold" style={{ color }}>
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function ProjectionChart({
  referenceMargin,
  result,
}: {
  referenceMargin: number;
  result: IntelligenceBudgetSimulationResult;
}) {
  const data = result.monthlySeries.map((month) => ({
    ...month,
    referenceMargin,
  }));
  return (
    <div className="h-[270px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 12, right: 8, left: 8, bottom: 4 }}
        >
          <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <YAxis
            yAxisId="margin"
            tickFormatter={(value: number) => formatCurrency(value)}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            width={78}
          />
          <YAxis
            yAxisId="savings"
            orientation="right"
            tickFormatter={(value: number) => formatCurrency(value)}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            width={78}
          />
          <Tooltip
            {...CHART_TOOLTIP_STYLE}
            formatter={(value: number, name: string) => [
              formatCurrency(value),
              name,
            ]}
          />
          <Legend />
          <Bar
            yAxisId="margin"
            dataKey="referenceMargin"
            name="Marge de référence"
            fill="hsl(var(--muted-foreground) / 0.35)"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            yAxisId="margin"
            dataKey="margin"
            name="Marge simulée"
            fill="hsl(var(--primary))"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="savings"
            type="monotone"
            dataKey="cumulativeSavings"
            name="Épargne cumulée"
            stroke="hsl(var(--success))"
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function BudgetSimulationPanel() {
  const activityId = useActivityFilterStore(
    (state) => state.selectedActivityId,
  );
  const userId = getCurrentUserId();
  const queryClient = useQueryClient();
  const scope = activityId ?? "all";
  const snapshotKey = ["pilgo-intelligence", "simulation", userId, scope];
  const snapshot = useQuery({
    queryKey: snapshotKey,
    queryFn: () => getIntelligenceBudgetSimulation(activityId ?? undefined),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });

  const [configuration, setConfiguration] = useState(emptyConfiguration);
  const [debouncedConfiguration, setDebouncedConfiguration] =
    useState(emptyConfiguration);
  const [name, setName] = useState("Mon scénario");
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedConfiguration(configuration),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [configuration]);

  useEffect(() => {
    setConfiguration(emptyConfiguration());
    setDebouncedConfiguration(emptyConfiguration());
    setName("Mon scénario");
    setSelectedScenarioId(null);
  }, [scope]);

  const previewKey = useMemo(
    () => JSON.stringify(debouncedConfiguration),
    [debouncedConfiguration],
  );
  const preview = useQuery({
    queryKey: [
      "pilgo-intelligence",
      "simulation-preview",
      userId,
      scope,
      previewKey,
    ],
    queryFn: () =>
      previewIntelligenceBudgetSimulation(
        debouncedConfiguration,
        activityId ?? undefined,
      ),
    enabled: Boolean(userId) && Boolean(snapshot.data),
    staleTime: 5_000,
    // Garde le résultat précédent affiché pendant le recalcul (pas de clignotement).
    placeholderData: keepPreviousData,
  });

  const save = useMutation({
    mutationFn: (payload: {
      id: string | null;
      name: string;
      config: IntelligenceBudgetSimulationConfiguration;
    }) =>
      payload.id
        ? updateIntelligenceBudgetSimulation(
            payload.id,
            payload.name,
            payload.config,
            activityId ?? undefined,
          )
        : saveIntelligenceBudgetSimulation(
            payload.name,
            payload.config,
            activityId ?? undefined,
          ),
    onSuccess: async (scenario) => {
      setSelectedScenarioId(scenario.id);
      await queryClient.invalidateQueries({ queryKey: snapshotKey });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      deleteIntelligenceBudgetSimulation(id, activityId ?? undefined),
    onSuccess: async () => {
      setSelectedScenarioId(null);
      setName("Mon scénario");
      setConfiguration(emptyConfiguration());
      await queryClient.invalidateQueries({ queryKey: snapshotKey });
    },
  });

  const reference = snapshot.data?.reference;
  const scenarios = snapshot.data?.scenarios ?? [];
  const result = preview.data;

  function update<K extends keyof IntelligenceBudgetSimulationConfiguration>(
    key: K,
    value: IntelligenceBudgetSimulationConfiguration[K],
  ) {
    setConfiguration((current) => ({ ...current, [key]: value }));
  }

  function setCategoryDelta(categoryId: string | null, monthlyDelta: number) {
    setConfiguration((current) => {
      const rest = current.categoryAdjustments.filter(
        (item) => item.categoryId !== categoryId,
      );
      const exists = reference?.categories.some(
        (item) => item.categoryId === categoryId,
      );
      return {
        ...current,
        categoryAdjustments:
          !exists || monthlyDelta === 0
            ? rest
            : [...rest, { categoryId, monthlyDelta }],
      };
    });
  }

  function loadScenario(id: string) {
    const scenario = scenarios.find((item) => item.id === id);
    if (!scenario) {
      setSelectedScenarioId(null);
      return;
    }
    setSelectedScenarioId(id);
    setName(scenario.name);
    setConfiguration({
      ...scenario.configuration,
      categoryAdjustments: scenario.configuration.categoryAdjustments.map(
        (item) => ({ ...item }),
      ),
    });
  }

  function newScenario() {
    setSelectedScenarioId(null);
    setName("Mon scénario");
    setConfiguration(emptyConfiguration());
  }

  if (snapshot.isLoading)
    return (
      <PanelLoading message="Chargement de la situation financière de référence…" />
    );
  if (snapshot.isError || !snapshot.data || !reference) {
    return (
      <PanelError
        message="Impossible de charger les données nécessaires à la simulation."
        onRetry={() => void snapshot.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-info/25 bg-info/5 p-4">
        <ArrowLeftRight size={18} className="mt-0.5 shrink-0 text-info" />
        <div>
          <p className="text-sm font-medium">
            Simulation indépendante de vos finances réelles
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Les paramètres et résultats sont enregistrés comme scénarios. Ils ne
            créent, ne modifient et ne suppriment aucune transaction.
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Situation de référence
            </h2>
            <p className="text-xs text-muted-foreground">
              Moyennes sur les {reference.historyMonths} derniers mois complets
              (
              {new Intl.DateTimeFormat("fr-FR", {
                month: "short",
                year: "numeric",
              }).format(new Date(reference.periodStart))}{" "}
              –{" "}
              {new Intl.DateTimeFormat("fr-FR", {
                month: "short",
                year: "numeric",
              }).format(
                new Date(new Date(reference.periodEnd).getTime() - 86400000),
              )}
              ).
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock3 size={14} /> {reference.incomeTransactionCount} revenu(x) ·{" "}
            {reference.expenseTransactionCount} dépense(s)
          </span>
        </div>

        {!reference.hasFinancialData ? (
          <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">
            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-warning" />
            <p>
              Aucun revenu, dépense ou remboursement n’a été enregistré sur
              cette période. La référence reste à zéro ; seuls les montants
              saisis dans le scénario seront projetés.
            </p>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Metric
            label="Revenus"
            value={formatCurrency(reference.monthlyIncome)}
            detail="moyenne mensuelle réelle"
          />
          <Metric
            label="Dépenses"
            value={formatCurrency(reference.monthlyExpenses)}
            detail="moyenne mensuelle réelle"
          />
          <Metric
            label="Engagements"
            value={formatCurrency(reference.monthlyCommitments)}
            detail={
              reference.engagements.activeBorrowedCount +
              " prêt(s) actif(s) · encours " +
              formatCurrency(reference.engagements.outstandingBorrowed)
            }
          />
          <Metric
            label="Marge"
            value={formatCurrency(reference.monthlyMargin)}
            detail="après dépenses et remboursements"
            tone={reference.monthlyMargin < 0 ? "bad" : "good"}
          />
          <Metric
            label="Épargne estimée"
            value={formatCurrency(reference.estimatedSavingCapacity)}
            detail={"taux de marge : " + percent(reference.savingsRate)}
            tone="good"
          />
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.4fr)]">
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={17} className="text-primary" />
            <h2 className="font-display font-semibold">
              Paramètres du scénario
            </h2>
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">
            Les changements s’appliquent uniquement à la projection.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="simulation-name" className="text-xs">
              Nom du scénario
            </Label>
            <Input
              id="simulation-name"
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          {scenarios.length > 0 ? (
            <div className="space-y-1.5">
              <Label htmlFor="simulation-select" className="text-xs">
                Scénario enregistré
              </Label>
              <select
                id="simulation-select"
                value={selectedScenarioId ?? ""}
                onChange={(event) =>
                  event.target.value
                    ? loadScenario(event.target.value)
                    : newScenario()
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Nouveau scénario</option>
                {scenarios.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="simulation-duration" className="text-xs">
                Durée (mois)
              </Label>
              <Input
                id="simulation-duration"
                type="number"
                min={1}
                max={36}
                step={1}
                value={configuration.durationMonths}
                onChange={(event) =>
                  update("durationMonths", Number(event.target.value) || 1)
                }
              />
            </div>
            <MoneyField
              id="simulation-income-change"
              label="Variation mensuelle des revenus"
              value={configuration.monthlyIncomeAdjustment}
              onChange={(value) => update("monthlyIncomeAdjustment", value)}
              hint="Montant positif ou négatif"
            />
            <MoneyField
              id="simulation-expense-change"
              label="Nouvelle dépense mensuelle"
              value={configuration.monthlyExpenseAdjustment}
              onChange={(value) =>
                update("monthlyExpenseAdjustment", Math.max(0, value))
              }
              hint="Ajout hors catégories ; réduisez une catégorie ci-dessous."
            />
            <MoneyField
              id="simulation-new-commitment"
              label="Nouvel engagement mensuel"
              value={configuration.monthlyCommitmentAddition}
              onChange={(value) =>
                update("monthlyCommitmentAddition", Math.max(0, value))
              }
            />
            <MoneyField
              id="simulation-one-income"
              label="Revenu ponctuel"
              value={configuration.oneTimeIncome}
              onChange={(value) => update("oneTimeIncome", Math.max(0, value))}
              hint="Appliqué au premier mois"
            />
            <MoneyField
              id="simulation-one-expense"
              label="Dépense ponctuelle"
              value={configuration.oneTimeExpense}
              onChange={(value) => update("oneTimeExpense", Math.max(0, value))}
              hint="Appliquée au premier mois"
            />
            <MoneyField
              id="simulation-one-commitment"
              label="Engagement ponctuel"
              value={configuration.oneTimeCommitment}
              onChange={(value) =>
                update("oneTimeCommitment", Math.max(0, value))
              }
              hint="Appliqué au premier mois"
            />
          </div>

          {reference.categories.length > 0 ? (
            <div className="space-y-2">
              <div>
                <p className="text-xs font-medium">Ajustements par catégorie</p>
                <p className="text-[11px] text-muted-foreground">
                  Une valeur positive augmente la catégorie ; une valeur
                  négative la réduit.
                </p>
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {reference.categories.map((category) => {
                  const delta =
                    configuration.categoryAdjustments.find(
                      (item) => item.categoryId === category.categoryId,
                    )?.monthlyDelta ?? 0;
                  const id = category.categoryId ?? "uncategorized";
                  return (
                    <div
                      key={id}
                      className="grid grid-cols-[minmax(0,1fr)_130px] items-center gap-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs">
                          {category.categoryName}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatCurrency(category.monthlyAmount)} / mois
                        </p>
                      </div>
                      <Input
                        aria-label={
                          "Variation mensuelle " + category.categoryName
                        }
                        type="number"
                        step="100"
                        value={delta}
                        onChange={(event) =>
                          setCategoryDelta(
                            category.categoryId,
                            Number(event.target.value) || 0,
                          )
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <label className="flex items-start gap-2 text-xs">
            <input
              type="checkbox"
              className="mt-0.5 accent-primary"
              checked={configuration.monthlySavingsAllocation !== null}
              onChange={(event) =>
                update(
                  "monthlySavingsAllocation",
                  event.target.checked
                    ? reference.estimatedSavingCapacity
                    : null,
                )
              }
            />
            <span>
              Définir une allocation d’épargne mensuelle
              <span className="mt-0.5 block text-muted-foreground">
                Sinon, la projection retient la marge positive comme capacité
                d’épargne.
              </span>
            </span>
          </label>
          {configuration.monthlySavingsAllocation !== null ? (
            <MoneyField
              id="simulation-savings"
              label="Épargne allouée chaque mois"
              value={configuration.monthlySavingsAllocation}
              onChange={(value) =>
                update("monthlySavingsAllocation", Math.max(0, value))
              }
            />
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                save.mutate({
                  id: selectedScenarioId,
                  name: name.trim(),
                  config: configuration,
                })
              }
              disabled={
                !name.trim() ||
                save.isPending ||
                configuration.durationMonths < 1 ||
                configuration.durationMonths > 36 ||
                !Number.isInteger(configuration.durationMonths)
              }
            >
              {save.isPending ? (
                <LoaderCircle size={15} className="mr-2 animate-spin" />
              ) : selectedScenarioId ? (
                <Save size={15} className="mr-2" />
              ) : (
                <Plus size={15} className="mr-2" />
              )}
              {selectedScenarioId ? "Mettre à jour" : "Enregistrer"}
            </Button>
            <Button variant="outline" onClick={newScenario}>
              Nouveau
            </Button>
            {selectedScenarioId ? (
              <Button
                variant="outline"
                className="text-destructive"
                aria-label="Supprimer le scénario"
                disabled={remove.isPending}
                onClick={() => remove.mutate(selectedScenarioId)}
              >
                <Trash2 size={15} />
              </Button>
            ) : null}
          </div>
          {save.isError || remove.isError ? (
            <p className="text-xs text-destructive">
              {save.error?.message ??
                remove.error?.message ??
                "Impossible d’enregistrer ce scénario."}
            </p>
          ) : null}
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Résultat simulé
              </h2>
              <p className="text-xs text-muted-foreground">
                Recalcul côté serveur à partir de la référence et des
                paramètres.
              </p>
            </div>
            {preview.isFetching ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <LoaderCircle size={13} className="animate-spin" /> Recalcul…
              </span>
            ) : null}
          </div>

          {preview.isError ? (
            <PanelError
              message={
                preview.error instanceof Error && preview.error.message
                  ? preview.error.message
                  : "Impossible de calculer cette projection."
              }
              onRetry={() => void preview.refetch()}
            />
          ) : null}
          {result ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                <Metric
                  label="Revenus simulés"
                  value={formatCurrency(result.monthlyIncome)}
                  detail={
                    "écart : " +
                    signedCurrency(result.difference.income) +
                    " / mois"
                  }
                />
                <Metric
                  label="Dépenses simulées"
                  value={formatCurrency(result.monthlyExpenses)}
                  detail={
                    "écart : " +
                    signedCurrency(result.difference.expenses) +
                    " / mois"
                  }
                  tone={result.difference.expenses < 0 ? "good" : "normal"}
                />
                <Metric
                  label="Engagements simulés"
                  value={formatCurrency(result.monthlyCommitments)}
                  detail={
                    "écart : " +
                    signedCurrency(result.difference.commitments) +
                    " / mois"
                  }
                />
                <Metric
                  label="Marge simulée"
                  value={formatCurrency(result.monthlyMargin)}
                  detail={
                    "écart : " +
                    signedCurrency(result.difference.margin) +
                    " / mois"
                  }
                  tone={result.monthlyMargin < 0 ? "bad" : "good"}
                />
                <Metric
                  label="Taux de marge"
                  value={percent(result.savingsRate)}
                  detail={"référence : " + percent(reference.savingsRate)}
                  tone={(result.savingsRate ?? 0) < 0 ? "bad" : "normal"}
                />
                <Metric
                  label="Épargne projetée"
                  value={formatCurrency(result.projectedSavings)}
                  detail={
                    formatCurrency(result.monthlySavingsAllocation) +
                    " / mois en moyenne"
                  }
                  tone="good"
                />
              </div>

              <div className="rounded-2xl border bg-card p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Wallet size={16} className="text-primary" />
                  <h3 className="text-sm font-semibold">
                    Évolution sur {result.durationMonths} mois
                  </h3>
                </div>
                <ProjectionChart
                  referenceMargin={reference.monthlyMargin}
                  result={result}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  L’épargne cumulée est une projection ; aucun solde de compte
                  n’est estimé.
                </p>
              </div>

              {result.categories.length > 0 ? (
                <div className="rounded-2xl border bg-card p-4">
                  <h3 className="mb-1 text-sm font-semibold">
                    Dépenses mensuelles par catégorie
                  </h3>
                  <p className="mb-2 text-[11px] text-muted-foreground">
                    Les dépenses ponctuelles sont présentées dans la projection
                    mensuelle.
                  </p>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={result.categories}
                        margin={{ top: 8, right: 8, left: 8, bottom: 22 }}
                      >
                        <CartesianGrid
                          stroke="hsl(var(--border))"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="categoryName"
                          angle={-22}
                          textAnchor="end"
                          interval={0}
                          height={54}
                          tick={{
                            fill: "hsl(var(--muted-foreground))",
                            fontSize: 10,
                          }}
                        />
                        <YAxis
                          tickFormatter={(value: number) =>
                            formatCurrency(value)
                          }
                          tick={{
                            fill: "hsl(var(--muted-foreground))",
                            fontSize: 10,
                          }}
                          width={78}
                        />
                        <Tooltip
                          {...CHART_TOOLTIP_STYLE}
                          formatter={(value: number, label: string) => [
                            formatCurrency(value),
                            label,
                          ]}
                        />
                        <Legend />
                        <Bar
                          dataKey="referenceMonthlyAmount"
                          name="Référence"
                          fill="hsl(var(--muted-foreground) / 0.35)"
                          radius={[3, 3, 0, 0]}
                        />
                        <Bar
                          dataKey="simulatedMonthlyAmount"
                          name="Simulé"
                          radius={[3, 3, 0, 0]}
                        >
                          {result.categories.map((category) => (
                            <Cell
                              key={
                                (category.categoryId ?? "uncategorized") +
                                "-simulated"
                              }
                              fill={
                                category.simulatedMonthlyAmount <
                                category.referenceMonthlyAmount
                                  ? "hsl(var(--success))"
                                  : "hsl(var(--primary))"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : null}

              <div className="rounded-2xl border bg-card p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Lightbulb size={16} className="text-warning" />
                  <h3 className="text-sm font-semibold">
                    Observations calculées
                  </h3>
                </div>
                <ul className="space-y-2">
                  {result.observations.map((item, index) => (
                    <li
                      key={index}
                      className="flex gap-2 text-sm text-muted-foreground"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                {debouncedConfiguration.monthlySavingsAllocation !== null &&
                debouncedConfiguration.monthlySavingsAllocation >
                  result.monthlySavingsAllocation + 0.5 ? (
                  <p className="mt-3 flex gap-2 rounded-lg bg-warning/10 p-3 text-xs text-warning">
                    <AlertTriangle size={14} className="shrink-0" />
                    L’allocation choisie (
                    {formatCurrency(debouncedConfiguration.monthlySavingsAllocation)}
                    ) dépasse ce que la marge permet : seulement{" "}
                    {formatCurrency(result.monthlySavingsAllocation)} par mois
                    peuvent être épargnés en moyenne.
                  </p>
                ) : null}
                {result.monthlyMargin < 0 ? (
                  <p className="mt-3 flex gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertTriangle size={14} className="shrink-0" />
                    La marge simulée est négative de{" "}
                    {formatCurrency(Math.abs(result.monthlyMargin))} par mois en
                    moyenne : aucune épargne n’est possible dans ce scénario.
                  </p>
                ) : null}
              </div>
            </>
          ) : (
            <PanelLoading message="Calcul de la projection…" />
          )}
        </section>
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <PiggyBank size={17} className="text-primary" />
          <div>
            <h2 className="font-display font-semibold">
              Comparaison des scénarios
            </h2>
            <p className="text-xs text-muted-foreground">
              Les scénarios enregistrés restent indépendants des transactions
              réelles.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium">Situation</th>
                <th className="px-3 py-2 text-right font-medium">
                  Revenus / mois
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  Dépenses / mois
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  Engagements / mois
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  Marge / mois
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  Taux de marge
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="px-3 py-3 font-medium">Référence réelle</td>
                <td className="px-3 py-3 text-right text-muted-foreground">
                  {formatCurrency(reference.monthlyIncome)}
                </td>
                <td className="px-3 py-3 text-right text-muted-foreground">
                  {formatCurrency(reference.monthlyExpenses)}
                </td>
                <td className="px-3 py-3 text-right text-muted-foreground">
                  {formatCurrency(reference.monthlyCommitments)}
                </td>
                <td className="px-3 py-3 text-right">
                  {formatCurrency(reference.monthlyMargin)}
                </td>
                <td className="px-3 py-3 text-right text-muted-foreground">
                  {percent(reference.savingsRate)}
                </td>
              </tr>
              {scenarios.map((scenario) => (
                <tr
                  key={scenario.id}
                  className="cursor-pointer border-b hover:bg-secondary/50"
                  onClick={() => loadScenario(scenario.id)}
                  title="Charger ce scénario"
                >
                  <td className="px-3 py-3 font-medium">{scenario.name}</td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {formatCurrency(scenario.result.monthlyIncome)}
                  </td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {formatCurrency(scenario.result.monthlyExpenses)}
                  </td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {formatCurrency(scenario.result.monthlyCommitments)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {formatCurrency(scenario.result.monthlyMargin)}
                  </td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {percent(scenario.result.savingsRate)}
                  </td>
                </tr>
              ))}
              {scenarios.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-5 text-center text-xs text-muted-foreground"
                  >
                    Enregistrez un scénario pour le retrouver et le comparer
                    ici.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
