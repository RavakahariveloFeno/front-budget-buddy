import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, type LucideIcon } from "lucide-react";
import type {
  ComparativeGrowthStatus,
  ComparativeProfitabilityTrend,
  ComparativeRecommendationPriority,
  ComparativeRiskLevel,
} from "@/api/intelligenceApi";
import { formatCurrency } from "@/data/staticData";
import { CATEGORY_FALLBACK_COLORS } from "@/components/intelligence/chartTheme";

export const ACTIVITY_COLORS = [
  ...CATEGORY_FALLBACK_COLORS,
  "hsl(24,90%,58%)",
  "hsl(296,60%,62%)",
  "hsl(90,55%,50%)",
  "hsl(200,30%,60%)",
];

export function activityColor(index: number): string {
  return ACTIVITY_COLORS[index % ACTIVITY_COLORS.length];
}

export const AXIS_TICK = { fill: "hsl(217,14%,55%)", fontSize: 11 };
export const GRID_STROKE = "hsl(224,22%,18%)";

export function formatPct(value: number | null | undefined, signed = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const text = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value);
  return `${signed && value > 0 ? "+" : ""}${text} %`;
}

export function formatPts(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const text = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value);
  return `${value > 0 ? "+" : ""}${text} pts`;
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return formatCurrency(Math.round(value));
}

export function formatAxis(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${Math.round(value / 100_000) / 10}M`;
  if (abs >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

export function signColor(value: number | null | undefined): string {
  if (value === null || value === undefined || value === 0) return "hsl(var(--foreground))";
  return value > 0 ? "hsl(var(--success))" : "hsl(var(--destructive))";
}

type Tone = "success" | "warning" | "destructive" | "info" | "muted" | "primary" | "purple";

export function toneStyle(tone: Tone) {
  if (tone === "muted") {
    return { color: "hsl(var(--muted-foreground))", background: "hsl(var(--secondary))" };
  }
  return { color: `hsl(var(--${tone}))`, background: `hsl(var(--${tone}-dim))` };
}

export function Pill({ tone, children, icon: Icon }: { tone: Tone; children: ReactNode; icon?: LucideIcon }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={toneStyle(tone)}
    >
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export const RISK_META: Record<ComparativeRiskLevel, { label: string; tone: Tone }> = {
  LOW: { label: "Risque faible", tone: "success" },
  MODERATE: { label: "Risque modéré", tone: "warning" },
  HIGH: { label: "Risque élevé", tone: "destructive" },
  INSUFFICIENT: { label: "Données insuffisantes", tone: "muted" },
};

export function RiskBadge({ level }: { level: ComparativeRiskLevel }) {
  const meta = RISK_META[level];
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}

export const GROWTH_META: Record<ComparativeGrowthStatus, { label: string; tone: Tone }> = {
  GROWTH: { label: "En croissance", tone: "success" },
  STAGNATION: { label: "Stagnation", tone: "info" },
  DECLINE: { label: "En déclin", tone: "destructive" },
  NEW: { label: "Nouveaux revenus", tone: "purple" },
  NOT_APPLICABLE: { label: "Sans revenus", tone: "muted" },
  INSUFFICIENT: { label: "Données insuffisantes", tone: "muted" },
};

export function GrowthBadge({ status }: { status: ComparativeGrowthStatus }) {
  const meta = GROWTH_META[status];
  return <Pill tone={meta.tone}>{meta.label}</Pill>;
}

export const TREND_META: Record<ComparativeProfitabilityTrend, { label: string; tone: Tone }> = {
  IMPROVING: { label: "En amélioration", tone: "success" },
  STABLE: { label: "Stable", tone: "info" },
  DEGRADING: { label: "En dégradation", tone: "destructive" },
};

export const PRIORITY_META: Record<ComparativeRecommendationPriority, { label: string; tone: Tone }> = {
  HIGH: { label: "Priorité haute", tone: "destructive" },
  MEDIUM: { label: "Priorité moyenne", tone: "warning" },
  LOW: { label: "Priorité basse", tone: "info" },
};

export function scoreTone(score: number | null): Tone {
  if (score === null) return "muted";
  if (score >= 70) return "success";
  if (score >= 45) return "warning";
  return "destructive";
}

export function ScoreBar({ score, label }: { score: number | null; label?: string }) {
  const tone = scoreTone(score);
  return (
    <div>
      {label && (
        <div className="flex items-center justify-between text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          <span>{label}</span>
          <span style={{ color: "hsl(var(--foreground))" }}>{score === null ? "n/c" : `${score}/100`}</span>
        </div>
      )}
      <div className="mt-1.5 h-1.5 rounded-full" style={{ background: "hsl(var(--border))" }}>
        {score !== null && (
          <div
            className="h-1.5 rounded-full transition-all"
            style={{ width: `${Math.min(100, Math.max(0, score))}%`, background: toneStyle(tone).color }}
          />
        )}
      </div>
    </div>
  );
}

export function ScoreCircle({ score, size = 56 }: { score: number | null; size?: number }) {
  const radius = size / 2 - 5;
  const circumference = 2 * Math.PI * radius;
  const color = toneStyle(scoreTone(score)).color;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth={5} />
        {score !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
          />
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-sm font-display font-bold"
        style={{ color: score === null ? "hsl(var(--muted-foreground))" : color }}
      >
        {score === null ? "n/c" : score}
      </span>
    </div>
  );
}

export function SectionCard({
  title,
  icon: Icon,
  aside,
  children,
  className = "",
}: {
  title: string;
  icon?: LucideIcon;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`stat-card space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={18} style={{ color: "hsl(var(--primary))" }} />}
          <p className="font-display font-semibold" style={{ color: "hsl(var(--foreground))" }}>
            {title}
          </p>
        </div>
        {aside}
      </div>
      {children}
    </div>
  );
}

