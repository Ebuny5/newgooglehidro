import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Thermometer,
  Droplets,
  CloudRain,
  Sun,
  Trash2,
  MapPin,
  CloudSun,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import PageTransition from "@/components/layout/PageTransition";
import { useEpisodes } from "@/hooks/useEpisodes";
import {
  loadClimateHistory,
  clearClimateHistory,
  buildSampleClimateHistory,
  toLocalDateKey,
  type DailyClimateRecord,
} from "@/utils/climateHistoryStore";

type TempUnit = "C" | "F";
const UNIT_STORAGE_KEY = "climateTempUnit";

const toF = (c: number) => (c * 9) / 5 + 32;
const fmtTemp = (c: number, unit: TempUnit) =>
  unit === "F" ? `${toF(c).toFixed(1)}°F` : `${c.toFixed(1)}°C`;

const dewLabel = (dewC: number): string => {
  if (dewC < 12) return "Dry";
  if (dewC < 16) return "Comfortable";
  if (dewC < 20) return "Sticky";
  if (dewC < 22) return "Very muggy";
  return "Oppressive";
};

const RISK_STYLE: Record<
  DailyClimateRecord["worstRisk"],
  { label: string; color: string; bg: string; border: string }
> = {
  low: {
    label: "Low Risk",
    color: "#2DD4BF",
    bg: "rgba(13, 148, 136, 0.14)",
    border: "rgba(45, 212, 191, 0.30)",
  },
  moderate: {
    label: "Moderate",
    color: "#F59E0B",
    bg: "rgba(217, 119, 6, 0.14)",
    border: "rgba(245, 158, 11, 0.32)",
  },
  high: {
    label: "High Risk",
    color: "#FB923C",
    bg: "rgba(234, 88, 12, 0.15)",
    border: "rgba(251, 146, 60, 0.35)",
  },
  extreme: {
    label: "Extreme",
    color: "#F43F5E",
    bg: "rgba(225, 29, 72, 0.15)",
    border: "rgba(244, 63, 94, 0.38)",
  },
};

