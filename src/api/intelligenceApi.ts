import { buildAuthHeaders } from './authApi';

const API_URL = `${import.meta.env.VITE_API_URL}/pilgo-intelligence`;

export interface IntelligenceBudgetSimulationConfiguration {
  durationMonths: number;
  monthlyIncomeAdjustment: number;
  monthlyExpenseAdjustment: number;
  categoryAdjustments: Array<{ categoryId: string | null; monthlyDelta: number }>;
  oneTimeIncome: number;
  oneTimeExpense: number;
  monthlyCommitmentAddition: number;
  oneTimeCommitment: number;
  monthlySavingsAllocation: number | null;
}

export interface IntelligenceBudgetSimulationReference {
  periodStart: string;
  periodEnd: string;
  historyMonths: number;
  incomeTransactionCount: number;
  expenseTransactionCount: number;
  hasFinancialData: boolean;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyCommitments: number;
  monthlyMargin: number;
  savingsRate: number | null;
  estimatedSavingCapacity: number;
  categories: Array<{
    categoryId: string | null;
    categoryName: string;
    color: string | null;
    monthlyAmount: number;
    transactionCount: number;
  }>;
  engagements: {
    monthlyRepayment: number;
    activeBorrowedCount: number;
    outstandingBorrowed: number;
  };
}

export interface IntelligenceBudgetSimulationMonth {
  index: number;
  label: string;
  income: number;
  expenses: number;
  commitments: number;
  margin: number;
  savingsAllocation: number;
  remainingAfterSavings: number;
  cumulativeSavings: number;
}

export interface IntelligenceBudgetSimulationResult {
  name: string;
  durationMonths: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyCommitments: number;
  monthlyMargin: number;
  savingsRate: number | null;
  monthlySavingsAllocation: number;
  projectedSavings: number;
  remainingAfterSavings: number;
  categories: Array<{
    categoryId: string | null;
    categoryName: string;
    referenceMonthlyAmount: number;
    simulatedMonthlyAmount: number;
  }>;  difference: {
    income: number;
    expenses: number;
    commitments: number;
    margin: number;
    savingsRate: number | null;
    savingsCapacity: number;
  };
  monthlySeries: IntelligenceBudgetSimulationMonth[];
  observations: string[];
}

export interface IntelligenceBudgetSimulationScenario {
  id: string;
  name: string;
  configuration: IntelligenceBudgetSimulationConfiguration;
  result: IntelligenceBudgetSimulationResult;
  createdAt: string;
  updatedAt: string;
}

export interface IntelligenceBudgetSimulationSnapshot {
  reference: IntelligenceBudgetSimulationReference;
  scenarios: IntelligenceBudgetSimulationScenario[];
}
export interface PilgoIntelligenceSettings {
  enabled: boolean;
}

export interface IntelligenceAnomaly {
  expenseId: string;
  amount: number;
  date: string;
  description: string | null;
  categoryName: string | null;
  activityName: string | null;
  activityId: string | null;
  state: 'SEEN' | 'RESOLVED' | null;
  needsAttention: boolean;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  method: 'IQR' | 'Z_SCORE';
  deviationRatio: number;
  baseline: {
    sampleCount: number;
    median: number;
    average: number;
    q1: number;
    q3: number;
    upperFence: number;
    zScore: number;
    scope: 'CATEGORY' | 'GLOBAL';
  };
}

export interface IntelligenceAnomaliesResult {
  items: IntelligenceAnomaly[];
  total: number;
  page: number;
  limit: number;
  attentionCount: number;
  minimumHistory: number;
}

export interface IntelligenceAnomalySummary {
  attentionCount: number;
}

export type ForecastTrend = "UP" | "DOWN" | "STABLE";
export type ForecastMethod = "AVERAGE" | "WEIGHTED_MOVING_AVERAGE" | "WMA_WITH_REGRESSION" | "TENSORFLOW_JS";
export type ForecastReliabilityLevel = "LOW" | "MEDIUM" | "HIGH";

export interface IntelligenceForecastPoint {
  key: string;
  label: string;
  actual: number | null;
  forecast: number | null;
  partial: boolean;
}

