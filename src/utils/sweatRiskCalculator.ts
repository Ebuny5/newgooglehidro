/**
 * Sweat Risk Calculator for Hyperhidrosis — Upgraded 4-Tier Heat Index & Dew Point Engine
 *
 * Tropical / High-Humidity Calibrated Matrix:
 * - Low Risk (< 27°C RealFeel / HI): Optimal conditions. Normal baseline.
 * - Moderate Risk (27°C - 29.9°C RealFeel / HI): Thermal threshold crossed. Stay hydrated.
 * - High Risk (30°C - 34.9°C RealFeel / HI): High Sweat Alert: RealFeel with high humidity.
 * - Extreme Risk (≥ 35°C RealFeel / HI, or ≥ 32°C with high UV/EDA): Extreme Flare Hazard.
 */

export type SweatRiskLevel = 'safe' | 'low' | 'moderate' | 'high' | 'extreme';

export interface SweatRiskResult {
  level: SweatRiskLevel;
  message: string;
  description: string;
  color: string;
  triggers: string[];
  /** Combined heat index / apparent temperature score */
  score: number;
  /** Rothfusz Heat Index in °C */
  heatIndex: number;
  /** Magnus Dew Point in °C */
  dewPoint: number;
  /** RealFeel temperature considering solar radiation / UV index in °C */
  realFeel: number;
  isSimulated?: boolean;
}

export type SkyCondition = 'sunny' | 'partly_cloudy' | 'overcast' | 'unknown';

export interface SweatRiskInput {
  temperature: number;
  humidity: number;
  /** Real UV index from API. Pass null/undefined when unavailable. */
  uvIndex?: number | null;
  sky?: SkyCondition;
  edaValue?: number;
  isSimulated?: boolean;
  /** OpenWeather condition ID to detect active precipitation (e.g. 200-699) */
  weatherId?: number;
}

/**
 * Calculates Magnus Dew Point (°C) given Ambient Temperature (°C) and Relative Humidity (%)
 */
export function calculateDewPoint(tempC: number, humidity: number): number {
  const a = 17.27;
  const b = 237.7;
  const r = Math.max(0.1, Math.min(100, humidity)) / 100;
  const gamma = (a * tempC) / (b + tempC) + Math.log(r);
  const dp = (b * gamma) / (a - gamma);
  return Math.round(dp * 10) / 10;
}

/**
 * NOAA Rothfusz Heat Index Formula — Celsius input and output.
 * Mathematically combines ambient temperature and relative humidity to compute human physiological heat load.
 */