function formatDayHeading(dateKey: string): string {
  const today = toLocalDateKey(new Date());
  const yesterday = toLocalDateKey(Date.now() - 86400000);
  if (dateKey === today) return "Today";
  if (dateKey === yesterday) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function ClimateHistory() {
  const navigate = useNavigate();
  const { episodes } = useEpisodes();

  const isPreview = useMemo(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1",
    []
  );

  const [unit, setUnit] = useState<TempUnit>(() => {
    try {
      const saved = localStorage.getItem(UNIT_STORAGE_KEY);
      if (saved === "C" || saved === "F") return saved;
      return /en-US/i.test(navigator.language || "") ? "F" : "C";
    } catch {
      return "C";
    }
  });

  const [records, setRecords] = useState<DailyClimateRecord[]>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1"
      ? buildSampleClimateHistory()
      : loadClimateHistory()
  );
  const [confirmClear, setConfirmClear] = useState(false);

  const toggleUnit = (next: TempUnit) => {
    setUnit(next);
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  // Lightly cross-reference any logged episodes or dry days per calendar date
  const episodesByDay = useMemo(() => {
    const map: Record<string, { flares: number; maxHdss: number; dry: boolean }> = {};
    for (const ep of episodes || []) {
      const key = toLocalDateKey((ep as any).datetime || (ep as any).date || (ep as any).created_at);
      if (!key) continue;
      if (!map[key]) map[key] = { flares: 0, maxHdss: 0, dry: false };
      if ((ep as any).is_dry_day) {
        map[key].dry = true;
      } else {
        map[key].flares += 1;
        const sev = Number((ep as any).severity || (ep as any).severityLevel || 0);
        if (sev > map[key].maxHdss) map[key].maxHdss = sev;
      }
    }
    return map;
  }, [episodes]);

  const summary = useMemo(() => {
    if (!records.length) return { days: 0, highDays: 0, avgFeel: 0 };
    const highDays = records.filter((r) => r.worstRisk === "high" || r.worstRisk === "extreme").length;
    const avgFeel = records.reduce((s, r) => s + r.peakRealFeel, 0) / records.length;
    return { days: records.length, highDays, avgFeel };
  }, [records]);

  const handleClear = () => {
    clearClimateHistory();
    setRecords([]);
    setConfirmClear(false);
  };

  return (
    <PageTransition>
      <div
        className="min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden text-white"
        style={{
          background:
            "radial-gradient(60% 40% at 50% 0%, rgba(20, 184, 166, 0.10) 0%, transparent 70%), #050A14",
        }}
      >
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-8 space-y-4 lg:space-y-6">
          {/* Header */}
          <header className="space-y-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(isPreview ? "/climate?preview=1" : "/climate")}
                aria-label="Back to Climate Alerts"
                className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5 text-slate-300" />
              </button>

              <div className="flex-1 min-w-0">
                <h1 className="text-[19px] font-bold tracking-tight text-white leading-tight truncate">
                  Climate History
                </h1>
                <p className="text-[12px] text-slate-400 leading-snug truncate">
                  Daily weather & flare-risk readings
                </p>
              </div>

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
            </div>

            <div className="flex items-center justify-between gap-2">
              {isPreview ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.08em] text-teal-300 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                  Sample preview · Ibadan
                </div>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Saved automatically whenever live weather refreshes
                </span>
              )}

              {!isPreview && records.length > 0 && !confirmClear && (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>

            {confirmClear && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-center justify-between gap-3">
                <p className="text-[12px] text-rose-200">Clear saved weather history?</p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] text-[11px] font-medium text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleClear}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-[11px] font-semibold text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </header>

          {/* Summary Strip */}
          {records.length > 0 && (
            <section className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Days</p>
                <p className="text-[22px] font-bold tabular-nums text-white mt-1 leading-none">{summary.days}</p>
                <p className="text-[10px] text-slate-500 mt-1">Recorded</p>
              </div>
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">High Risk</p>
                <p className="text-[22px] font-bold tabular-nums text-amber-400 mt-1 leading-none">
                  {summary.highDays}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Days peaked</p>
              </div>
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Avg Peak</p>
                <p className="text-[20px] font-bold tabular-nums text-teal-300 mt-1 leading-none">
                  {fmtTemp(summary.avgFeel, unit)}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">RealFeel</p>
              </div>
            </section>
          )}

          {/* Empty State */}
          {records.length === 0 ? (
            <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-8 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-400/10 border border-teal-400/20 flex items-center justify-center">
                <CloudSun className="w-7 h-7 text-teal-300" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-white">No weather history yet</h2>
                <p className="text-[13px] text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Open Climate Alerts with location turned on and HidroAlly will automatically save each day's peak heat, humidity, and risk level here.
                </p>
              </div>
              <button
                onClick={() => navigate("/climate")}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#051114] text-[13px] font-bold transition-colors"
              >
                Back to Climate Alerts
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
              {records.map((rec) => {
                const st = RISK_STYLE[rec.worstRisk];
                const epInfo = episodesByDay[rec.dateKey];
                const isHigh = rec.worstRisk === "high" || rec.worstRisk === "extreme";

                return (
                  <article
                    key={rec.dateKey}
                    className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-[14px] font-bold text-white leading-tight">
                            {formatDayHeading(rec.dateKey)}
                          </h2>
                          {rec.description && (
                            <span className="text-[11px] text-slate-400 capitalize truncate">
                              · {rec.description}
                            </span>
                          )}
                        </div>
                        <p className="inline-flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {rec.city}
                          <span className="text-slate-600 mx-0.5">·</span>
                          {rec.samplesCount} reading{rec.samplesCount === 1 ? "" : "s"}
                        </p>
                      </div>

                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.08em] shrink-0 border whitespace-nowrap"
                        style={{ color: st.color, background: st.bg, borderColor: st.border }}
                      >
                        {isHigh ? (
                          <ShieldAlert className="w-3 h-3" />
                        ) : (
                          <ShieldCheck className="w-3 h-3" />
                        )}
                        {st.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] p-2.5">
                        <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <Thermometer className="w-3 h-3 text-amber-400" /> Feel
                        </div>
                        <p className="text-[13px] font-bold tabular-nums text-white mt-1">
                          {fmtTemp(rec.peakRealFeel, unit)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] p-2.5">
                        <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <Droplets className="w-3 h-3 text-sky-400" /> Hum
                        </div>
                        <p className="text-[13px] font-bold tabular-nums text-white mt-1">
                          {Math.round(rec.peakHumidity)}%
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] p-2.5">
                        <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <CloudRain className="w-3 h-3 text-teal-400" /> Dew
                        </div>
                        <p className="text-[13px] font-bold tabular-nums text-white mt-1">
                          {fmtTemp(rec.maxDewPoint, unit)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] p-2.5">
                        <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <Sun className="w-3 h-3 text-yellow-400" /> UV
                        </div>
                        <p className="text-[13px] font-bold tabular-nums text-white mt-1">
                          {rec.maxUv != null ? Math.min(11, rec.maxUv).toFixed(1) : "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5 text-[11px]">
                      <span className="text-slate-400">
                        Peak air {dewLabel(rec.maxDewPoint).toLowerCase()} · Index {rec.highestScore}
                      </span>

                      {epInfo?.flares ? (
                        <button
                          onClick={() => navigate("/history")}
                          className="text-rose-300 font-medium hover:underline"
                        >
                          {epInfo.flares} flare{epInfo.flares === 1 ? "" : "s"}
                          {epInfo.maxHdss ? ` · HDSS ${epInfo.maxHdss}` : ""}
                        </button>
                      ) : epInfo?.dry ? (
                        <span className="inline-flex items-center gap-1 text-teal-300 font-medium">
                          <Sparkles className="w-3 h-3" /> Dry day
                        </span>
                      ) : (
                        <span className="text-slate-500">No flare logged</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
