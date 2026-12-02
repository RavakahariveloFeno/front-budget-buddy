import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  CalendarRange,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  Scale,
  ShieldAlert,
  Users,
} from "lucide-react";
import { getCurrentUser, getCurrentUserId } from "@/api/authApi";
import {
  getIntelligenceComparative,
  type ComparativePeriodAnchor,
  type ComparativePeriodParams,
  type ComparativePeriodType,
} from "@/api/intelligenceApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PanelError, PanelInsufficientData, PanelLoading } from "@/components/intelligence/PanelStates";
import OverviewSection from "./OverviewSection";
import PerformanceSection from "./PerformanceSection";
import ProfitabilitySection from "./ProfitabilitySection";
import RecommendationsSection from "./RecommendationsSection";
import ResourcesSection from "./ResourcesSection";
import RisksSection from "./RisksSection";
import { MutedText, activityColor } from "./shared";

const PERIOD_LABELS: Record<ComparativePeriodType, string> = {
  MONTH: "Mois",
  QUARTER: "Trimestre",
  SEMESTER: "Semestre",
  YEAR: "Année",
  CUSTOM: "Période personnalisée",
};

const TAB_CLASS =
  "gap-2 whitespace-nowrap px-3 py-1.5 text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary";

function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

interface Props {
  unreadIds: string[];
  onAlertsViewed: (ids: string[]) => void;
}