export interface IntelligenceForecastCategory {
  categoryId: string | null;
  categoryName: string;
  color: string | null;
  forecast: number;
  share: number;
  previousMonth: number;
  changePercent: number | null;
  baselineAverage: number;
  method: ForecastMethod;
  lowConfidence: boolean;
}

export interface IntelligenceForecastAlert {
  id: string;
  scope: "GLOBAL" | "CATEGORY";
  categoryId: string | null;
  label: string;
  message: string;
  level: "LOW" | "MEDIUM" | "HIGH";
}

export interface IntelligenceForecastReliability {
  score: number;
  level: ForecastReliabilityLevel;
  monthsWithData: number;
  volatility: number;
}

export interface IntelligenceForecast {
  enabled: boolean;
  hasEnoughData: boolean;
  minimumMonths: number;
  observedMonths: number;
  targetMonth: { key: string; label: string } | null;
  previousMonth: { key: string; label: string; total: number } | null;
  currentMonth: { key: string; label: string; total: number } | null;
  forecast: number | null;
  changeAmount: number | null;
  changePercent: number | null;
  trend: ForecastTrend;
  trendChangePercent: number | null;
  method: ForecastMethod | null;
  regressionRSquared: number | null;
  averageMonthly: number | null;
  weightedWindowMonths: number;
  historyMonths: number;
  reliability: IntelligenceForecastReliability | null;
  series: IntelligenceForecastPoint[];
  categories: IntelligenceForecastCategory[];
  alerts: IntelligenceForecastAlert[];
  alertCount: number;
  explanation: string;
}

export interface IntelligenceForecastSummary {
  alertCount: number;
  hasEnoughData: boolean;
  trend: ForecastTrend;
}

export type BehaviorRegularity = "REGULAR" | "OCCASIONAL" | "RARE";
export type BehaviorDirection = "UP" | "DOWN" | "STABLE" | "NEW" | "STOPPED";
export type BehaviorPeriodKey = "START" | "MIDDLE" | "END";
export type BehaviorObservationTone = "INFO" | "POSITIVE" | "WARNING";
export type BehaviorConcentrationLabel = "DIVERSIFIED" | "BALANCED" | "CONCENTRATED";

export interface IntelligenceBehaviorEvolution {
  direction: BehaviorDirection;
  changePercent: number | null;
  recentMonthlyAverage: number;
  previousMonthlyAverage: number;
}

export interface IntelligenceBehaviorCategory {
  categoryId: string | null;
  categoryName: string;
  color: string | null;
  total: number;
  share: number;
  transactionCount: number;
  averageAmount: number;
  monthlyFrequency: number;
  monthlyAverage: number;
  monthsWithActivity: number;
  regularity: BehaviorRegularity;
  evolution: IntelligenceBehaviorEvolution;
}

export interface IntelligenceBehaviorWeekday {
  index: number;
  label: string;
  total: number;
  averagePerDay: number;
  transactionCount: number;
  share: number;
}

export interface IntelligenceBehaviorPeriod {
  key: BehaviorPeriodKey;
  label: string;
  total: number;
  averagePerDay: number;
  transactionCount: number;
  share: number;
}

export interface IntelligenceBehaviorWeekendComparison {
  weekendAveragePerDay: number;
  weekdayAveragePerDay: number;
  weekendShare: number;
  differencePercent: number | null;
  weekendTransactionCount: number;
  weekdayTransactionCount: number;
}

export interface IntelligenceBehaviorObservation {
  id: string;
  tone: BehaviorObservationTone;
  scope: "CATEGORY" | "WEEKDAY" | "PERIOD" | "FREQUENCY" | "EVOLUTION";
  title: string;
  message: string;
}

export interface IntelligenceBehaviorMonthPoint {
  key: string;
  label: string;
  total: number;
}

