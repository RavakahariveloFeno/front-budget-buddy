import { buildAuthHeaders } from './authApi';

const API_URL = `${import.meta.env.VITE_API_URL}/pilgo-intelligence`;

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
export type ForecastMethod = "AVERAGE" | "WEIGHTED_MOVING_AVERAGE" | "WMA_WITH_REGRESSION";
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