export default function ComparativePanel({ unreadIds, onAlertsViewed }: Props) {
  const currentUserId = getCurrentUserId();
  const profileId = getCurrentUser()?.profileId ?? "owner";
  const today = new Date();
  const [periodType, setPeriodType] = useState<ComparativePeriodType>("MONTH");
  const [anchor, setAnchor] = useState<ComparativePeriodAnchor>("PREVIOUS");
  const [customDraft, setCustomDraft] = useState({
    from: isoDay(new Date(today.getFullYear(), today.getMonth() - 2, 1)),
    to: isoDay(today),
  });
  const [customApplied, setCustomApplied] = useState(customDraft);
  const [section, setSection] = useState("overview");

  const params: ComparativePeriodParams = useMemo(
    () =>
      periodType === "CUSTOM"
        ? { period: "CUSTOM", anchor: "PREVIOUS", from: customApplied.from, to: customApplied.to }
        : { period: periodType, anchor },
    [periodType, anchor, customApplied],
  );

  const comparativeQuery = useQuery({
    queryKey: ["pilgo-intelligence", "comparative", currentUserId, profileId, params],
    queryFn: () => getIntelligenceComparative(params),
    enabled: Boolean(currentUserId),
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });

  const data = comparativeQuery.data;
  const colorById = useMemo(
    () => new Map((data?.activities ?? []).map((activity, index) => [activity.id, activityColor(index)])),
    [data?.activities],
  );
  const unreadSet = useMemo(() => new Set(unreadIds), [unreadIds]);
  const customInvalid = !customDraft.from || !customDraft.to || customDraft.from > customDraft.to;

  const periodBar = (
    <div className="stat-card flex flex-wrap items-center gap-3">
      <CalendarRange size={18} style={{ color: "hsl(var(--primary))" }} />
      <Select value={periodType} onValueChange={(value) => setPeriodType(value as ComparativePeriodType)}>
        <SelectTrigger className="h-9 w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(PERIOD_LABELS) as ComparativePeriodType[]).map((key) => (
            <SelectItem key={key} value={key}>
              {PERIOD_LABELS[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {periodType === "CUSTOM" ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            className="h-9 w-40"
            value={customDraft.from}
            max={customDraft.to}
            onChange={(event) => setCustomDraft((current) => ({ ...current, from: event.target.value }))}
          />
          <span className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            au
          </span>
          <Input
            type="date"
            className="h-9 w-40"
            value={customDraft.to}
            min={customDraft.from}
            onChange={(event) => setCustomDraft((current) => ({ ...current, to: event.target.value }))}
          />
          <Button size="sm" className="h-9" disabled={customInvalid} onClick={() => setCustomApplied(customDraft)}>
            Appliquer
          </Button>
        </div>
      ) : (
        <ToggleGroup
          type="single"
          size="sm"
          value={anchor}
          onValueChange={(value) => value && setAnchor(value as ComparativePeriodAnchor)}
        >
          <ToggleGroupItem value="PREVIOUS" className="text-xs">
            Dernière période complète
          </ToggleGroupItem>
          <ToggleGroupItem value="CURRENT" className="text-xs">
            Période en cours
          </ToggleGroupItem>
        </ToggleGroup>
      )}
      {data?.period && (
        <MutedText className="ml-auto">
          {data.period.label} · comparé à {data.period.previousLabel}
          {comparativeQuery.isFetching && " · actualisation…"}
        </MutedText>
      )}
    </div>
  );

  const scopeBanner = (
    <div
      className="flex items-start gap-2 rounded-xl border px-4 py-3 text-xs"
      style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}
    >
      <Users size={14} className="mt-0.5 flex-shrink-0" style={{ color: "hsl(var(--info))" }} />
      <span>
        Cette analyse porte toujours sur <strong style={{ color: "hsl(var(--foreground))" }}>toutes vos activités</strong>{" "}
        {data?.scopeLimited ? "autorisées pour votre profil " : ""}
        simultanément : le filtre d’activité de l’application ne s’y applique pas. Montants en MGA.
      </span>
    </div>
  );

  let body: ReactNode;
  if (comparativeQuery.isLoading) {
    body = <PanelLoading message="Analyse comparative de vos activités…" />;
  } else if (comparativeQuery.isError || !data) {
    body = (
      <PanelError
        message={
          (comparativeQuery.error as Error | null)?.message ||
          "Impossible de comparer vos activités pour le moment."
        }
        onRetry={() => void comparativeQuery.refetch()}
      />
    );
  } else if (!data.available || !data.portfolio) {
    body = (
      <PanelInsufficientData
        title="Analyse comparative indisponible"
        explanation={data.explanation ?? "Aucune donnée disponible."}
        observedMonths={0}
        minimumMonths={1}
        progressLabel="Activités analysables"
        progressDetail="0"
        footer="L’analyse s’appuie uniquement sur les revenus et dépenses réellement enregistrés dans vos activités."
      />
    );
  } else if (!data.hasData) {
    body = (
      <PanelInsufficientData
        title="Aucune donnée sur cette période"
        explanation={data.explanation ?? "Aucun revenu ni dépense sur la période sélectionnée."}
        observedMonths={0}
        minimumMonths={1}
        progressLabel="Activités avec des flux"
        progressDetail={`0 / ${data.portfolio.activityCount}`}
        footer="Choisissez une autre période ou enregistrez les revenus et dépenses de vos activités."
      />
    );
  } else {
    const alertBadge = unreadIds.length;
    body = (
      <Tabs value={section} onValueChange={setSection} className="space-y-5">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border bg-secondary p-1">
          <TabsTrigger value="overview" className={TAB_CLASS}>
            <LayoutDashboard size={14} />
            Vue comparative
          </TabsTrigger>
          <TabsTrigger value="profitability" className={TAB_CLASS}>
            <Award size={14} />
            Rentabilité
          </TabsTrigger>
          <TabsTrigger value="performance" className={TAB_CLASS}>
            <Gauge size={14} />
            Performance
          </TabsTrigger>
          <TabsTrigger value="risks" className={TAB_CLASS}>
            <ShieldAlert size={14} />
            Risques
          </TabsTrigger>
          <TabsTrigger value="resources" className={TAB_CLASS}>
            <Scale size={14} />
            Ressources
          </TabsTrigger>
          <TabsTrigger value="recommendations" className={TAB_CLASS}>
            <Lightbulb size={14} />
            Recommandations
            {alertBadge > 0 && (
              <span
                className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none"
                style={{ background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }}
              >
                {alertBadge > 99 ? "99+" : alertBadge}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewSection data={data} colorById={colorById} />
        </TabsContent>
        <TabsContent value="profitability">
          <ProfitabilitySection data={data} colorById={colorById} />
        </TabsContent>
        <TabsContent value="performance">
          <PerformanceSection data={data} colorById={colorById} />
        </TabsContent>
        <TabsContent value="risks">
          <RisksSection data={data} colorById={colorById} />
        </TabsContent>
        <TabsContent value="resources">
          <ResourcesSection data={data} params={params} colorById={colorById} />
        </TabsContent>
        <TabsContent value="recommendations">
          <RecommendationsSection data={data} unreadIds={unreadSet} onViewed={onAlertsViewed} />
        </TabsContent>
      </Tabs>
    );
  }

  return (
    <div className="space-y-5">
      {scopeBanner}
      {periodBar}
      {body}
    </div>
  );
}