export interface IntelligenceBehavior {
  enabled: boolean;
  hasEnoughData: boolean;
  minimumMonths: number;
  minimumTransactions: number;
  observedMonths: number;
  analysisMonths: number;
  transactionCount: number;
  periodStart: string | null;
  periodEnd: string | null;
  totalAmount: number;
  averageMonthlyAmount: number | null;
  categories: IntelligenceBehaviorCategory[];
  dominantCategory: IntelligenceBehaviorCategory | null;
  concentrationIndex: number | null;
  concentrationLabel: BehaviorConcentrationLabel | null;
  weekdays: IntelligenceBehaviorWeekday[];
  weekdayPeak: IntelligenceBehaviorWeekday | null;
  weekendVsWeekday: IntelligenceBehaviorWeekendComparison | null;
  periods: IntelligenceBehaviorPeriod[];
  periodPeak: IntelligenceBehaviorPeriod | null;
  monthlySeries: IntelligenceBehaviorMonthPoint[];
  evolutionWindowMonths: number;
  observations: IntelligenceBehaviorObservation[];
  attentionCount: number;
  explanation: string;
}

export interface IntelligenceBehaviorSummary {
  attentionCount: number;
  hasEnoughData: boolean;
  observationCount: number;
}

export type HealthLevel = "EXCELLENT" | "GOOD" | "FRAGILE" | "CRITICAL";
export type HealthIndicatorKey =
  | "RESERVE"
  | "SAVINGS"
  | "DEBT"
  | "BALANCE_EVOLUTION"
  | "INCOME_STABILITY"
  | "BUDGET";
export type HealthIndicatorStatus = "GOOD" | "WARNING" | "CRITICAL" | "NEUTRAL";
export type HealthIndicatorUnit = "PERCENT" | "MONTHS";

export interface IntelligenceHealthIndicator {
  key: HealthIndicatorKey;
  label: string;
  weight: number;
  available: boolean;
  score: number | null;
  status: HealthIndicatorStatus;
  value: number | null;
  unit?: HealthIndicatorUnit;
  note: string | null;
}

export interface IntelligenceHealthObservation {
  id: string;
  tone: "INFO" | "POSITIVE" | "WARNING";
  message: string;
}

export interface IntelligenceHealthRecommendation {
  id: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  message: string;
}

export interface IntelligenceHealthMonthPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
  net: number;
  cumulative: number;
}

export interface IntelligenceHealthBudgetItem {
  id: string;
  period: string;
  amount: number;
  spent: number;
  usageRatio: number | null;
  activityName: string | null;
  exceeded: boolean;
}

export interface IntelligenceFinancialHealth {
  enabled: boolean;
  hasEnoughData: boolean;
  monthsAnalysed: number;
  periodStart: string | null;
  periodEnd: string | null;
  score: number | null;
  level: HealthLevel | null;
  reliability: {
    score: number;
    level: "LOW" | "MEDIUM" | "HIGH";
    availableWeight: number;
  } | null;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  averageMonthlyIncome: number;
  averageMonthlyExpenses: number;
  savingsRate: number | null;
  expenseRatio: number | null;
  indicators: IntelligenceHealthIndicator[];
  monthlySeries: IntelligenceHealthMonthPoint[];
  debt: {
    monthlyRepayment: number;
    repaymentRatio: number | null;
    repaymentsRecorded: boolean;
    outstandingBorrowed: number;
    activeBorrowedCount: number;
    outstandingLent: number;
    activeLentCount: number;
  };
  income: {
    averageMonthly: number;
    volatility: number | null;
    recurringShare: number | null;
    monthsWithIncome: number;
  };
  budget: {
    budgetCount: number;
    averageUsageRatio: number | null;
    overBudgetCount: number;
    monthlyBudgeted: number;
    monthlySpent: number;
    items: IntelligenceHealthBudgetItem[];
  };
  strengths: string[];
  improvements: string[];
  observations: IntelligenceHealthObservation[];
  recommendations: IntelligenceHealthRecommendation[];
  attentionCount: number;
  explanation: string;
}

export interface IntelligenceHealthSummary {
  attentionCount: number;
  hasEnoughData: boolean;
  score: number | null;
  level: HealthLevel | null;
}

export type RecurringFrequency =
  | "WEEKLY"
  | "BIWEEKLY"
  | "MONTHLY"
  | "BIMONTHLY"
  | "QUARTERLY"
  | "CUSTOM";
export type RecurringAmountType = "FIXED" | "VARIABLE";
export type RecurringConfidenceLevel = "HIGH" | "MEDIUM" | "LOW";

