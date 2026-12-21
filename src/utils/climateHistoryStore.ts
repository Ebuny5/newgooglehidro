/**
 * climateHistoryStore.ts
 * Persists daily live weather & sweat-risk snapshots in localStorage so the
 * Climate History screen shows real day-by-day environmental history.
 * Never stores simulated/preview readings.
 */
import type { SweatRiskLevel } from './sweatRiskCalculator';

export interface DailyClimateRecord {
  dateKey: string; // YYYY-MM-DD (local date)
  city: string;
  peakTemp: number;
  minTemp: number;
  peakHumidity: number;
  peakRealFeel: number;
  maxDewPoint: number;
  maxUv: number | null;
  worstRisk: Exclude<SweatRiskLevel, 'safe'>;
  highestScore: number;
  samplesCount: number;
  description: string;
  lastUpdated: number;
}

const STORAGE_KEY = 'hidroally_climate_history_v1';
const MAX_DAYS = 30;

const RISK_RANK: Record<SweatRiskLevel, number> = {
  safe: 0,
  low: 0,
  moderate: 1,
  high: 2,
  extreme: 3,
};

export function toLocalDateKey(input: Date | number | string = new Date()): string {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadClimateHistory(): DailyClimateRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r): r is DailyClimateRecord => Boolean(r && typeof r.dateKey === 'string'))
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  } catch {
    return [];
  }
}

export function recordDailyClimateSnapshot(snapshot: {
  city: string;
  temperature: number;
  humidity: number;
  realFeel: number;
  dewPoint: number;
  uvIndex: number | null;
  riskLevel: SweatRiskLevel;
  score: number;
  description?: string;
  isSimulated?: boolean;
}): void {
  if (snapshot.isSimulated) return;
  if (!Number.isFinite(snapshot.temperature) || !Number.isFinite(snapshot.humidity)) return;

  try {
    const dateKey = toLocalDateKey(new Date());
    const normalizedRisk: Exclude<SweatRiskLevel, 'safe'> =
      snapshot.riskLevel === 'safe' ? 'low' : snapshot.riskLevel;

    const history = loadClimateHistory();
    const idx = history.findIndex((r) => r.dateKey === dateKey);

    if (idx === -1) {
      history.unshift({
        dateKey,
        city: snapshot.city || 'Your location',
        peakTemp: snapshot.temperature,
        minTemp: snapshot.temperature,
        peakHumidity: snapshot.humidity,
        peakRealFeel: snapshot.realFeel,
        maxDewPoint: snapshot.dewPoint,
        maxUv: snapshot.uvIndex,
        worstRisk: normalizedRisk,
        highestScore: snapshot.score,
        samplesCount: 1,
        description: snapshot.description || '',
        lastUpdated: Date.now(),
      });
    } else {
      const existing = history[idx];
      const nextWorst =
        RISK_RANK[normalizedRisk] >= RISK_RANK[existing.worstRisk] ? normalizedRisk : existing.worstRisk;
      history[idx] = {
        ...existing,
        city: snapshot.city || existing.city,
        peakTemp: Math.max(existing.peakTemp, snapshot.temperature),
        minTemp: Math.min(existing.minTemp, snapshot.temperature),
        peakHumidity: Math.max(existing.peakHumidity, snapshot.humidity),
        peakRealFeel: Math.max(existing.peakRealFeel, snapshot.realFeel),
        maxDewPoint: Math.max(existing.maxDewPoint, snapshot.dewPoint),
        maxUv:
          snapshot.uvIndex == null
            ? existing.maxUv
            : existing.maxUv == null
              ? snapshot.uvIndex
              : Math.max(existing.maxUv, snapshot.uvIndex),
        worstRisk: nextWorst,
        highestScore: Math.max(existing.highestScore, snapshot.score),
        samplesCount: existing.samplesCount + 1,
        description: snapshot.description || existing.description,
        lastUpdated: Date.now(),
      };
    }

    const trimmed = history
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .slice(0, MAX_DAYS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore storage quota errors */
  }
}

export function clearClimateHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Sample climate history shown strictly when ?preview=1 is active on /climate/history.
 */
export function buildSampleClimateHistory(now = new Date()): DailyClimateRecord[] {
  const dayMs = 86400000;
  const rows: Array<Omit<DailyClimateRecord, 'dateKey' | 'lastUpdated'>> = [
    { city: 'Ibadan', peakTemp: 33.4, minTemp: 24.1, peakHumidity: 38, peakRealFeel: 35.1, maxDewPoint: 16.4, maxUv: 7.4, worstRisk: 'extreme', highestScore: 84, samplesCount: 8, description: 'sunny & hot' },
    { city: 'Ibadan', peakTemp: 31.8, minTemp: 23.6, peakHumidity: 74, peakRealFeel: 34.4, maxDewPoint: 23.8, maxUv: 6.2, worstRisk: 'high', highestScore: 88, samplesCount: 6, description: 'partly cloudy' },
    { city: 'Ibadan', peakTemp: 27.9, minTemp: 22.8, peakHumidity: 84, peakRealFeel: 29.3, maxDewPoint: 21.9, maxUv: 4.1, worstRisk: 'moderate', highestScore: 68, samplesCount: 5, description: 'humid breeze' },
    { city: 'Ibadan', peakTemp: 24.6, minTemp: 21.5, peakHumidity: 92, peakRealFeel: 25.0, maxDewPoint: 22.4, maxUv: 1.2, worstRisk: 'low', highestScore: 54, samplesCount: 7, description: 'light rain' },
    { city: 'Ibadan', peakTemp: 30.2, minTemp: 23.0, peakHumidity: 62, peakRealFeel: 32.0, maxDewPoint: 20.5, maxUv: 6.8, worstRisk: 'high', highestScore: 76, samplesCount: 4, description: 'scattered clouds' },
    { city: 'Ibadan', peakTemp: 26.8, minTemp: 21.9, peakHumidity: 58, peakRealFeel: 27.4, maxDewPoint: 17.2, maxUv: 5.0, worstRisk: 'moderate', highestScore: 49, samplesCount: 6, description: 'partly sunny' },
    { city: 'Ibadan', peakTemp: 23.8, minTemp: 20.2, peakHumidity: 52, peakRealFeel: 23.8, maxDewPoint: 13.4, maxUv: 3.1, worstRisk: 'low', highestScore: 28, samplesCount: 5, description: 'clear & mild' },
  ];

  return rows.map((row, idx) => {
    const dt = new Date(now.getTime() - idx * dayMs);
    return {
      ...row,
      dateKey: toLocalDateKey(dt),
      lastUpdated: dt.getTime(),
    };
  });
}
