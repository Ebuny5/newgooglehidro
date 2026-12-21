import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Thermometer,
  Droplets,
  CloudRain,
  Sun,
  History,
  Wind,
  GlassWater,
  Shirt,
  MapPin,
  Bell,
} from "lucide-react";
import PageTransition from "@/components/layout/PageTransition";
import { supabase } from "@/integrations/supabase/client";
import type { WeatherData } from "@/types";
import { calculateSweatRisk, type SweatRiskLevel } from "@/utils/sweatRiskCalculator";
import { recordDailyClimateSnapshot } from "@/utils/climateHistoryStore";
import { notificationManager } from "@/services/NotificationManager";
import { useEngagement } from "@/hooks/useEngagement";

type TempUnit = "C" | "F";
const WEATHER_REFRESH_INTERVAL = 5 * 60 * 1000;
const UNIT_STORAGE_KEY = "climateTempUnit";

const toF = (c: number) => (c * 9) / 5 + 32;
const fmtTemp = (c: number, unit: TempUnit) =>
  unit === "F" ? `${toF(c).toFixed(1)}` : `${c.toFixed(1)}`;
const fmtTempWhole = (c: number, unit: TempUnit) =>
  unit === "F" ? `${Math.round(toF(c))}°F` : `${Math.round(c)}°C`;

const dewComfort = (dewC: number): { label: string; pct: number; color: string } => {
  if (dewC < 12) return { label: "Dry & crisp", pct: Math.max(4, Math.min(20, (dewC / 12) * 20)), color: "#2DD4BF" };
  if (dewC < 16) return { label: "Comfortable", pct: 20 + ((dewC - 12) / 4) * 20, color: "#38BDF8" };
  if (dewC < 20) return { label: "Sticky air", pct: 40 + ((dewC - 16) / 4) * 20, color: "#F59E0B" };
  if (dewC < 22) return { label: "Very muggy", pct: 60 + ((dewC - 20) / 2) * 20, color: "#FB923C" };
  if (dewC < 24) return { label: "Oppressive moisture", pct: 80 + ((dewC - 22) / 2) * 12, color: "#FB7185" };
  return { label: "Heavy moisture", pct: Math.min(98, 92 + (dewC - 24) * 2), color: "#F43F5E" };
};

const uvCategory = (uv: number | null): string => {
  if (uv == null) return "Unavailable";
  if (uv < 3) return "Low exposure";
  if (uv < 6) return "Moderate exposure";
  if (uv < 8) return "High exposure";
  if (uv < 11) return "Very high";
  return "Extreme UV";
};

const RISK_THEME: Record<
  SweatRiskLevel,
  {
    accent: string;
    bg: string;
    border: string;
    eyebrow: string;
    tag: string;
    guidance: { icon: typeof Wind; title: string; detail: string }[];
  }