export function KpiTile({
  label,
  value,
  hint,
  valueColor,
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  valueColor?: string;
}) {
  return (
    <div className="rounded-xl p-3" style={{ background: "hsl(var(--secondary))" }}>
      <p className="text-[11px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
        {label}
      </p>
      <p className="mt-1 text-base font-display font-semibold" style={{ color: valueColor ?? "hsl(var(--foreground))" }}>
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function MutedText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-xs ${className}`} style={{ color: "hsl(var(--muted-foreground))" }}>
      {children}
    </p>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <div
      className="rounded-xl border border-dashed p-4 text-sm"
      style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tableau triable
// ---------------------------------------------------------------------------

export interface SortableColumn<T> {
  key: string;
  label: string;
  align?: "left" | "right";
  /** Valeur de tri ; null est toujours placé en fin de liste. */
  sortValue?: (row: T) => number | string | null;
  render: (row: T) => ReactNode;
}

export function SortableTable<T extends { id: string }>({
  rows,
  columns,
  initialSort,
  emptyMessage = "Aucune donnée.",
}: {
  rows: T[];
  columns: SortableColumn<T>[];
  initialSort?: { key: string; direction: "asc" | "desc" };
  emptyMessage?: string;
}) {
  const [sort, setSort] = useState(initialSort ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column?.sortValue) return rows;
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = column.sortValue!(a);
      const vb = column.sortValue!(b);
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      if (typeof va === "string" || typeof vb === "string") {
        return String(va).localeCompare(String(vb), "fr") * factor;
      }
      return (va - vb) * factor;
    });
  }, [rows, columns, sort]);

  const toggle = (key: string) => {
    setSort((current) =>
      current?.key === key
        ? { key, direction: current.direction === "desc" ? "asc" : "desc" }
        : { key, direction: "desc" },
    );
  };

  if (rows.length === 0) return <EmptyHint>{emptyMessage}</EmptyHint>;

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "hsl(var(--border))" }}>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ background: "hsl(var(--secondary))" }}>
            {columns.map((column) => {
              const active = sort?.key === column.key;
              const SortIcon = !active ? ArrowUpDown : sort?.direction === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2 text-[11px] font-medium uppercase tracking-wide ${
                    column.align === "right" ? "text-right" : "text-left"
                  }`}
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggle(column.key)}
                      className={`inline-flex items-center gap-1 hover:opacity-80 ${
                        column.align === "right" ? "flex-row-reverse" : ""
                      }`}
                      style={{ color: active ? "hsl(var(--primary))" : undefined }}
                    >
                      {column.label}
                      <SortIcon size={12} />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="border-t" style={{ borderColor: "hsl(var(--border))" }}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2 ${column.align === "right" ? "text-right" : "text-left"}`}
                  style={{ color: "hsl(var(--foreground))" }}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