export interface IntelligenceRecurringItem {
  id: string;
  label: string;
  categoryId: string | null;
  categoryName: string | null;
  color: string | null;
  activityName: string | null;
  averageAmount: number;
  lastAmount: number;
  amountType: RecurringAmountType;
  frequency: RecurringFrequency;
  frequencyLabel: string;
  intervalDays: number;
  occurrences: number;
  firstDate: string;
  lastDate: string;
  nextDate: string | null;
  overdueDays: number;
  monthlyEquivalent: number;
  regularity: number;
  confidence: number;
  confidenceLevel: RecurringConfidenceLevel;
}

export interface IntelligenceRecurringObservation {
  id: string;
  tone: "INFO" | "POSITIVE" | "WARNING";
  message: string;
}

export interface IntelligenceRecurringExpenses {
  enabled: boolean;
  hasEnoughData: boolean;
  monthsAnalysed: number;
  analyzedExpenses: number;
  periodStart: string | null;
  periodEnd: string | null;
  items: IntelligenceRecurringItem[];
  count: number;
  fixedCount: number;
  variableCount: number;
  overdueCount: number;
  totalMonthlyRecurring: number;
  fixedMonthlyTotal: number;
  variableMonthlyTotal: number;
  averageMonthlyExpenses: number;
  shareOfMonthlyExpenses: number | null;
  observations: IntelligenceRecurringObservation[];
  attentionCount: number;
  explanation: string;
}

export interface IntelligenceRecurringSummary {
  attentionCount: number;
  hasEnoughData: boolean;
  count: number;
  overdueCount: number;
  totalMonthlyRecurring: number;
}

export type SavingTrend = "UP" | "DOWN" | "STABLE" | "IRREGULAR";

export interface IntelligenceSavingMonth {
  key: string;
  label: string;
  income: number;
  expense: number;
  margin: number;
  savingRate: number | null;
  cumulativeMargin: number;
}

export interface IntelligenceSavingScenario {
  id: "PRUDENT" | "BASE" | "OPTIMISTIC";
  label: string;
  monthlyAmount: number;
}

export interface IntelligenceSavingObservation {
  id: string;
  tone: "INFO" | "POSITIVE" | "WARNING";
  message: string;
}

export interface IntelligenceSavingCapacity {
  enabled: boolean;
  hasEnoughData: boolean;
  monthsAnalysed: number;
  analyzedExpenses: number;
  periodStart: string | null;
  periodEnd: string | null;
  totalIncome: number;
  totalExpenses: number;
  averageMonthlyIncome: number;
  averageMonthlyExpenses: number;
  averageMargin: number;
  medianMargin: number;
  prudentMargin: number;
  marginTrend: SavingTrend;
  marginTrendPercent: number | null;
  savingsRate: number | null;
  savingsRateTrend: SavingTrend;
  monthlyCapacity: number;
  monthlyCapacityAfterCommitments: number;
  annualCapacity: number;
  prudenceBuffer: number;
  recurringMonthlyTotal: number;
  recurringCount: number;
  variableMonthlyExpenses: number;
  monthlyLoanRepayment: number;
  unusualExpenseMonths: Array<{
    key: string;
    label: string;
    amount: number;
    deviationPercent: number;
  }>;
  incomeStability: number;
  expenseStability: number;
  marginStability: number;
  reliability: { score: number; level: "LOW" | "MEDIUM" | "HIGH" } | null;
  monthlySeries: IntelligenceSavingMonth[];
  scenarios: IntelligenceSavingScenario[];
  observations: IntelligenceSavingObservation[];
  attentionCount: number;
  explanation: string;
}

export interface IntelligenceSavingSummary {
  attentionCount: number;
  hasEnoughData: boolean;
  monthlyCapacity: number;
  savingsRate: number | null;
}

async function readError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.message === 'string') return data.message;
  } catch {
    // Keep the HTTP status as a fallback.
  }
  return `HTTP ${response.status}`;
}