> = {
  safe: {
    accent: "#2DD4BF",
    bg: "rgba(13, 148, 136, 0.10)",
    border: "rgba(45, 212, 191, 0.30)",
    eyebrow: "COOL BASELINE",
    tag: "LOW RISK",
    guidance: [
      { icon: GlassWater, title: "Steady Hydration", detail: "Keep sipping water regularly to support temperature balance." },
      { icon: Shirt, title: "Light Layers", detail: "Breathable cotton layers help handle sudden indoor-outdoor shifts." },
      { icon: Wind, title: "Normal Airflow", detail: "Low sweat trigger load expected under current ambient conditions." },
    ],
  },
  low: {
    accent: "#2DD4BF",
    bg: "rgba(13, 148, 136, 0.10)",
    border: "rgba(45, 212, 191, 0.30)",
    eyebrow: "COMFORTABLE BASELINE",
    tag: "LOW RISK",
    guidance: [
      { icon: GlassWater, title: "Steady Hydration", detail: "Keep sipping water regularly through the day." },
      { icon: Shirt, title: "Breathable Fabrics", detail: "Light, loose clothing keeps skin comfortable if humidity rises." },
      { icon: Wind, title: "Keep Comfortable", detail: "Low heat stress right now — good window for daily errands." },
    ],
  },
  moderate: {
    accent: "#F59E0B",
    bg: "rgba(217, 119, 6, 0.10)",
    border: "rgba(245, 158, 11, 0.32)",
    eyebrow: "ELEVATED MOISTURE LOAD",
    tag: "MODERATE RISK",
    guidance: [
      { icon: Wind, title: "Maintain Airflow", detail: "Use a fan or cross-ventilation so moisture can evaporate off skin." },
      { icon: GlassWater, title: "Chilled Fluids", detail: "Sip cool water before heading into warm or crowded spaces." },
      { icon: Shirt, title: "Wicking Layers", detail: "Swap tight synthetics for loose cotton or moisture-wicking tops." },
    ],
  },
  high: {
    accent: "#FB923C",
    bg: "rgba(234, 88, 12, 0.12)",
    border: "rgba(251, 146, 60, 0.36)",
    eyebrow: "HIGH FLARE RISK",
    tag: "HIGH RISK",
    guidance: [
      { icon: Wind, title: "Active Cooling", detail: "Stay near air conditioning or direct airflow during peak afternoon hours." },
      { icon: GlassWater, title: "Frequent Cooling Sips", detail: "Drink cool water steadily and carry a damp cloth for wrists or neck." },
      { icon: Shirt, title: "Spare Dry Clothing", detail: "Pack a spare breathable top or blotting cloth if traveling outdoors." },
    ],
  },
  extreme: {
    accent: "#F43F5E",
    bg: "rgba(225, 29, 72, 0.12)",
    border: "rgba(244, 63, 94, 0.38)",
    eyebrow: "EXTREME THERMAL STRESS",
    tag: "EXTREME RISK",
    guidance: [
      { icon: Wind, title: "Limit Heat Exposure", detail: "Avoid direct outdoor sun and move into cooled indoor spaces." },
      { icon: GlassWater, title: "Electrolyte Hydration", detail: "Replenish water and electrolytes closely during heavy sweating." },
      { icon: Shirt, title: "Minimize Trapped Heat", detail: "Wear the lightest loose fabrics available and rest in shade." },
    ],
  },
};

function RiskArcGauge({ score, accent, tempText, unit }: { score: number; accent: string; tempText: string; unit: TempUnit }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const arcLen = circumference * 0.75; // 270° arc
  const filled = (Math.max(0, Math.min(100, score)) / 100) * arcLen;

  return (
    <div className="relative w-32 h-32 lg:w-40 lg:h-40 shrink-0 flex items-center justify-center">
      <svg className="w-full h-full -rotate-[225deg]" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="9"
          strokeDasharray={`${arcLen} ${circumference}`}
          strokeLinecap="round"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth="9"
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-1">
        <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Index</span>
        <span className="text-3xl lg:text-4xl font-bold tabular-nums leading-none text-white mt-0.5">{score}</span>
        <span className="text-[11px] lg:text-xs font-medium text-slate-300 mt-1 tabular-nums">
          {tempText}°{unit}
        </span>
      </div>
    </div>
  );
}

