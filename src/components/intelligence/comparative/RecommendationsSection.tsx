import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, Lightbulb, Rocket } from "lucide-react";
import type {
  ComparativeRecommendation,
  ComparativeRecommendationKind,
  IntelligenceComparative,
} from "@/api/intelligenceApi";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EmptyHint, MutedText, PRIORITY_META, Pill, SectionCard, toneStyle } from "./shared";

interface Props {
  data: IntelligenceComparative;
  /** Identifiants d'alertes encore non lues (notifications internes). */
  unreadIds: Set<string>;
  onViewed: (ids: string[]) => void;
}

const KIND_META: Record<
  ComparativeRecommendationKind,
  { label: string; icon: typeof AlertTriangle; tone: "destructive" | "success" | "info" }
> = {
  ALERT: { label: "Alerte", icon: AlertTriangle, tone: "destructive" },
  OPPORTUNITY: { label: "Opportunité", icon: Rocket, tone: "success" },
  INFO: { label: "Information", icon: Lightbulb, tone: "info" },
};

type Filter = "ALL" | ComparativeRecommendationKind;

function RecommendationCard({ item, isNew }: { item: ComparativeRecommendation; isNew: boolean }) {
  const kind = KIND_META[item.kind];
  const priority = PRIORITY_META[item.priority];
  const Icon = kind.icon;
  const style = toneStyle(kind.tone);
  return (
    <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: "hsl(var(--border))", background: "hsl(var(--card))" }}>
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl" style={style}>
          <Icon size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium" style={{ color: "hsl(var(--foreground))" }}>
              {item.title}
            </p>
            {isNew && <Pill tone="destructive">Nouveau</Pill>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Pill tone={priority.tone}>{priority.label}</Pill>
            <Pill tone={kind.tone}>{kind.label}</Pill>
            {item.activityName && <Pill tone="muted">{item.activityName}</Pill>}
          </div>
          <p className="mt-2 text-sm" style={{ color: "hsl(var(--foreground))" }}>
            {item.description}
          </p>
        </div>
      </div>
      {item.indicators.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {item.indicators.map((indicator) => (
            <div key={indicator.label} className="rounded-lg px-2.5 py-1.5" style={{ background: "hsl(var(--secondary))" }}>
              <p className="text-[10px] uppercase tracking-wide" style={{ color: "hsl(var(--muted-foreground))" }}>
                {indicator.label}
              </p>
              <p className="text-xs font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                {indicator.value}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 rounded-lg p-2.5 text-xs" style={{ background: "hsl(var(--primary-dim))", color: "hsl(var(--foreground))" }}>
        <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0" style={{ color: "hsl(var(--primary))" }} />
        <span>
          <span className="font-medium">Action suggérée : </span>
          {item.action}
        </span>
      </div>
    </div>
  );
}

export default function RecommendationsSection({ data, unreadIds, onViewed }: Props) {
  const [filter, setFilter] = useState<Filter>("ALL");
  // Fige la liste des « nouveautés » au moment de l'ouverture pour que le badge
  // reste visible pendant la consultation, puis marque les alertes comme lues.
  const [newIds] = useState(() => new Set(unreadIds));

  useEffect(() => {
    onViewed([...unreadIds, ...data.alertIds]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.alertIds]);

  const items = useMemo(
    () => data.recommendations.filter((item) => filter === "ALL" || item.kind === filter),
    [data.recommendations, filter],
  );
  const counts = useMemo(
    () => ({
      HIGH: data.recommendations.filter((item) => item.priority === "HIGH").length,
      MEDIUM: data.recommendations.filter((item) => item.priority === "MEDIUM").length,
      LOW: data.recommendations.filter((item) => item.priority === "LOW").length,
    }),
    [data.recommendations],
  );

  return (
    <div className="space-y-5">
      <SectionCard
        title="Diagnostic et recommandations stratégiques"
        icon={Lightbulb}
        aside={
          <ToggleGroup type="single" size="sm" value={filter} onValueChange={(value) => value && setFilter(value as Filter)}>
            <ToggleGroupItem value="ALL" className="text-xs">
              Toutes ({data.recommendations.length})
            </ToggleGroupItem>
            <ToggleGroupItem value="ALERT" className="text-xs">
              Alertes
            </ToggleGroupItem>
            <ToggleGroupItem value="OPPORTUNITY" className="text-xs">
              Opportunités
            </ToggleGroupItem>
            <ToggleGroupItem value="INFO" className="text-xs">
              Informations
            </ToggleGroupItem>
          </ToggleGroup>
        }
      >
        <div className="flex flex-wrap gap-2">
          <Pill tone="destructive">{counts.HIGH} priorité haute</Pill>
          <Pill tone="warning">{counts.MEDIUM} priorité moyenne</Pill>
          <Pill tone="info">{counts.LOW} priorité basse</Pill>
        </div>
        <MutedText>
          Recommandations générées par des règles appliquées à vos données réelles (sans service d’IA externe). Chacune
          cite les indicateurs qui la justifient.
        </MutedText>
        {items.length === 0 ? (
          <EmptyHint>
            {data.recommendations.length === 0
              ? "Aucune recommandation : aucun signal particulier n’a été détecté sur la période."
              : "Aucune recommandation dans cette catégorie."}
          </EmptyHint>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {items.map((item) => (
              <RecommendationCard key={item.id} item={item} isNew={newIds.has(item.id)} />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Méthode et fiabilité des calculs" icon={BookOpen}>
        <ul className="space-y-1.5 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {data.dataNotes.map((note) => (
            <li key={note}>• {note}</li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
