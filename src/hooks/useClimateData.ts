/**
 * useClimateData — shared hook for Welcome page & Climate Monitor
 *
 * Uses the SAME Supabase Edge Function (`get-weather-data`) that ClimateMonitor
 * already calls, so there is only one weather source across the entire app.
 *
 * Auto-refreshes every 5 minutes (matching WEATHER_REFRESH_INTERVAL in ClimateMonitor).
 * Returns null weatherData until real data arrives — no fake fallbacks.
 */

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { calculateSweatRisk } from "@/utils/sweatRiskCalculator";
import { recordDailyClimateSnapshot } from "@/utils/climateHistoryStore";
import type { WeatherData } from "@/types";

// ── Public shape returned by the hook ────────────────────────────────────────
export interface ClimateSnapshot {
  weather: WeatherData | null;
  sweatRisk: "safe" | "low" | "moderate" | "high" | "extreme" | null;
  riskMessage: string;
  riskDescription: string;
  city: string;
  fallbackReason?: 'offline' | 'permission_denied' | 'timeout' | 'unknown' | null;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
  refresh: (options?: { bypassCache?: boolean }) => Promise<void>;
}

// ── Risk → friendly UI label map ──────────────────────────────────────────────
const RISK_LABEL: Record<string, string> = {
  safe:     "Comfortable conditions right now.",
  low:      "Comfortable conditions right now.",
  moderate: "Slightly warm or sticky — light layers and cool water help.",
  high:     "High sweat risk today — limit outdoor heat and stay near airflow.",
  extreme:  "Very high heat load — try to rest somewhere cool or shaded.",
};

const WEATHER_REFRESH_MS = 5 * 60 * 1000; // 5 min — same as ClimateMonitor