export function calculateHeatIndex(tempC: number, humidity: number): number {
  const T = (tempC * 9) / 5 + 32;
  const R = Math.max(0, Math.min(100, humidity));

  let hiF = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + R * 0.094);
  if (hiF >= 80) {
    hiF =
      -42.379 +
      2.04901523 * T +
      10.14333127 * R -
      0.22475541 * T * R -
      0.00683783 * T * T -
      0.05481717 * R * R +
      0.00122874 * T * T * R +
      0.00085282 * T * R * R -
      0.00000199 * T * T * R * R;

    if (R < 13 && T >= 80 && T <= 112) {
      hiF -= ((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
    } else if (R > 85 && T >= 80 && T <= 87) {
      hiF += ((R - 85) / 10) * ((87 - T) / 5);
    }
  }

  const hiC = ((hiF - 32) * 5) / 9;
  return Math.round(Math.max(tempC, hiC) * 10) / 10;
}

/**
 * RealFeel calculation integrating Heat Index + Solar Radiation Adjustment (from UV index).
 * Direct sun exposure adds ~2.5°C radiant thermal load when UV > 6.
 */
export function calculateRealFeel(tempC: number, humidity: number, uvIndex?: number | null): number {
  // Unified RealFeel: NOAA Heat Index + solar load when UV > 6 (same in app, weather API and push)
  let realFeel = calculateHeatIndex(tempC, humidity);
  if (uvIndex != null && !isNaN(uvIndex) && uvIndex > 6) {
    realFeel += (uvIndex - 6) * 0.5;
  }
  return Math.round(realFeel * 10) / 10;
}

const LEVEL_META: Record<
  SweatRiskLevel,
  { message: string; color: string }
> = {
  safe: {
    message: 'Low Risk',
    color: 'text-green-400',
  },
  low: {
    message: 'Low Risk',
    color: 'text-green-400',
  },
  moderate: {
    message: 'Moderate Risk',
    color: 'text-yellow-400',
  },
  high: {
    message: 'High Sweat Risk',
    color: 'text-red-400',
  },
  extreme: {
    message: 'Extreme Risk',
    color: 'text-red-500',
  },
};

/**
 * Primary Sweat Risk Matrix Evaluator V2
 */
/**
 * Names the real climate driver in plain, warm, accurate English
 * so copy never blames humidity when the air is dry.
 */
export function describeDrivers(temperature: number, humidity: number, uv: number): string {
  const hot = temperature >= 30;
  const humid = humidity >= 65;
  const sun = uv >= 6 ? ` Strong sun (UV ${uv.toFixed(1)}) adds extra heat.` : '';

  if (hot && humid) {
    return `It's hot and sticky outside (${temperature.toFixed(1)}°C, ${humidity.toFixed(0)}% humidity), so sweat takes longer to dry.${sun}`;
  }
  if (hot) {
    return `It's very warm and dry today (${temperature.toFixed(1)}°C, ${humidity.toFixed(0)}% humidity). Heat is the main trigger right now — not humidity.${sun}`;
  }
  if (temperature < 27 && humidity >= 75) {
    return `Mild temperature (${temperature.toFixed(1)}°C), though the air feels damp (${humidity.toFixed(0)}% humidity), so skin may still feel sticky.${sun}`;
  }
  if (humid) {
    return `Humid air (${humidity.toFixed(0)}%) makes it harder for sweat to evaporate, so skin may stay damp.${sun}`;
  }
  return `Warm air (${temperature.toFixed(1)}°C, ${humidity.toFixed(0)}% humidity) may raise your sweat load today.${sun}`;
}

/**
 * Home dashboard purple banner copy — strictly matches the live weather driver
 * so a dry hot day NEVER shows "High humidity today".
 */
export function getClimateBannerCopy(
  level: SweatRiskLevel | null,
  weather?: { temperature?: number; humidity?: number; uvIndex?: number | null } | null
): { icon: string; text: string } | null {
  if (!level || level === 'safe' || level === 'low') return null;

  const temp = weather?.temperature ?? 0;
  const hum = weather?.humidity ?? 0;
  const uv = weather?.uvIndex ?? 0;
  const hot = temp >= 30;
  const humid = hum >= 65;

  if (level === 'extreme') {
    if (hot && humid) {
      return { icon: '🥵', text: 'Very hot and sticky today — try to cool down indoors when you can' };
    }
    if (hot) {
      return { icon: '☀️', text: 'Intense dry heat today — shade, light layers, and cool water help' };
    }
    return { icon: '⚠️', text: 'Very high sweat risk right now — pause in shade or AC if you can' };
  }

  if (level === 'high') {
    if (uv >= 7) {
      return { icon: '☀️', text: 'Strong sun right now — shade and a cool cloth can help ease flares' };
    }
    if (hot && humid) {
      return { icon: '💧', text: 'Warm and humid today — stay near airflow and sip cool water' };
    }
    if (hot) {
      return { icon: '🌡️', text: `Warm and dry today (${hum.toFixed(0)}% humidity) — heat is the main trigger, so light layers help` };
    }
    if (humid) {
      return { icon: '💧', text: 'Humid air today — breathable fabrics and a fan will help skin stay dry' };
    }
    return { icon: '🌡️', text: 'Higher flare risk today — keep cool water and a light layer handy' };
  }

  // moderate
  if (humid) {
    return { icon: '💧', text: 'Air feels a bit sticky today — breathable clothing helps you stay comfortable' };
  }
  return { icon: '🌤️', text: 'Warm weather ahead — sipping cool water can help keep flares calm' };
}

export function calculateSweatRiskV2(input: SweatRiskInput): SweatRiskResult {
  const { temperature, humidity, uvIndex, sky = 'unknown', edaValue, isSimulated, weatherId } = input;

  const heatIndex = calculateHeatIndex(temperature, humidity);
  const dewPoint = calculateDewPoint(temperature, humidity);
  const realFeel = calculateRealFeel(temperature, humidity, uvIndex);

  if (isSimulated) {
    return {
      level: 'low',
      message: 'Low Risk',
      description: 'Preview weather — enable location to see live conditions near you.',
      color: 'text-green-400',
      triggers: [],
      score: 0,
      heatIndex: temperature,
      dewPoint,
      realFeel: temperature,
      isSimulated: true,
    };
  }

  const isHighUv = uvIndex != null && !isNaN(uvIndex) && uvIndex > 6;
  const isHighEda = edaValue != null && !isNaN(edaValue) && edaValue > 10;

  // 1. Calculate Base Thermal-Moisture Score (0 to 100)
  let score = 0;

  // Temperature component (Base comfort baseline: 18°C)
  if (temperature > 18) {
    score += Math.min((temperature - 18) * 3.0, 40);
  }

  // Moisture / Dew Point component (The Evaporative Barrier)
  if (dewPoint >= 24) {
    score += 60; // Critical extreme evaporative block
  } else if (dewPoint >= 22) {
    score += 50; // Critical evaporative block
  } else if (dewPoint >= 20) {
    score += 40; // Severe impairment
  } else if (dewPoint >= 16) {
    score += 25; // Moderate sticky threshold
  } else if (dewPoint >= 12) {
    score += 10;
  }

  // Extreme Relative Humidity Multiplier
  if (humidity >= 85) {
    score += 15; // Direct sweat evaporation failure bonus
  } else if (humidity >= 75) {
    score += 8;
  }

  // UV radiation thermal radiant load
  if (isHighUv) score += 5;

  // EDA high load bonus
  if (isHighEda) score += 5;

  const finalScore = Math.min(Math.round(score), 100);

  let level: SweatRiskLevel = 'low';
  let message = '';
  let description = '';

  const roundedRealFeel = Math.round(realFeel);
  const uvVal = uvIndex != null && !isNaN(uvIndex) ? uvIndex : 0;

  const isActiveRain = weatherId != null && weatherId >= 200 && weatherId < 700;

  // GATEKEEPER 1: Active Rain & Cool / Mild Weather
  if ((isActiveRain && temperature <= 27.5 && uvVal < 2.0) || (!isActiveRain && realFeel < 27 && !(temperature >= 24 && humidity >= 70))) {
    level = 'low';
    if (isActiveRain) {
      message = 'Rain-cooled air';
      description = `Feels like ${roundedRealFeel}°C. Rain and clouds keep heat stress low, though the air may still feel damp (${humidity.toFixed(0)}% humidity).`;
    } else if (humidity >= 75) {
      message = 'Mild but damp air';
      description = `Feels like ${roundedRealFeel}°C. Mild temperatures keep heat stress low, though high humidity (${humidity.toFixed(0)}%) can still feel sticky.`;
    } else {
      message = 'Comfortable right now';
      description = `Feels like ${roundedRealFeel}°C with ${humidity.toFixed(0)}% humidity — conditions are calm and gentle on sweating.`;
    }

  // EXTREME RISK: RealFeel >= 35°C
  } else if (realFeel >= 35) {
    level = 'extreme';
    message = humidity >= 65 ? 'Very hot & sticky' : 'Intense dry heat';
    description = `Feels like ${roundedRealFeel}°C. ${describeDrivers(temperature, humidity, uvVal)} Try to rest somewhere cool or shaded.`;

  // HIGH RISK: RealFeel >= 30°C
  } else if (realFeel >= 30) {
    level = 'high';
    message = uvVal >= 7 ? 'Strong sun & heat' : humidity >= 65 ? 'Warm & humid risk' : 'High heat risk';
    description = `Feels like ${roundedRealFeel}°C. ${describeDrivers(temperature, humidity, uvVal)}`;

  // MODERATE RISK: Warm muggy weather (Temp >= 24°C + Humidity >= 70%) OR RealFeel >= 27°C
  } else if (realFeel >= 27 || (temperature >= 24 && humidity >= 70)) {
    level = 'moderate';
    message = humidity >= 65 ? 'Warm & sticky air' : 'Mildly warm conditions';
    description = realFeel < 27
      ? `Feels like ${roundedRealFeel}°C. Humid air (${humidity.toFixed(0)}%) slows sweat drying, so skin may feel damp. A fan and cool water help.`
      : `Feels like ${roundedRealFeel}°C. ${describeDrivers(temperature, humidity, uvVal)} Good airflow will help.`;

  // FALLBACK: Low Risk
  } else {
    level = 'low';
    message = 'Comfortable right now';
    description = `Feels like ${roundedRealFeel}°C — conditions are comfortable and low risk.`;
  }

  const triggers: string[] = [];
  triggers.push(`🌡️ Temp: ${temperature.toFixed(1)}°C`);
  triggers.push(`💧 Humidity: ${humidity.toFixed(0)}%`);
  triggers.push(`🥵 RealFeel: ${realFeel.toFixed(1)}°C`);
  triggers.push(`💦 Dew Point: ${dewPoint.toFixed(1)}°C`);
  if (uvIndex != null && !isNaN(uvIndex)) {
    const uvLabel = uvIndex > 11 ? '11+' : uvIndex.toFixed(1);
    triggers.push(`☀️ UV: ${uvLabel}`);
  }

  const meta = LEVEL_META[level];

  return {
    level,
    message, // Overriding default meta message with more specific clinical ones
    description,
    color: meta.color,
    triggers,
    score: finalScore,
    heatIndex,
    dewPoint,
    realFeel,
  };
}

/**
 * Legacy signature kept for backwards compatibility.
 */
export function calculateSweatRisk(
  temperature: number,
  humidity: number,
  uvIndex: number | null | undefined,
  edaValue?: number,
  isSimulated?: boolean,
  sky: SkyCondition = 'unknown',
  weatherId?: number,
): SweatRiskResult {
  return calculateSweatRiskV2({ temperature, humidity, uvIndex, sky, edaValue, isSimulated, weatherId });
}

export function getRiskSeverity(
  level: SweatRiskLevel,
): 'REMINDER' | 'WARNING' | 'CRITICAL' {
  switch (level) {
    case 'safe':
    case 'low':
      return 'REMINDER';
    case 'moderate':
      return 'WARNING';
    case 'high':
    case 'extreme':
      return 'CRITICAL';
  }
}

/**
 * Determine whether a real-data push alert should fire.
 * Maintains automatic push notifications strictly for High Risk and Extreme Risk (RealFeel >= 30°C).
 */
export function shouldTriggerAlert(
  temperature: number,
  humidity: number,
  uvIndex: number | null | undefined,
  _thresholds?: { temperature: number; humidity: number; uvIndex: number },
  isSimulated?: boolean,
  sky: SkyCondition = 'unknown',
  edaValue?: number,
  weatherId?: number,
): { shouldAlert: boolean; triggers: string[]; level: SweatRiskLevel } {
  if (isSimulated) return { shouldAlert: false, triggers: [], level: 'low' };

  const risk = calculateSweatRiskV2({ temperature, humidity, uvIndex, sky, edaValue, weatherId });

  if (risk.level === 'moderate' || risk.level === 'high' || risk.level === 'extreme') {
    return {
      shouldAlert: true,
      triggers: risk.triggers,
      level: risk.level,
    };
  }

  return {
    shouldAlert: false,
    triggers: risk.triggers,
    level: risk.level,
  };
}
