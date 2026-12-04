import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Layers, LayoutList } from "lucide-react";
import type { Activity } from "@/data/staticData";

/** Couleurs stables par position, pour repérer chaque activité d'un coup d'œil. */
const ACTIVITY_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--info))",
  "hsl(var(--warning))",
  "hsl(var(--success))",
  "hsl(280 65% 62%)",
  "hsl(190 70% 48%)",
  "hsl(330 70% 60%)",
  "hsl(25 85% 55%)",
];

function activityColor(index: number): string {
  return ACTIVITY_COLORS[index % ACTIVITY_COLORS.length];
}

interface ActivityScopeSwitcherProps {
  activities: Activity[];
  activeActivityId: string;
  onChange: (activityId: string) => void;
  /** Titre court de la barre. */
  label?: string;
  /** Précision affichée sur grand écran. */
  hint?: string;
  /** Nombre d'alertes non lues, par activité. */
  alertCounts?: Record<string, number>;
  /**
   * Option ajoutée en fin de barre (ex. « Toutes » pour le calendrier).
   * Sélectionnée quand activeActivityId vaut son id.
   */
  trailingOption?: { id: string; label: string; title?: string };
}

/**
 * Barre compacte de navigation entre activités, affichée quand « Toutes les
 * activités » est sélectionné dans le header : une activité affichée à la fois,
 * sans modifier le filtre du header.
 */
export default function ActivityScopeSwitcher({
  activities,
  activeActivityId,
  onChange,
  label = "Analyse par activité",
  hint = "chaque activité est analysée séparément",
  alertCounts = {},
  trailingOption,
}: ActivityScopeSwitcherProps) {
  const activeRef = useRef<HTMLButtonElement>(null);
  const entryIds = [...activities.map((activity) => activity.id), ...(trailingOption ? [trailingOption.id] : [])];
  const activeIndex = Math.max(0, entryIds.indexOf(activeActivityId));
  const total = entryIds.length;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [activeActivityId]);

  const goTo = (offset: number) => {
    if (total === 0) return;
    onChange(entryIds[(activeIndex + offset + total) % total]);
  };

  return (
    <div
      className="rounded-xl border px-3 py-2.5"
      style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
        <div
          className="flex items-center gap-2 text-xs flex-shrink-0"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          <Layers size={14} style={{ color: "hsl(var(--primary))" }} />
          <span>
            {label}
            {hint && <span className="hidden lg:inline">{` · ${hint}`}</span>}
          </span>
        </div>

        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div
            role="tablist"
            aria-label={label}
            className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto py-0.5"
            style={{ scrollbarWidth: "none" }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                goTo(1);
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                goTo(-1);
              }
            }}
          >
            {activities.map((activity, index) => {
              const active = activity.id === activeActivityId;
              const count = alertCounts[activity.id] ?? 0;
              return (
                <button
                  key={activity.id}
                  ref={active ? activeRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  title={activity.name}
                  onClick={() => onChange(activity.id)}
                  className="inline-flex max-w-[14rem] flex-shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? "hsl(var(--primary) / 0.6)" : "hsl(var(--border))",
                    background: active ? "hsl(var(--primary) / 0.15)" : "transparent",
                    color: active ? "hsl(var(--primary))" : "hsl(var(--foreground))",
                  }}
                >
                  <span
                    className="h-2 w-2 flex-shrink-0 rounded-full"
                    style={{ background: activityColor(index) }}
                  />
                  <span className="truncate">{activity.name}</span>
                  {count > 0 && (
                    <span
                      className="inline-flex min-w-4 items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-semibold leading-none"
                      style={{
                        background: "hsl(var(--destructive))",
                        color: "hsl(var(--destructive-foreground))",
                      }}
                      aria-label={`${count} alerte(s) non lue(s)`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </button>
              );
            })}
            {trailingOption && (() => {
              const active = trailingOption.id === activeActivityId;
              return (
                <button
                  ref={active ? activeRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  title={trailingOption.title ?? trailingOption.label}
                  onClick={() => onChange(trailingOption.id)}
                  className="inline-flex flex-shrink-0 items-center gap-2 rounded-full border border-dashed px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? "hsl(var(--primary) / 0.6)" : "hsl(var(--border))",
                    background: active ? "hsl(var(--primary) / 0.15)" : "transparent",
                    color: active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  }}
                >
                  <LayoutList size={13} className="flex-shrink-0" />
                  {trailingOption.label}
                </button>
              );
            })()}
          </div>

          {total > 1 && (
            <div className="flex flex-shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => goTo(-1)}
                className="rounded-md p-1 transition-colors hover:bg-secondary"
                style={{ color: "hsl(var(--muted-foreground))" }}
                aria-label="Activité précédente"
              >
                <ChevronLeft size={15} />
              </button>
              <span
                className="min-w-[2.5rem] text-center text-[11px] tabular-nums"
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                {activeIndex + 1} / {total}
              </span>
              <button
                type="button"
                onClick={() => goTo(1)}
                className="rounded-md p-1 transition-colors hover:bg-secondary"
                style={{ color: "hsl(var(--muted-foreground))" }}
                aria-label="Activité suivante"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