export async function getPilgoIntelligenceSettings(): Promise<PilgoIntelligenceSettings> {
  const response = await fetch(`${API_URL}/settings`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function setPilgoIntelligenceEnabled(
  enabled: boolean,
): Promise<PilgoIntelligenceSettings> {
  const response = await fetch(`${API_URL}/settings`, {
    method: 'PATCH',
    headers: buildAuthHeaders(true),
    body: JSON.stringify({ enabled }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

function activityQuery(activityId?: string): string {
  return activityId ? `?activityId=${encodeURIComponent(activityId)}` : '';
}

/** Nombre d'alertes par onglet d'analyse, pour une activité. */
export interface IntelligenceTabCounts {
  anomalies: number;
  forecast: number;
  behavior: number;
  health: number;
  recurring: number;
  saving: number;
}

export interface IntelligenceNotificationCounts {
  activities: Record<string, IntelligenceTabCounts>;
}

/** Compteurs de tous les onglets pour plusieurs activités, en une seule requête (badges). */
export async function getIntelligenceNotificationCounts(
  activityIds: string[],
): Promise<IntelligenceNotificationCounts> {
  const query = new URLSearchParams({ activityIds: activityIds.join(',') });
  const response = await fetch(`${API_URL}/notifications/counts?${query.toString()}`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceAnomalies(
  activityId?: string,
  page = 1,
  limit = 10,
): Promise<IntelligenceAnomaliesResult> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (activityId) query.set('activityId', activityId);

  const response = await fetch(API_URL + '/anomalies?' + query.toString(), {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}
export async function getIntelligenceAnomalySummary(
  activityId?: string,
): Promise<IntelligenceAnomalySummary> {
  const response = await fetch(
    `${API_URL}/anomalies/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function updateIntelligenceAnomalyState(
  expenseId: string,
  status: 'SEEN' | 'RESOLVED',
): Promise<void> {
  const response = await fetch(
    `${API_URL}/anomalies/${encodeURIComponent(expenseId)}/state`,
    {
      method: 'PATCH',
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ status }),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
}
export async function markAllIntelligenceAnomaliesAsSeen(
  activityId?: string,
): Promise<void> {
  const response = await fetch(
    API_URL + '/anomalies/seen' + activityQuery(activityId),
    {
      method: 'PATCH',
      headers: buildAuthHeaders(true),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
}

export async function getIntelligenceForecast(
  activityId?: string,
): Promise<IntelligenceForecast> {
  const response = await fetch(
    `${API_URL}/forecast${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceForecastSummary(
  activityId?: string,
): Promise<IntelligenceForecastSummary> {
  const response = await fetch(
    `${API_URL}/forecast/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceBehavior(
  activityId?: string,
): Promise<IntelligenceBehavior> {
  const response = await fetch(
    `${API_URL}/behavior${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceBehaviorSummary(
  activityId?: string,
): Promise<IntelligenceBehaviorSummary> {
  const response = await fetch(
    `${API_URL}/behavior/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceHealth(
  activityId?: string,
): Promise<IntelligenceFinancialHealth> {
  const response = await fetch(`${API_URL}/health${activityQuery(activityId)}`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceHealthSummary(
  activityId?: string,
): Promise<IntelligenceHealthSummary> {
  const response = await fetch(
    `${API_URL}/health/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceRecurring(
  activityId?: string,
): Promise<IntelligenceRecurringExpenses> {
  const response = await fetch(
    `${API_URL}/recurring${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceRecurringSummary(
  activityId?: string,
): Promise<IntelligenceRecurringSummary> {
  const response = await fetch(
    `${API_URL}/recurring/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceSaving(
  activityId?: string,
): Promise<IntelligenceSavingCapacity> {
  const response = await fetch(`${API_URL}/saving${activityQuery(activityId)}`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceSavingSummary(
  activityId?: string,
): Promise<IntelligenceSavingSummary> {
  const response = await fetch(
    `${API_URL}/saving/summary${activityQuery(activityId)}`,
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}
export async function getIntelligenceBudgetSimulation(
  activityId?: string,
): Promise<IntelligenceBudgetSimulationSnapshot> {
  const response = await fetch(
    API_URL + '/simulation' + activityQuery(activityId),
    { headers: buildAuthHeaders() },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function previewIntelligenceBudgetSimulation(
  configuration: IntelligenceBudgetSimulationConfiguration,
  activityId?: string,
): Promise<IntelligenceBudgetSimulationResult> {
  const response = await fetch(
    API_URL + '/simulation/preview' + activityQuery(activityId),
    {
      method: 'POST',
      headers: buildAuthHeaders(true),
      body: JSON.stringify(configuration),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function saveIntelligenceBudgetSimulation(
  name: string,
  configuration: IntelligenceBudgetSimulationConfiguration,
  activityId?: string,
): Promise<IntelligenceBudgetSimulationScenario> {
  const response = await fetch(
    API_URL + '/simulation/scenarios' + activityQuery(activityId),
    {
      method: 'POST',
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ name, ...configuration }),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function updateIntelligenceBudgetSimulation(
  scenarioId: string,
  name: string,
  configuration: IntelligenceBudgetSimulationConfiguration,
  activityId?: string,
): Promise<IntelligenceBudgetSimulationScenario> {
  const response = await fetch(
    API_URL +
      '/simulation/scenarios/' +
      encodeURIComponent(scenarioId) +
      activityQuery(activityId),
    {
      method: 'PATCH',
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ name, ...configuration }),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function deleteIntelligenceBudgetSimulation(
  scenarioId: string,
  activityId?: string,
): Promise<void> {
  const response = await fetch(
    API_URL +
      '/simulation/scenarios/' +
      encodeURIComponent(scenarioId) +
      activityQuery(activityId),
    {
      method: 'DELETE',
      headers: buildAuthHeaders(),
    },
  );
  if (!response.ok) throw new Error(await readError(response));
}

// ---------------------------------------------------------------------------
// Intelligence comparative et rentabilité des activités
// (analyse toujours toutes les activités accessibles : aucun activityId)
// ---------------------------------------------------------------------------

export type ComparativePeriodType = 'MONTH' | 'QUARTER' | 'SEMESTER' | 'YEAR' | 'CUSTOM';
export type ComparativePeriodAnchor = 'CURRENT' | 'PREVIOUS';
export type ComparativeActivityType = 'SALARY' | 'BUSINESS' | 'FREELANCE' | 'OTHER';
export type ComparativeGrowthStatus =
  | 'GROWTH'
  | 'STAGNATION'
  | 'DECLINE'
  | 'NEW'
  | 'NOT_APPLICABLE'
  | 'INSUFFICIENT';
export type ComparativeProfitabilityTrend = 'IMPROVING' | 'STABLE' | 'DEGRADING';
export type ComparativeRiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'INSUFFICIENT';
export type ComparativeRecommendationPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type ComparativeRecommendationKind = 'ALERT' | 'OPPORTUNITY' | 'INFO';
export type ComparativeRevenueMode = 'UNCHANGED' | 'PROPORTIONAL' | 'CUSTOM';

export interface ComparativePeriodParams {
  period: ComparativePeriodType;
  anchor: ComparativePeriodAnchor;
  from?: string;
  to?: string;
}

export interface ComparativePeriod {
  type: ComparativePeriodType;
  anchor: ComparativePeriodAnchor;
  start: string;
  endInclusive: string;
  label: string;
  previousStart: string;
  previousEndInclusive: string;
  previousLabel: string;
  days: number;
  monthEquivalent: number;
  isPartial: boolean;
}

export interface ComparativeChanges {
  incomePct: number | null;
  expensesPct: number | null;
  netDelta: number | null;
  marginDeltaPts: number | null;
}

export interface ComparativeMonthPoint {
  key: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
  margin: number | null;
}

export interface ComparativeScoreCriterion {
  key: 'profitability' | 'growth' | 'stability' | 'saving' | 'expenseControl' | 'efficiency';
  label: string;
  weight: number;
  effectiveWeight: number;
  score: number | null;
  valueLabel: string | null;
  explanation: string;
}

export interface ComparativeRiskFactor {
  key: string;
  label: string;
  severity: 'MODERATE' | 'HIGH';
  detail: string;
}

export interface ComparativeRiskAssessment {
  level: ComparativeRiskLevel;
  points: number;
  factors: ComparativeRiskFactor[];
  justification: string;
}

export interface ComparativeActivity {
  id: string;
  name: string;
  type: ComparativeActivityType;
  typeLabel: string;
  hasData: boolean;
  monthsWithData: number;
  income: number;
  expenses: number;
  fees: number;
  netResult: number;
  netMargin: number | null;
  marginLabel: string;
  expenseRatio: number | null;
  profitabilityRate: number | null;
  resourcesMobilized: number;
  investmentReturn: number | null;
  investments: { sentPeriod: number; receivedPeriod: number; sentTotal: number; receivedTotal: number };
  loans: {
    borrowedOutstanding: number;
    lentOutstanding: number;
    borrowedRepaidPeriod: number;
    lentCollectedPeriod: number;
  };
  balance: { total: number; available: number; reserved: number } | null;
  previous: { income: number; expenses: number; netResult: number; netMargin: number | null; hasData: boolean };
  changes: ComparativeChanges;
  growthStatus: ComparativeGrowthStatus;
  profitabilityTrend: ComparativeProfitabilityTrend | null;
  stability: {
    incomeVariation: number | null;
    positiveMonthsRatio: number | null;
    score: number | null;
    monthsObserved: number;
  };
  saving: { monthlyAverage: number; monthlyPrudent: number | null };
  shares: { income: number | null; expenses: number | null; resources: number | null; netPositive: number | null };
  allTimeNet: number;
  recurringIncomeShare: number | null;
  monthly: ComparativeMonthPoint[];
  score: {
    total: number | null;
    rank: number | null;
    criteria: ComparativeScoreCriterion[];
    strengths: string[];
    weaknesses: string[];
    explanation: string;
  };
  risk: ComparativeRiskAssessment;
  notes: string[];
}

export interface ComparativeRankingItem {
  activityId: string;
  name: string;
  value: number;
  display: string;
}

export interface ComparativeRanking {
  key: string;
  title: string;
  question: string;
  metricLabel: string;
  winner: ComparativeRankingItem | null;
  items: ComparativeRankingItem[];
  explanation: string;
}

export interface ComparativePortfolio {
  activityCount: number;
  activeActivityCount: number;
  income: number;
  expenses: number;
  fees: number;
  netResult: number;
  netMargin: number | null;
  expenseRatio: number | null;
  previous: { income: number; expenses: number; netResult: number; netMargin: number | null };
  changes: ComparativeChanges;
  monthlySavingCapacity: number;
  internalInvestments: number;
  balance: {
    total: number;
    available: number;
    reserved: number;
    lentOutstanding: number;
    borrowedOutstanding: number;
  } | null;
  monthly: ComparativeMonthPoint[];
  unassigned: { income: number; expenses: number; count: number } | null;
}

export interface ComparativeHighlights {
  largestNetResult: ComparativeRankingItem | null;
  bestMargin: ComparativeRankingItem | null;
  biggestResourceConsumer: ComparativeRankingItem | null;
  topWealthContributor: ComparativeRankingItem | null;
  deficitActivities: ComparativeRankingItem[];
  degradingActivities: ComparativeRankingItem[];
}

export interface ComparativePortfolioRisk extends ComparativeRiskAssessment {
  concentration: {
    topActivityId: string | null;
    topActivityName: string | null;
    topShare: number | null;
    hhi: number | null;
    incomeSourceCount: number;
  };
  riskDistribution: Record<ComparativeRiskLevel, number>;
}

export interface ComparativeResourceItem {
  activityId: string;
  name: string;
  resourcesMobilized: number;
  resourceShare: number | null;
  incomeShare: number | null;
  incomePerResource: number | null;
  efficiency: number | null;
  efficiencyGap: number | null;
  classification: 'EFFICIENT' | 'BALANCED' | 'LOW_YIELD' | 'COST_CENTER' | 'INCOME_SOURCE' | 'NO_DATA';
}

export interface ComparativeResources {
  totalResources: number;
  items: ComparativeResourceItem[];
  topConsumers: ComparativeRankingItem[];
  bestReturns: ComparativeRankingItem[];
  lowYield: ComparativeRankingItem[];
  suggestions: string[];
}

export interface ComparativeRecommendation {
  id: string;
  kind: ComparativeRecommendationKind;
  priority: ComparativeRecommendationPriority;
  title: string;
  description: string;
  activityId: string | null;
  activityName: string | null;
  indicators: Array<{ label: string; value: string }>;
  action: string;
}

export interface IntelligenceComparative {
  enabled: boolean;
  available: boolean;
  explanation: string | null;
  currency: 'MGA';
  generatedAt: string;
  period: ComparativePeriod | null;
  hasData: boolean;
  scopeLimited: boolean;
  portfolio: ComparativePortfolio | null;
  activities: ComparativeActivity[];
  rankings: ComparativeRanking[];
  scoreRanking: ComparativeRankingItem[];
  highlights: ComparativeHighlights | null;
  risks: ComparativePortfolioRisk | null;
  resources: ComparativeResources | null;
  recommendations: ComparativeRecommendation[];
  alertIds: string[];
  attentionCount: number;
  dataNotes: string[];
}

export interface IntelligenceComparativeSummary {
  enabled: boolean;
  attentionCount: number;
  alertIds: string[];
}

export interface ComparativeSimulationAdjustment {
  activityId: string;
  expenseDelta: number;
  revenueMode: ComparativeRevenueMode;
  revenueDelta: number;
}

export interface ComparativeSimulationTotals {
  income: number;
  expenses: number;
  netResult: number;
  netMargin: number | null;
}

export interface ComparativeSimulationResult {
  period: ComparativePeriod;
  activities: Array<{
    activityId: string;
    name: string;
    revenueMode: ComparativeRevenueMode;
    baseline: ComparativeSimulationTotals;
    simulated: ComparativeSimulationTotals;
    netDelta: number;
    assumption: string | null;
  }>;
  baseline: ComparativeSimulationTotals & { topIncomeShare: number | null };
  simulated: ComparativeSimulationTotals & { topIncomeShare: number | null };
  netDelta: number;
  expenseBalance: number;
  warnings: string[];
  assumptions: string[];
}

function comparativeQuery(params: ComparativePeriodParams): string {
  const search = new URLSearchParams({ period: params.period, anchor: params.anchor });
  if (params.period === 'CUSTOM') {
    if (params.from) search.set('from', params.from);
    if (params.to) search.set('to', params.to);
  }
  return `?${search.toString()}`;
}

export async function getIntelligenceComparative(
  params: ComparativePeriodParams,
): Promise<IntelligenceComparative> {
  const response = await fetch(`${API_URL}/comparative${comparativeQuery(params)}`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function getIntelligenceComparativeSummary(): Promise<IntelligenceComparativeSummary> {
  const response = await fetch(`${API_URL}/comparative/summary`, {
    headers: buildAuthHeaders(),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function simulateIntelligenceComparative(
  params: ComparativePeriodParams,
  adjustments: ComparativeSimulationAdjustment[],
): Promise<ComparativeSimulationResult> {
  const response = await fetch(`${API_URL}/comparative/simulation${comparativeQuery(params)}`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify({ adjustments }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}


export interface CategorySuggestionInput {
  description: string;
  amount?: number;
  paymentType?: 'CARD' | 'CASH' | 'MOBILE';
  date?: string;
  activityId?: string;
}

export interface CategorySuggestion {
  categoryId: string;
  /** 0 – 1. */
  confidence: number;
  /** HISTORY: same description in past expenses; MODEL: TensorFlow.js classifier. */
  source: 'HISTORY' | 'MODEL';
}

export interface CategorySuggestionResult {
  status: 'DISABLED' | 'INSUFFICIENT_DATA' | 'LEARNING' | 'READY';
  suggestions: CategorySuggestion[];
  labelledSamples: number;
  modelAccuracy: number | null;
}

export async function suggestExpenseCategory(
  input: CategorySuggestionInput,
  signal?: AbortSignal,
): Promise<CategorySuggestionResult> {
  const response = await fetch(`${API_URL}/category-suggestions`, {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(input),
    signal,
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export interface ExpenseAutofillItem {
  description: string;
  amount: number;
  paymentType: 'CARD' | 'CASH' | 'MOBILE' | null;
  categoryId: string | null;
  activityId: string | null;
  /** Number of past expenses grouped in this entry. */
  count: number;
  lastDate: string;
}

export interface ExpenseAutofillResult {
  status: 'DISABLED' | 'READY';
  items: ExpenseAutofillItem[];
}

export async function getExpenseAutofill(
  query: string,
  activityId?: string,
  signal?: AbortSignal,
): Promise<ExpenseAutofillResult> {
  const params = new URLSearchParams({ q: query });
  if (activityId) params.set('activityId', activityId);
  const response = await fetch(`${API_URL}/expense-autofill?${params.toString()}`, {
    headers: buildAuthHeaders(),
    signal,
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}