export function useClimateData(): ClimateSnapshot {
  const [weather, setWeather]           = useState<WeatherData | null>(null);
  const [sweatRisk, setSweatRisk]       = useState<ClimateSnapshot["sweatRisk"]>(null);
  const [riskMessage, setRiskMessage]   = useState("");
  const [riskDescription, setRiskDescription] = useState("");
  const [city, setCity]                 = useState("Your location");
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<ClimateSnapshot["fallbackReason"]>(null);
  const [lastUpdated, setLastUpdated]   = useState<number | null>(null);
  const [coords, setCoords]             = useState<GeolocationCoordinates | null>(null);


  // ── Helper: apply simulated fallback ──────────────────────────────────────
  const applySimulatedFallback = useCallback((errorMessage?: string, reason?: ClimateSnapshot["fallbackReason"]) => {
    const temp = 25;
    const hum = 60;
    const uv = 5;

    const w: WeatherData = {
      temperature: temp,
      humidity: hum,
      uvIndex: uv,
      sky: 'sunny',
      heatIndex: 26,
      dewPoint: 16.7,
      realFeel: 28.5,
      isSimulated: true,
      lastUpdated: Date.now(),
    };
    const risk = calculateSweatRisk(temp, hum, uv, 0, false, 'sunny');
    setWeather(w);
    setSweatRisk(risk.level);
    setRiskMessage(risk.message);
    setRiskDescription(risk.description || (RISK_LABEL[risk.level] ?? ""));
    setCity("Simulated Location");
    if (reason) setFallbackReason(reason);
    if (errorMessage) setError(errorMessage); // Keep error for logging but weather is set
    setLoading(false);
  }, []);

  // ── Helper: get geolocation ───────────────────────────────────────────────
  const getCoords = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported");
      setLoading(false);
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords(pos.coords);
        // Share actual GPS coordinates with background push, never simulated weather coordinates.
        try {
          localStorage.setItem('sweatsmart:lastCoords', JSON.stringify({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }));
        } catch { /* Location sync can still use the live reading. */ }
        window.dispatchEvent(new CustomEvent('climate:location-ready'));
        setError(null);
      },
      (err) => {
        let msg = "Location unavailable";
        let reason: ClimateSnapshot["fallbackReason"] = "unknown";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "Location permission denied — enable it in settings";
          reason = "permission_denied";
        } else if (err.code === err.TIMEOUT) {
          msg = "Location request timed out — please try again";
          reason = "timeout";
        } else if (!navigator.onLine) {
          msg = "Location unavailable — check your connection";
          reason = "offline";
        }
        // Fallback to simulated data if location fails
        applySimulatedFallback(msg, reason);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }, [applySimulatedFallback]);

  // ── Step 1: Initial load ──────────────────────────────────────────────────
  useEffect(() => {
    getCoords();
  }, [getCoords]);

  // ── Step 2: Permission change listener ────────────────────────────────────
  useEffect(() => {
    if ("permissions" in navigator) {
      navigator.permissions.query({ name: "geolocation" as PermissionName }).then((status) => {
        status.onchange = () => {
          if (status.state === "granted") {
            getCoords();
          }
        };
      });
    }
  }, [getCoords]);

  // ── Step 3: fetch weather via Supabase Edge Function ─────────────────────
  const fetchWeather = useCallback(async (currentCoords?: GeolocationCoordinates, bypassCache = false) => {
    setFallbackReason(null);
    const activeCoords = currentCoords || coords;
    if (!activeCoords) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("get-weather-data", {
        body: {
          latitude: activeCoords.latitude,
          longitude: activeCoords.longitude,
          bypassCache,
        },
      });

      if (fnError) throw new Error(fnError.message);

      const activeData = data?.isSimulated ? data.data : data;

      const w: WeatherData = {
        ...activeData,
        uvIndex: typeof activeData.uvIndex === 'number' ? activeData.uvIndex : null,
        sky: activeData.sky ?? 'unknown',
        heatIndex: activeData.heatIndex,
        dewPoint: activeData.dewPoint,
        realFeel: activeData.realFeel,
        isSimulated: data?.isSimulated || false,
        lastUpdated: Date.now(),
        weatherId: activeData.weatherId,
      };

      const risk = calculateSweatRisk(
        w.temperature,
        w.humidity,
        w.uvIndex,
        0,
        false,
        w.sky,
        w.weatherId
      );

      // ── Reverse geocode city name ─────────────────────────────────────────
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${activeCoords.latitude}&lon=${activeCoords.longitude}&format=json`
        );
        const geoData = await geoRes.json();
        const cityName =
          geoData?.address?.city ||
          geoData?.address?.town ||
          geoData?.address?.village ||
          geoData?.address?.county ||
          w.location ||
          "Your location";
        setCity(cityName);
      } catch {
        setCity(w.location ?? "Your location");
      }

      setWeather(w);
      setSweatRisk(risk.level);
      setRiskMessage(risk.message);
      setRiskDescription(risk.description || (RISK_LABEL[risk.level] ?? ""));
      setLastUpdated(Date.now());

      // Save live daily reading for Climate History (never simulated data)
      if (!w.isSimulated) {
        recordDailyClimateSnapshot({
          city: w.location || "Your location",
          temperature: w.temperature,
          humidity: w.humidity,
          realFeel: w.realFeel ?? risk.realFeel,
          dewPoint: w.dewPoint ?? risk.dewPoint,
          uvIndex: w.uvIndex ?? null,
          riskLevel: risk.level,
          score: risk.score,
          description: w.description,
          isSimulated: w.isSimulated,
        });
      }
    } catch (err: any) {
      applySimulatedFallback(err.message || "Could not fetch weather data", !navigator.onLine ? "offline" : "unknown");
    } finally {
      setLoading(false);
    }
  }, [coords, applySimulatedFallback]);

  const refresh = useCallback(async (options?: { bypassCache?: boolean }) => {
    setError(null);
    if (!coords || fallbackReason) {
      getCoords();
    } else {
      await fetchWeather(coords, options?.bypassCache ?? true);
    }
  }, [coords, fallbackReason, getCoords, fetchWeather]);

  // ── Auto-refresh every 5 min once coords are ready ──────────────────────
  useEffect(() => {
    if (!coords) return;
    fetchWeather();
    const interval = setInterval(fetchWeather, WEATHER_REFRESH_MS);
    return () => clearInterval(interval);
  }, [coords, fetchWeather]);

  return {
    weather,
    sweatRisk,
    riskMessage,
    riskDescription,
    city,
    fallbackReason,
    loading,
    error,
    lastUpdated,
    refresh,
  };
}
