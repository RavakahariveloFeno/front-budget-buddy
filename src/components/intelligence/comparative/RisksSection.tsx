import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle, PieChart as PieIcon, ShieldAlert, ShieldCheck } from "lucide-react";
import type { ComparativeRiskFactor, IntelligenceComparative } from "@/api/intelligenceApi";
import { CHART_TOOLTIP_STYLE } from "@/components/intelligence/chartTheme";
import {
  EmptyHint,
  KpiTile,
  MutedText,
  RISK_META,
  RiskBadge,
  SectionCard,
  formatMoney,
  formatPct,
  toneStyle,
} from "./shared";

interface Props {
  data: IntelligenceComparative;
  colorById: Map<string, string>;
}

function FactorList({ factors }: { factors: ComparativeRiskFactor[] }) {
  if (factors.length === 0) return null;
  return (
    <ul className="space-y-2">
      {factors.map((factor) => {
        const style = toneStyle(factor.severity === "HIGH" ? "destructive" : "warning");
        return (
          <li key={factor.key} className="flex items-start gap-2 rounded-lg p-2.5" style={{ background: style.background }}>
            <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" style={{ color: style.color }} />
            <div>
              <p className="text-xs font-medium" style={{ color: style.color }}>
                {factor.label} · {factor.severity === "HIGH" ? "élevé" : "modéré"}
              </p>
              <p className="text-xs" style={{ color: "hsl(var(--foreground))" }}>
                {factor.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function RisksSection({ data, colorById }: Props) {
  const risks = data.risks!;
  const concentration = risks.concentration;
  const incomeSlices = data.activities
    .filter((activity) => activity.income > 0)
    .map((activity) => ({ id: activity.id, name: activity.name, value: activity.shares.income ?? 0 }));

  const sortedActivities = [...data.activities].sort((a, b) => {
    const order = { HIGH: 0, MODERATE: 1, LOW: 2, INSUFFICIENT: 3 } as const;
    return order[a.risk.level] - order[b.risk.level] || b.risk.points - a.risk.points;
  });

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard
          title="Risque global du portefeuille"
          icon={risks.level === "LOW" ? ShieldCheck : ShieldAlert}
          aside={<RiskBadge level={risks.level} />}
          className="xl:col-span-2"
        >
          <p className="text-sm" style={{ color: "hsl(var(--foreground))" }}>
            {risks.justification}
          </p>
          <FactorList factors={risks.factors} />
          <div className="grid gap-3 sm:grid-cols-4">
            {(["HIGH", "MODERATE", "LOW", "INSUFFICIENT"] as const).map((level) => (
              <KpiTile
                key={level}
                label={RISK_META[level].label}
                value={String(risks.riskDistribution[level])}
                valueColor={toneStyle(RISK_META[level].tone).color}
                hint="activité(s)"
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Dépendance financière" icon={PieIcon}>
          {incomeSlices.length === 0 ? (
            <EmptyHint>Aucun revenu sur la période : concentration non calculable.</EmptyHint>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={incomeSlices} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                    {incomeSlices.map((slice) => (
                      <Cell key={slice.id} fill={colorById.get(slice.id)} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(value: number, name: string) => [formatPct(value), name]} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="space-y-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                <li>
                  Première source :{" "}
                  <span style={{ color: "hsl(var(--foreground))" }}>
                    {concentration.topActivityName} ({formatPct(concentration.topShare)})
                  </span>
                </li>
                <li>
                  Indice de concentration (HHI) :{" "}
                  <span style={{ color: "hsl(var(--foreground))" }}>{formatPct(concentration.hhi)}</span>
                </li>
                <li>
                  Sources de revenus : <span style={{ color: "hsl(var(--foreground))" }}>{concentration.incomeSourceCount}</span>
                </li>
              </ul>
              <MutedText>
                Dépendance modérée au-delà de 60 % des revenus sur une seule activité, élevée au-delà de 80 %. Un HHI
                proche de 100 % signifie une source unique.
              </MutedText>
            </>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Risque par activité" icon={ShieldAlert}>
        <div className="grid gap-3 lg:grid-cols-2">
          {sortedActivities.map((activity) => (
            <div key={activity.id} className="space-y-3 rounded-xl border p-4" style={{ borderColor: "hsl(var(--border))" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorById.get(activity.id) }} />
                  <p className="font-medium" style={{ color: "hsl(var(--foreground))" }}>
                    {activity.name}
                  </p>
                </div>
                <RiskBadge level={activity.risk.level} />
              </div>
              <MutedText>{activity.risk.justification}</MutedText>
              <FactorList factors={activity.risk.factors} />
              {(activity.loans.borrowedOutstanding > 0 || activity.loans.lentOutstanding > 0) && (
                <MutedText>
                  Emprunts restant dus : {formatMoney(activity.loans.borrowedOutstanding)} · Prêts accordés à percevoir :{" "}
                  {formatMoney(activity.loans.lentOutstanding)}
                </MutedText>
              )}
            </div>
          ))}
        </div>
        <MutedText>
          Niveau élevé : au moins un facteur élevé ou trois facteurs modérés. Aucun risque n’est déclaré lorsque les
          données sont insuffisantes.
        </MutedText>
      </SectionCard>
    </div>
  );
}
