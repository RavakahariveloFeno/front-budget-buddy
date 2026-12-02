import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
} from "lucide-react";
import { getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceRecurring,
  type IntelligenceRecurringItem,
  type IntelligenceRecurringObservation,
  type RecurringConfidenceLevel,
} from "@/api/intelligenceApi";
import { formatCurrency, formatDate } from "@/data/staticData";
import { useActivityFilterStore } from "@/stores/activityFilterStore";
import {
  PanelError,
  PanelInsufficientData,
  PanelLoading,
} from "@/components/intelligence/PanelStates";

const CONFIDENCE_META: Record<
  RecurringConfidenceLevel,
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
    color: "hsl(var(--info))",
    background: "hsl(var(--info-dim))",
  },
};

const TONE_META: Record<
  IntelligenceRecurringObservation["tone"],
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

function MetricCard({
  label,
  value,
  hint,
  color,
}: {
  label: string;
  value: string;
  hint?: string;
  color?: string;
}) {
  return (
    <div className="stat-card">
      <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
        {label}
      </p>
      <p className="mt-2 text-xl font-display font-bold" style={{ color: color ?? "hsl(var(--foreground))" }}>
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
          {hint}
        </p>
      )}
    </div>
  );
}

function RecurringCard({ item }: { item: IntelligenceRecurringItem }) {
  const confidence = CONFIDENCE_META[item.confidenceLevel];
  const isOverdue = item.overdueDays > 0;

  return (
    <article
      className="rounded-2xl border p-4 space-y-3"
      style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display font-semibold truncate" style={{ color: "hsl(var(--foreground))" }}>
            {item.label}
          </p>
          <p className="text-xs mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            {[item.categoryName, item.activityName].filter(Boolean).join(" · ") || "Sans catégorie"}
          </p>
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-medium"
          style={{ color: confidence.color, background: confidence.background }}
        >
          {confidence.label} · {item.confidence}/100
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
          <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
            Montant moyen
          </p>
          <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
            {formatCurrency(item.averageAmount)}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            dernier : {formatCurrency(item.lastAmount)}
          </p>
        </div>
        <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
          <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
            Total mensuel estimé
          </p>
          <p className="text-sm font-semibold mt-1" style={{ color: "hsl(var(--foreground))" }}>
            {formatCurrency(item.monthlyEquivalent)}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
            {item.occurrences} occurrence(s)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="badge-info">{item.frequencyLabel}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px] font-medium"
          style={{
            background: item.amountType === "FIXED" ? "hsl(var(--success-dim))" : "hsl(var(--warning-dim))",
            color: item.amountType === "FIXED" ? "hsl(var(--success))" : "hsl(var(--warning))",
          }}
        >
          {item.amountType === "FIXED" ? "Montant fixe" : "Montant variable"}
        </span>
        {isOverdue && (
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{ background: "hsl(var(--destructive-dim))", color: "hsl(var(--destructive))" }}
          >
            En retard de {item.overdueDays} j
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        <p>
          Dernière : <span style={{ color: "hsl(var(--foreground))" }}>{formatDate(item.lastDate)}</span>
        </p>
        <p>
          Prochaine :{" "}
          <span style={{ color: "hsl(var(--foreground))" }}>
            {item.nextDate ? formatDate(item.nextDate) : "non estimable"}
          </span>
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
          <span>Régularité</span>
          <span style={{ color: "hsl(var(--foreground))" }}>{item.regularity} %</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
          <div
            className="h-1.5 rounded-full transition-all"
            style={{
              width: `${Math.min(100, Math.max(2, item.regularity))}%`,
              background: confidence.color,
            }}
          />
        </div>
      </div>
    </article>
  );
}

export default function RecurringPanel() {
  const selectedActivityId = useActivityFilterStore((state) => state.selectedActivityId);
  const currentUserId = getCurrentUserId();

  const recurringQuery = useQuery({
    queryKey: ["pilgo-intelligence", "recurring", currentUserId, selectedActivityId ?? "all"],
    queryFn: () => getIntelligenceRecurring(selectedActivityId ?? undefined),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
  });

  if (recurringQuery.isLoading) {
    return <PanelLoading message="Détection de vos dépenses récurrentes…" />;
  }

  if (recurringQuery.isError) {
    return (
      <PanelError
        message="Impossible de détecter les dépenses récurrentes pour le moment."
        onRetry={() => void recurringQuery.refetch()}
      />
    );
  }

  const recurring = recurringQuery.data;
  if (!recurring) {
    return (
      <PanelInsufficientData
        title="Détection indisponible pour le moment"
        explanation="Aucune donnée disponible pour le moment."
        observedMonths={0}
        minimumMonths={2}
        progressDetail="0 / 2 mois minimum"
        footer="La détection s’appuie uniquement sur les dépenses réellement enregistrées."
      />
    );
  }

  if (!recurring.hasEnoughData) {
    return (
      <PanelInsufficientData
        title="Détection indisponible pour le moment"
        explanation={recurring.explanation}
        observedMonths={recurring.monthsAnalysed}
        minimumMonths={2}
        progressDetail={`${recurring.monthsAnalysed} / 2 mois minimum · ${recurring.analyzedExpenses} / 10 dépenses minimum`}
        footer="Au moins deux mois d’historique et 10 dépenses sont nécessaires pour éviter les fausses récurrences."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Dépenses récurrentes"
          value={String(recurring.count)}
          hint={`${recurring.fixedCount} fixe(s) · ${recurring.variableCount} variable(s)`}
          color="hsl(var(--primary))"
        />
        <MetricCard
          label="Total mensuel estimé"
          value={formatCurrency(recurring.totalMonthlyRecurring)}
          hint={`${formatCurrency(recurring.fixedMonthlyTotal)} fixes · ${formatCurrency(recurring.variableMonthlyTotal)} variables`}
        />
        <MetricCard
          label="Part des dépenses"
          value={
            recurring.shareOfMonthlyExpenses === null
              ? "—"
              : `${Math.round(recurring.shareOfMonthlyExpenses)} %`
          }
          hint={`moyenne mensuelle ${formatCurrency(recurring.averageMonthlyExpenses)}`}
        />
        <MetricCard
          label="Échéances dépassées"
          value={String(recurring.overdueCount)}
          hint={recurring.overdueCount > 0 ? "à vérifier" : "aucune"}
          color={
            recurring.overdueCount > 0
              ? "hsl(var(--destructive))"
              : "hsl(var(--foreground))"
          }
        />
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
            {recurring.analyzedExpenses} dépenses · {recurring.monthsAnalysed} mois analysés
          </span>
        </div>

        {recurring.observations.length === 0 ? (
          <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            Aucune observation particulière sur vos charges récurrentes.
          </p>
        ) : (
          <ul className="space-y-2">
            {recurring.observations.map((observation) => {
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

      {recurring.items.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
        >
          <RefreshCw size={24} className="mx-auto" style={{ color: "hsl(var(--success))" }} />
          <p className="mt-3 font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            Aucune dépense récurrente détectée
          </p>
          <p className="text-sm mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            Il faut au moins 4 occurrences régulières avec un libellé et un montant proches pour confirmer une récurrence.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock size={18} style={{ color: "hsl(var(--primary))" }} />
            <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
              Récurrences détectées
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {recurring.items.map((item) => (
              <RecurringCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}

      <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        {recurring.explanation}
      </p>
    </div>
  );
}