const ClimateMonitor = () => {
  const navigate = useNavigate();
  const { trackAction } = useEngagement();

  const [unit, setUnit] = useState<TempUnit>(() => {
    try {
      const saved = localStorage.getItem(UNIT_STORAGE_KEY);
      if (saved === "C" || saved === "F") return saved;
      const locale = navigator.language || "";
      return /en-US/i.test(locale) ? "F" : "C";
    } catch {
      return "C";
    }
  });

  const isPreview = useMemo(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1",
    []
  );

  const [notificationPermission, setNotificationPermission] = useState<"prompt" | "granted" | "denied">("prompt");
  const [locationPermission, setLocationPermission] = useState<"prompt" | "granted" | "denied">("prompt");
  const [location, setLocation] = useState<GeolocationCoordinates | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1"
      ? {
          temperature: 23.8,
          humidity: 92,
          uvIndex: 0.0,
          realFeel: 24.6,
          heatIndex: 24.6,
          dewPoint: 22.4,
          description: "broken clouds",
          location: "Ibadan",
          lastUpdated: Date.now(),
          isSimulated: true,
        }
      : null
  );
  const [lastAlertType, setLastAlertType] = useState<string | null>(() =>
    localStorage.getItem("climateLastAlertType")
  );

  const toggleUnit = (next: TempUnit) => {
    setUnit(next);
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, next);
    } catch {
      /* ignore storage errors */
    }
  };

  const checkPermissions = useCallback(async () => {
    if (isPreview) return;
    try {
      if ("permissions" in navigator) {
        const [notifStatus, geoStatus] = await Promise.all([
          navigator.permissions.query({ name: "notifications" }),
          navigator.permissions.query({ name: "geolocation" }),
        ]);
        setNotificationPermission(notifStatus.state);
        setLocationPermission(geoStatus.state);
        notifStatus.onchange = () => setNotificationPermission(notifStatus.state);
        geoStatus.onchange = () => setLocationPermission(geoStatus.state);
      } else if (typeof Notification !== "undefined") {
        const perm = Notification.permission;
        setNotificationPermission(perm === "default" ? "prompt" : perm);
      }
    } catch {
      /* ignore browsers without permissions API */
    }
  }, [isPreview]);

  const requestLocation = useCallback(() => {
    if (isPreview) return;
    if (!("geolocation" in navigator)) {
      setWeatherError("Location services are unavailable on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation(position.coords);
        setLocationPermission("granted");
        setWeatherError(null);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationPermission("denied");
        } else if (error.code === error.TIMEOUT) {
          setWeatherError("Location request timed out. Please ensure GPS is on and try again.");
        }
      },
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }
    );
  }, [isPreview]);

  const requestNotifications = useCallback(async () => {
    if (typeof Notification === "undefined") return;
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm === "default" ? "prompt" : perm);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    trackAction("climate_alert_checks");
    checkPermissions();
    requestLocation();
  }, [checkPermissions, requestLocation, trackAction]);

  const fetchWeatherData = useCallback(async (coords: GeolocationCoordinates, bypassCache = false) => {
    setIsFetchingWeather(true);
    setWeatherError(null);
    try {
      const { data, error } = await supabase.functions.invoke("get-weather-data", {
        body: { latitude: coords.latitude, longitude: coords.longitude, bypassCache },
      });
      if (error) throw new Error(error.message);

      const activeData = data.isSimulated ? data.data : data;
      const nextWeather: WeatherData = {
        ...activeData,
        uvIndex: activeData.uvIndex ?? activeData.uvi ?? null,
        lastUpdated: Date.now(),
        isSimulated: data.isSimulated || false,
      };
      setWeatherData(nextWeather);
      setWeatherError(null);

      // Save live (non-simulated) reading to Climate History
      if (!nextWeather.isSimulated) {
        const snapRisk = calculateSweatRisk(
          nextWeather.temperature,
          nextWeather.humidity,
          nextWeather.uvIndex,
          0,
          false,
          (nextWeather as any).sky ?? "unknown",
          nextWeather.weatherId
        );
        recordDailyClimateSnapshot({
          city: nextWeather.location || "Your location",
          temperature: nextWeather.temperature,
          humidity: nextWeather.humidity,
          realFeel: nextWeather.realFeel ?? nextWeather.heatIndex ?? snapRisk.realFeel,
          dewPoint: nextWeather.dewPoint ?? snapRisk.dewPoint,
          uvIndex: nextWeather.uvIndex ?? null,
          riskLevel: snapRisk.level,
          score: snapRisk.score,
          description: nextWeather.description,
          isSimulated: false,
        });
      }
    } catch (err: any) {
      setWeatherError(err?.message || "Unable to fetch weather conditions. Check your connection.");
    } finally {
      setIsFetchingWeather(false);
    }
  }, []);

  useEffect(() => {
    if (location) {
      fetchWeatherData(location);
      const interval = setInterval(() => fetchWeatherData(location), WEATHER_REFRESH_INTERVAL);
      return () => clearInterval(interval);
    }
  }, [location, fetchWeatherData]);

  const sendClimateAlert = useCallback(
    async (
      title: string,
      body: string,
      kind: "low" | "moderate" | "high" | "extreme",
      dedupKey: string
    ) => {
      await notificationManager.send({
        channel: "climate",
        kind,
        title,
        body,
        dedupKey,
        url: "/climate",
        toastVariant: kind === "extreme" || kind === "high" ? "destructive" : "default",
      });
    },
    []
  );

  const risk = useMemo(() => {
    if (!weatherData) return null;
    return calculateSweatRisk(
      weatherData.temperature,
      weatherData.humidity,
      weatherData.uvIndex,
      0,
      false,
      (weatherData as any).sky ?? "unknown",
      weatherData.weatherId
    );
  }, [weatherData]);

  // Preserve real-data climate push alerts
  useEffect(() => {
    if (!weatherData || !risk || weatherError || locationPermission !== "granted" || notificationPermission !== "granted") {
      return;
    }

    const settings = localStorage.getItem("climateAppSettings");
    const soundEnabled = settings ? JSON.parse(settings).soundAlerts !== false : true;

    const riskToAlertType: Record<SweatRiskLevel, string> = {
      safe: "optimal",
      low: "optimal",
      moderate: "moderate",
      high: "high",
      extreme: "extreme",
    };
    const currentAlertType = riskToAlertType[risk.level];

    if (soundEnabled && (risk.level === "high" || risk.level === "extreme")) {
      const uvLabel =
        weatherData.uvIndex == null ? "N/A" : weatherData.uvIndex > 11 ? "11+" : weatherData.uvIndex.toFixed(1);
      const realFeelVal = weatherData.realFeel ?? weatherData.heatIndex ?? weatherData.temperature;
      const isHumid = weatherData.humidity >= 65;
      const pushTitle =
        risk.level === "extreme"
          ? isHumid
            ? "Very hot & sticky right now 🥵"
            : "Intense heat right now ☀️"
          : (weatherData.uvIndex ?? 0) >= 7
            ? `Strong sun right now (UV ${uvLabel}) ☀️`
            : isHumid
              ? "Warm & humid flare risk 💧"
              : "Hot, dry air today 🌡️";
      const pushBody = isHumid
        ? `Feels like ${fmtTempWhole(realFeelVal, unit)} with ${weatherData.humidity.toFixed(0)}% humidity. Stay near airflow and sip cool water.`
        : `Feels like ${fmtTempWhole(realFeelVal, unit)} with dry air (${weatherData.humidity.toFixed(0)}% humidity) — heat is the main trigger. Shade and light layers help.`;

      void sendClimateAlert(
        pushTitle,
        pushBody,
        risk.level as "high" | "extreme",
        `climate:${risk.level}:${new Date().toISOString().slice(0, 13)}`
      );
    }

    if (currentAlertType !== lastAlertType) {
      localStorage.setItem("climateLastAlertType", currentAlertType);
      localStorage.setItem("climateLastAlertTimestamp", Date.now().toString());
      setLastAlertType(currentAlertType);
    }
  }, [weatherData, risk, weatherError, locationPermission, notificationPermission, sendClimateAlert, lastAlertType, unit]);

  const updatedLabel = useMemo(() => {
    if (!weatherData?.lastUpdated) return null;
    const diff = Math.floor((Date.now() - weatherData.lastUpdated) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }, [weatherData?.lastUpdated]);

  const displayUV = weatherData?.uvIndex == null ? null : Math.min(11, weatherData.uvIndex);
  const realFeelC = weatherData ? weatherData.realFeel ?? weatherData.heatIndex ?? weatherData.temperature : 0;
  const dewPointC = weatherData?.dewPoint ?? risk?.dewPoint ?? 0;
  const dewInfo = dewComfort(dewPointC);
  const isMildDamp = !!weatherData && (risk?.level === "low" || risk?.level === "safe") && weatherData.humidity >= 75;
  const theme = RISK_THEME[risk?.level ?? "low"];
  const activeEyebrow = isMildDamp ? "MILD & DAMP AIR" : theme.eyebrow;
  const activeGuidance = isMildDamp
    ? [
        { icon: Wind, title: "Light Airflow", detail: "Cool air keeps heat stress low, and a gentle breeze helps damp air feel fresher." },
        { icon: Shirt, title: "Breathable Fabrics", detail: "Loose cotton prevents that sticky feeling in high humidity." },
        { icon: GlassWater, title: "Steady Hydration", detail: "Sip water normally through the day to stay balanced." },
      ]
    : theme.guidance;
  const heroSummary = weatherData
    ? isMildDamp
      ? `Feels like ${fmtTempWhole(realFeelC, unit)} — mild heat, though ${weatherData.humidity.toFixed(0)}% humidity can still feel damp.`
      : weatherData.temperature >= 30 && weatherData.humidity < 65
        ? `Feels like ${fmtTempWhole(realFeelC, unit)} — warm and dry (${weatherData.humidity.toFixed(0)}% humidity). Heat is the main trigger right now.`
        : weatherData.humidity >= 65
          ? `Feels like ${fmtTempWhole(realFeelC, unit)} with ${weatherData.humidity.toFixed(0)}% humidity — air feels sticky, so sweat dries slower.`
          : `Feels like ${fmtTempWhole(realFeelC, unit)} with ${weatherData.humidity.toFixed(0)}% humidity.`
    : "";
  const isHighAlert = risk?.level === "high" || risk?.level === "extreme";
  const needsSetup = locationPermission !== "granted" || notificationPermission !== "granted";

  return (
    <PageTransition>
      <div
        className="min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden text-white flex flex-col"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 0%, rgba(20, 184, 166, 0.12) 0%, transparent 72%), radial-gradient(40% 35% at 90% 80%, rgba(109, 40, 217, 0.08) 0%, transparent 70%), #050A14",
        }}
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-8 space-y-4 lg:space-y-6 flex-1 flex flex-col">
          {/* Header */}
          <header className="space-y-3 lg:flex lg:items-center lg:justify-between lg:space-y-0 lg:gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                onClick={() => (window.history.length > 2 ? navigate(-1) : navigate("/home"))}
                aria-label="Go back"
                className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5 text-slate-300" />
              </button>

              <div className="flex-1 min-w-0">
                <h1 className="text-[19px] lg:text-2xl font-bold tracking-tight text-white leading-tight truncate">
                  Climate Alerts
                </h1>
                <p className="text-[12px] lg:text-[13px] text-slate-400 leading-snug truncate">
                  Live environmental flare-risk monitoring
                </p>
              </div>

              {/* Compact °C / °F toggle (mobile position) */}
              <div className="flex items-center gap-2 lg:hidden shrink-0">
                <div
                  className="flex items-center rounded-xl bg-white/[0.04] border border-white/[0.08] p-0.5 shrink-0"
                  role="group"
                  aria-label="Temperature unit"
                >
                  {(["C", "F"] as TempUnit[]).map((u) => (
                    <button
                      key={u}
                      onClick={() => toggleUnit(u)}
                      className={`px-2.5 py-1.5 rounded-[9px] text-[11px] font-semibold transition-all ${
                        unit === u
                          ? "bg-teal-400/20 text-teal-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>

                {location && (
                  <button
                    onClick={() => fetchWeatherData(location, true)}
                    disabled={isFetchingWeather}
                    aria-label="Refresh weather"
                    className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center transition-colors shrink-0 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 text-slate-300 ${isFetchingWeather ? "animate-spin" : ""}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Subtle single-line Live Weather pill + Desktop Controls */}
            <div className="flex items-center gap-3 shrink-0">
              {weatherData && !weatherError && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 lg:px-3.5 lg:py-2 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] lg:text-[12px] font-medium text-slate-300 max-w-full overflow-x-auto whitespace-nowrap">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: weatherData.isSimulated && !isPreview ? "#F59E0B" : "#2DD4BF" }}
                  />
                  <span
                    className="uppercase tracking-[0.08em] text-[10px] font-semibold shrink-0"
                    style={{ color: weatherData.isSimulated && !isPreview ? "#FBBF24" : "#5EEAD4" }}
                  >
                    {isPreview ? "Preview" : weatherData.isSimulated ? "Offline" : "Live weather"}
                  </span>
                  {weatherData.location && (
                    <>
                      <span className="text-white/20 shrink-0">·</span>
                      <span className="text-slate-200 shrink-0">{weatherData.location}</span>
                    </>
                  )}
                  {weatherData.description && (
                    <>
                      <span className="text-white/20 shrink-0">·</span>
                      <span className="capitalize text-slate-300 shrink-0">{weatherData.description}</span>
                    </>
                  )}
                  {updatedLabel && (
                    <>
                      <span className="text-white/20 shrink-0">·</span>
                      <span className="text-slate-400 shrink-0">{updatedLabel}</span>
                    </>
                  )}
                </div>
              )}

              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <div
                  className="flex items-center rounded-xl bg-white/[0.04] border border-white/[0.08] p-0.5 shrink-0"
                  role="group"
                  aria-label="Temperature unit"
                >
                  {(["C", "F"] as TempUnit[]).map((u) => (
                    <button
                      key={u}
                      onClick={() => toggleUnit(u)}
                      className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold transition-all ${
                        unit === u
                          ? "bg-teal-400/20 text-teal-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>

                {location && (
                  <button
                    onClick={() => fetchWeatherData(location, true)}
                    disabled={isFetchingWeather}
                    aria-label="Refresh weather"
                    className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center transition-colors shrink-0 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 text-slate-300 ${isFetchingWeather ? "animate-spin" : ""}`} />
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Permission setup card (calm, never blurs content awkwardly) */}
          {needsSetup && !weatherData && (
            <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-5 space-y-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-teal-400">
                  Quick Setup
                </p>
                <h2 className="text-base font-semibold text-white">Enable local climate alerts</h2>
                <p className="text-[13px] text-slate-400 leading-relaxed">
                  Allow location and notifications so HidroAlly can track local heat and humidity stress for you.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                {locationPermission !== "granted" && (
                  <button
                    onClick={requestLocation}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#051114] text-[13px] font-semibold transition-colors"
                  >
                    <MapPin className="w-4 h-4" /> Enable Location
                  </button>
                )}
                {notificationPermission !== "granted" && (
                  <button
                    onClick={requestNotifications}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.10] text-white text-[13px] font-semibold transition-colors"
                  >
                    <Bell className="w-4 h-4 text-teal-300" /> Allow Alerts
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Error state */}
          {weatherError && (
            <div className="rounded-2xl bg-[#0B1324] border border-rose-500/30 p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-rose-300">Unable to reach live weather</p>
              <p className="text-[13px] text-slate-400">{weatherError}</p>
              {location && (
                <button
                  onClick={() => fetchWeatherData(location, true)}
                  disabled={isFetchingWeather}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.10] text-white text-xs font-semibold transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFetchingWeather ? "animate-spin" : ""}`} />
                  {isFetchingWeather ? "Retrying..." : "Try again"}
                </button>
              )}
            </div>
          )}

          {/* Loading skeleton */}
          {!weatherData && !weatherError && !needsSetup && (
            <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-8 flex flex-col items-center justify-center gap-3 text-center">
              <RefreshCw className="w-6 h-6 text-teal-400 animate-spin" />
              <p className="text-sm text-slate-300 font-medium">Checking local weather conditions...</p>
            </div>
          )}

          {/* Main Live Climate View — Responsive 2-column Bento layout on desktop */}
          {weatherData && risk && !weatherError && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch flex-1">
              {/* Left Column: Hero Gauge + Telemetry + Dew Point Spectrum */}
              <div className="lg:col-span-7 flex flex-col gap-4 lg:gap-5">
                {/* Hero Sweat Risk Index Card */}
                <section
                  className="rounded-2xl p-5 lg:p-7 border transition-colors duration-500"
                  style={{ background: theme.bg, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-between gap-2 mb-3 lg:mb-5">
                    <span
                      className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.14em]"
                      style={{ color: theme.accent }}
                    >
                      Sweat Risk Classification
                    </span>
                    {isHighAlert ? (
                      <ShieldAlert className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" style={{ color: theme.accent }} />
                    ) : (
                      <ShieldCheck className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" style={{ color: theme.accent }} />
                    )}
                  </div>

                  <div className="flex items-center gap-4 lg:gap-7">
                    <RiskArcGauge
                      score={risk.score}
                      accent={theme.accent}
                      tempText={fmtTemp(weatherData.temperature, unit)}
                      unit={unit}
                    />
                    <div className="flex-1 min-w-0 space-y-1.5 lg:space-y-2">
                      <h2
                        className="text-lg lg:text-2xl font-bold tracking-tight uppercase leading-tight"
                        style={{ color: theme.accent }}
                      >
                        {activeEyebrow}
                      </h2>
                      <p className="text-[13px] lg:text-base font-medium text-white/95">{risk.message}</p>
                      <p className="text-[12px] lg:text-sm text-slate-300/90 leading-relaxed max-w-md">
                        {heroSummary}
                      </p>
                    </div>
                  </div>
                </section>

                {/* 2x2 Precision Telemetry Grid (Giftovate Band Tile Style) */}
                <section className="grid grid-cols-2 gap-3 lg:gap-4 flex-1">
                  {/* RealFeel */}
                  <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 lg:p-5 flex flex-col justify-between min-h-[112px] lg:min-h-[136px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        RealFeel
                      </span>
                      <Thermometer className="w-4 h-4 lg:w-5 lg:h-5 text-amber-400" />
                    </div>
                    <div className="mt-2">
                      <span className="text-[28px] lg:text-[34px] font-bold tabular-nums leading-none text-white">
                        {fmtTemp(realFeelC, unit)}
                      </span>
                      <span className="text-xs lg:text-sm text-slate-400 ml-1">°{unit}</span>
                    </div>
                    <p className="text-[11px] lg:text-xs text-slate-400 mt-1.5 tabular-nums">
                      Ambient {fmtTemp(weatherData.temperature, unit)}°{unit}
                    </p>
                  </div>

                  {/* Humidity */}
                  <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 lg:p-5 flex flex-col justify-between min-h-[112px] lg:min-h-[136px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        Humidity
                      </span>
                      <Droplets className="w-4 h-4 lg:w-5 lg:h-5 text-sky-400" />
                    </div>
                    <div className="mt-2">
                      <span className="text-[28px] lg:text-[34px] font-bold tabular-nums leading-none text-white">
                        {weatherData.humidity.toFixed(0)}
                      </span>
                      <span className="text-xs lg:text-sm text-slate-400 ml-1">%</span>
                    </div>
                    <p className="text-[11px] lg:text-xs text-slate-400 mt-1.5">
                      {weatherData.humidity >= 80 ? "High saturation" : weatherData.humidity >= 60 ? "Moderate moisture" : "Low moisture"}
                    </p>
                  </div>

                  {/* Dew Point */}
                  <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 lg:p-5 flex flex-col justify-between min-h-[112px] lg:min-h-[136px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        Dew Point
                      </span>
                      <CloudRain className="w-4 h-4 lg:w-5 lg:h-5 text-teal-400" />
                    </div>
                    <div className="mt-2">
                      <span className="text-[28px] lg:text-[34px] font-bold tabular-nums leading-none text-white">
                        {fmtTemp(dewPointC, unit)}
                      </span>
                      <span className="text-xs lg:text-sm text-slate-400 ml-1">°{unit}</span>
                    </div>
                    <p className="text-[11px] lg:text-xs text-slate-400 mt-1.5">{dewInfo.label}</p>
                  </div>

                  {/* UV Index */}
                  <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 lg:p-5 flex flex-col justify-between min-h-[112px] lg:min-h-[136px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                        UV Index
                      </span>
                      <Sun className="w-4 h-4 lg:w-5 lg:h-5 text-yellow-400" />
                    </div>
                    <div className="mt-2">
                      <span className="text-[28px] lg:text-[34px] font-bold tabular-nums leading-none text-white">
                        {displayUV != null ? displayUV.toFixed(1) : "—"}
                      </span>
                    </div>
                    <div className="space-y-1.5 mt-1.5">
                      <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${displayUV != null ? Math.min(100, (displayUV / 11) * 100) : 0}%`,
                            background: "linear-gradient(90deg, #2DD4BF, #F59E0B, #F43F5E)",
                          }}
                        />
                      </div>
                      <p className="text-[11px] lg:text-xs text-slate-400">{uvCategory(displayUV)}</p>
                    </div>
                  </div>
                </section>

                {/* Evaporative Comfort Spectrum Bar */}
                <section className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 lg:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Evaporative Comfort (Dew Point)
                    </span>
                    <span className="text-[11px] lg:text-xs font-semibold shrink-0" style={{ color: dewInfo.color }}>
                      {dewInfo.label}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full overflow-hidden bg-white/[0.06]">
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(90deg, #2DD4BF 0%, #38BDF8 28%, #F59E0B 58%, #FB923C 80%, #F43F5E 100%)",
                      }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#050A14] shadow-md transition-all duration-500"
                      style={{ left: `${dewInfo.pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] lg:text-[11px] text-slate-500 font-medium">
                    <span>Dry</span>
                    <span>Comfortable</span>
                    <span>Sticky</span>
                    <span>Oppressive</span>
                    <span>Critical</span>
                  </div>
                </section>
              </div>

              {/* Right Column: Action CTA + Precautions + Desktop Guidance Context */}
              <div className="lg:col-span-5 flex flex-col gap-4 lg:gap-5">
                {/* Primary Teal CTA -> Climate History */}
                <button
                  onClick={() => navigate(isPreview ? "/climate/history?preview=1" : "/climate/history")}
                  className="w-full py-3.5 lg:py-4 px-5 rounded-xl bg-teal-400 hover:bg-teal-300 active:scale-[0.99] text-[#051114] font-bold text-[14px] lg:text-[15px] flex items-center justify-center gap-2 transition-all shadow-[0_8px_24px_rgba(45,212,191,0.18)]"
                >
                  <History className="w-4 h-4" />
                  View Climate History
                </button>

                {/* Risk-Tier Preventive Guidance */}
                <section className="rounded-2xl lg:bg-[#0B1324] lg:border lg:border-white/[0.08] lg:p-5 space-y-2.5 lg:space-y-3 flex-1 flex flex-col">
                  <p className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 px-1 lg:px-0">
                    Recommended Precautions
                  </p>
                  <div className="space-y-2.5 lg:space-y-3 flex-1 flex flex-col">
                    {activeGuidance.map(({ icon: Icon, title, detail }) => (
                      <div
                        key={title}
                        className="rounded-2xl bg-[#0B1324] lg:bg-white/[0.03] border border-white/[0.08] lg:border-white/[0.06] p-3.5 lg:p-4 flex items-start gap-3.5 flex-1"
                      >
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                          style={{ background: "rgba(255,255,255,0.06)" }}
                        >
                          <Icon className="w-4 h-4 lg:w-5 lg:h-5" style={{ color: theme.accent }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] lg:text-[14px] font-semibold text-white">{title}</p>
                          <p className="text-[12px] lg:text-[13px] text-slate-400 leading-relaxed mt-0.5">{detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Quiet contextual understanding card on desktop so column ends flush and balanced */}
                <section className="hidden lg:block rounded-2xl bg-white/[0.03] border border-white/[0.07] p-5 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-teal-300">
                    How HidroAlly reads your air
                  </p>
                  <p className="text-[13px] text-slate-400 leading-relaxed">
                    Dry heat raises sweating through temperature alone, while high dew points slow sweat evaporation. HidroAlly weighs RealFeel, humidity, dew point, and UV together so alerts reflect what is really triggering you.
                  </p>
                </section>

                {/* Quiet contextual alert toggle reminder only if notifications denied */}
                {!isPreview && notificationPermission !== "granted" && (
                  <button
                    onClick={requestNotifications}
                    className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] py-3 px-4 flex items-center justify-center gap-2 text-[12px] text-slate-300 font-medium transition-colors"
                  >
                    <Bell className="w-3.5 h-3.5 text-teal-400" />
                    Turn on push notifications for high-risk weather alerts
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default ClimateMonitor;
