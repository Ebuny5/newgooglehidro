import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  Zap,
  SlidersHorizontal,
} from "lucide-react";
import { format } from "date-fns";
import PageTransition from "@/components/layout/PageTransition";
import { useEpisodes } from "@/hooks/useEpisodes";
import { canonArea } from "@/features/insights/insightsAnalytics";
import { buildSamplePreviewEpisodes } from "@/features/insights/samplePreviewData";
import { TRIGGER_INDEX } from "@/features/insights/insightEngine";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type FilterMode = "all" | "flares" | "dry" | "severe";
type SortMode = "newest" | "oldest" | "severity-high" | "severity-low";

const HDSS_META: Record<
  number,
  { label: string; short: string; color: string; bg: string; border: string; bar: string }
> = {
  1: {
    label: "HDSS 1 · Mild",
    short: "Mild",
    color: "#2DD4BF",
    bg: "rgba(13, 148, 136, 0.14)",
    border: "rgba(45, 212, 191, 0.32)",
    bar: "#2DD4BF",
  },
  2: {
    label: "HDSS 2 · Moderate",
    short: "Moderate",
    color: "#38BDF8",
    bg: "rgba(2, 132, 199, 0.14)",
    border: "rgba(56, 189, 248, 0.32)",
    bar: "#38BDF8",
  },
  3: {
    label: "HDSS 3 · Barely Tolerable",
    short: "Barely Tolerable",
    color: "#F59E0B",
    bg: "rgba(217, 119, 6, 0.14)",
    border: "rgba(245, 158, 11, 0.34)",
    bar: "#F59E0B",
  },
  4: {
    label: "HDSS 4 · Intolerable",
    short: "Intolerable",
    color: "#F43F5E",
    bg: "rgba(225, 29, 72, 0.15)",
    border: "rgba(244, 63, 94, 0.36)",
    bar: "#F43F5E",
  },
};

function triggerDisplay(trigger: any): string {
  const raw =
    typeof trigger === "string"
      ? trigger
      : trigger?.label || trigger?.value || trigger?.id || "";
  if (!raw) return "";
  const idx = TRIGGER_INDEX[raw];
  if (idx?.label) return idx.label;
  return String(raw)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function History() {
  const navigate = useNavigate();
  const { episodes: realEpisodes, loading, error, refetch, deleteEpisode } = useEpisodes();

  const isPreview = useMemo(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1",
    []
  );

  const episodes = useMemo(() => {
    if (isPreview) {
      return buildSamplePreviewEpisodes().map((e) => ({
        ...e,
        notes: e.is_dry_day ? "Stayed cool indoors and kept well hydrated." : "",
      })) as any[];
    }
    return realEpisodes;
  }, [isPreview, realEpisodes]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("newest");

  const stats = useMemo(() => {
    const flares = episodes.filter((e) => !e.is_dry_day);
    const dryDays = episodes.filter((e) => e.is_dry_day).length;
    const severities = flares.map((e) => Number(e.severityLevel || e.severity || 0)).filter(Boolean);
    const avgHdss = severities.length
      ? Math.round((severities.reduce((a, b) => a + b, 0) / severities.length) * 10) / 10
      : null;
    return { total: episodes.length, flares: flares.length, dryDays, avgHdss };
  }, [episodes]);

  const filteredEpisodes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return episodes
      .filter((ep) => {
        if (filterMode === "flares" && ep.is_dry_day) return false;
        if (filterMode === "dry" && !ep.is_dry_day) return false;
        if (filterMode === "severe") {
          const sev = Number(ep.severityLevel || ep.severity || 0);
          if (ep.is_dry_day || sev < 3) return false;
        }
        if (!q) return true;
        const notesMatch = (ep.notes || "").toLowerCase().includes(q);
        const areaMatch = (ep.bodyAreas || ep.body_areas || []).some((a: string) => {
          const label = canonArea(a)?.label || a;
          return String(label).toLowerCase().includes(q);
        });
        const trigMatch = (ep.triggers || []).some((t: any) =>
          triggerDisplay(t).toLowerCase().includes(q)
        );
        return notesMatch || areaMatch || trigMatch;
      })
      .sort((a, b) => {
        const ta = new Date(a.datetime).getTime();
        const tb = new Date(b.datetime).getTime();
        const sa = Number(a.severityLevel || a.severity || 0);
        const sb = Number(b.severityLevel || b.severity || 0);
        if (sortBy === "oldest") return ta - tb;
        if (sortBy === "severity-high") return sb - sa || tb - ta;
        if (sortBy === "severity-low") return sa - sb || tb - ta;
        return tb - ta;
      });
  }, [episodes, searchTerm, filterMode, sortBy]);

  // Group chronologically by month when sorted by date
  const grouped = useMemo(() => {
    if (sortBy === "severity-high" || sortBy === "severity-low") {
      return [{ label: "Sorted by Severity", items: filteredEpisodes }];
    }
    const map = new Map<string, any[]>();
    for (const ep of filteredEpisodes) {
      const dt = new Date(ep.datetime);
      const label = format(dt, "MMMM yyyy");
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(ep);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [filteredEpisodes, sortBy]);

  const shellStyle = {
    background:
      "radial-gradient(55% 40% at 50% 0%, rgba(109, 40, 217, 0.14) 0%, transparent 72%), radial-gradient(40% 35% at 90% 80%, rgba(20, 184, 166, 0.08) 0%, transparent 70%), #050A14",
  };

  if (!isPreview && loading) {
    return (
      <PageTransition>
        <div className="min-h-[100dvh] w-full text-white" style={shellStyle}>
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 space-y-4">
            <h1 className="text-2xl font-bold tracking-tight">Episode History</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl bg-[#0B1324] border border-white/[0.06]" />
              ))}
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  if (!isPreview && error) {
    return (
      <PageTransition>
        <div className="min-h-[100dvh] w-full text-white" style={shellStyle}>
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28">
            <div className="rounded-2xl bg-[#0B1324] border border-rose-500/30 p-8 text-center space-y-4">
              <h2 className="text-lg font-bold text-rose-300">Unable to load episodes</h2>
              <p className="text-sm text-slate-400">{error}</p>
              <button
                onClick={refetch}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-teal-400 text-[#051114] text-sm font-bold"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-[100dvh] w-full max-w-[100vw] overflow-x-hidden text-white" style={shellStyle}>
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-8 space-y-5">
          {/* Header */}
          <header className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => (window.history.length > 2 ? navigate(-1) : navigate("/home"))}
                aria-label="Go back"
                className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-center transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5 text-slate-300" />
              </button>
              <div className="min-w-0">
                <h1 className="text-[19px] lg:text-2xl font-bold tracking-tight text-white leading-tight truncate">
                  Episode History
                </h1>
                <p className="text-[12px] lg:text-[13px] text-slate-400 leading-snug truncate">
                  Your logged flares, triggers & dry days
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate("/log-episode")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 active:scale-[0.99] text-[#051114] text-xs sm:text-[13px] font-bold transition-all shadow-[0_8px_24px_rgba(45,212,191,0.18)] shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Log Episode</span>
            </button>
          </header>

          {isPreview && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.08em] text-teal-300">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              Sample preview · {episodes.length} entries
            </div>
          )}

          {/* 4-stat Summary Strip */}
          {episodes.length > 0 && (
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:gap-3.5">
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5 lg:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Total Logs
                </p>
                <p className="text-[22px] lg:text-[26px] font-bold tabular-nums text-white mt-1 leading-none">
                  {stats.total}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">All entries</p>
              </div>
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5 lg:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Flare-Ups
                </p>
                <p className="text-[22px] lg:text-[26px] font-bold tabular-nums text-amber-400 mt-1 leading-none">
                  {stats.flares}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Logged episodes</p>
              </div>
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5 lg:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Dry Days
                </p>
                <p className="text-[22px] lg:text-[26px] font-bold tabular-nums text-teal-300 mt-1 leading-none">
                  {stats.dryDays}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Calm wins</p>
              </div>
              <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5 lg:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Avg HDSS
                </p>
                <p className="text-[22px] lg:text-[26px] font-bold tabular-nums text-violet-300 mt-1 leading-none">
                  {stats.avgHdss != null ? stats.avgHdss.toFixed(1) : "—"}
                </p>
                <p className="text-[10px] text-slate-500 mt-1">Out of 4.0</p>
              </div>
            </section>
          )}

          {/* Search, Filter Pills & Sort Bar */}
          <section className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-3.5 lg:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search body area, trigger, or note..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[13px] text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400/50 transition-colors"
                />
              </div>

              <div className="relative sm:w-44 shrink-0">
                <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  aria-label="Sort episodes"
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[12px] font-medium text-slate-200 focus:outline-none focus:border-teal-400/50 appearance-none cursor-pointer"
                >
                  <option value="newest" className="bg-[#0B1324] text-white">Newest first</option>
                  <option value="oldest" className="bg-[#0B1324] text-white">Oldest first</option>
                  <option value="severity-high" className="bg-[#0B1324] text-white">Highest HDSS</option>
                  <option value="severity-low" className="bg-[#0B1324] text-white">Lowest HDSS</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  { id: "all", label: "All Logs" },
                  { id: "flares", label: "Flare-Ups" },
                  { id: "dry", label: "Dry Days" },
                  { id: "severe", label: "HDSS 3–4" },
                ] as { id: FilterMode; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterMode(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-all ${
                    filterMode === f.id
                      ? "bg-teal-400/15 border-teal-400/40 text-teal-300"
                      : "bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </section>

          {/* Episode List / Empty State */}
          {filteredEpisodes.length === 0 ? (
            <div className="rounded-2xl bg-[#0B1324] border border-white/[0.08] p-10 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-500/10 border border-violet-400/20 flex items-center justify-center">
                <Calendar className="w-7 h-7 text-violet-300" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-white">No matching entries</h2>
                <p className="text-[13px] text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {episodes.length === 0
                    ? "Start logging flares or dry days to uncover your personal triggers and unlock your clinical report."
                    : "Try clearing your search or choosing a different filter above."}
                </p>
              </div>
              <button
                onClick={() => navigate("/log-episode")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#051114] text-[13px] font-bold transition-colors"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Log Your First Episode
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.map((group) => (
                <section key={group.label} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      {group.label}
                    </h2>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {group.items.length} {group.items.length === 1 ? "entry" : "entries"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                    {group.items.map((ep) => {
                      const dt = new Date(ep.datetime);
                      const isDry = Boolean(ep.is_dry_day);
                      const sev = Math.min(4, Math.max(1, Number(ep.severityLevel || ep.severity || 1)));
                      const meta = HDSS_META[sev] || HDSS_META[2];
                      const areaLabels = Array.from(
                        new Set(
                          (ep.bodyAreas || ep.body_areas || [])
                            .map((a: string) => canonArea(a)?.label || a)
                            .filter(Boolean)
                        )
                      ) as string[];
                      const triggerLabels = Array.from(
                        new Set((ep.triggers || []).map(triggerDisplay).filter(Boolean))
                      ) as string[];

                      return (
                        <article
                          key={ep.id}
                          onClick={() => {
                            if (!isPreview) navigate(`/episode/${ep.id}`);
                          }}
                          className={`group relative overflow-hidden rounded-2xl bg-[#0B1324] border border-white/[0.08] p-4 transition-all ${
                            isPreview
                              ? ""
                              : "cursor-pointer hover:border-white/[0.16] hover:bg-[#0E1830]"
                          }`}
                        >
                          {/* Subtle left accent bar */}
                          <span
                            className="absolute left-0 top-0 bottom-0 w-1"
                            style={{ background: isDry ? "#2DD4BF" : meta.bar }}
                          />

                          <div className="pl-2 space-y-3">
                            {/* Top Row: Date + Time + Severity Pill */}
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="min-w-0">
                                <h3 className="text-[14px] font-bold text-white leading-snug truncate">
                                  {format(dt, "EEE, MMM d, yyyy")}
                                </h3>
                                <p className="inline-flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                                  <Clock className="w-3 h-3 text-slate-500" />
                                  {format(dt, "h:mm a")}
                                </p>
                              </div>

                              {isDry ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] shrink-0 border whitespace-nowrap text-teal-300 bg-teal-400/10 border-teal-400/30">
                                  <Sparkles className="w-3 h-3" />
                                  Dry Day
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] shrink-0 border whitespace-nowrap"
                                  style={{ color: meta.color, background: meta.bg, borderColor: meta.border }}
                                >
                                  {meta.label}
                                </span>
                              )}
                            </div>

                            {/* Areas & Triggers (subtle compact metadata rows) */}
                            {!isDry && (areaLabels.length > 0 || triggerLabels.length > 0) && (
                              <div className="space-y-1.5 text-[12px]">
                                {areaLabels.length > 0 && (
                                  <div className="flex items-center gap-1.5 text-slate-300">
                                    <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                                    <span className="truncate">
                                      {areaLabels.slice(0, 3).join(", ")}
                                      {areaLabels.length > 3 ? ` +${areaLabels.length - 3}` : ""}
                                    </span>
                                  </div>
                                )}
                                {triggerLabels.length > 0 && (
                                  <div className="flex items-center gap-1.5 text-slate-400">
                                    <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                    <span className="truncate">
                                      {triggerLabels.slice(0, 2).join(" · ")}
                                      {triggerLabels.length > 2 ? ` +${triggerLabels.length - 2}` : ""}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                            {ep.notes && (
                              <p className="text-[12px] text-slate-400 leading-relaxed line-clamp-2">
                                {ep.notes}
                              </p>
                            )}

                            {/* Footer Row */}
                            {!isPreview && (
                              <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <button
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-400 transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Delete
                                    </button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-2xl bg-[#0B1324] border border-white/[0.10] text-white">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle className="text-white">Delete this entry?</AlertDialogTitle>
                                      <AlertDialogDescription className="text-slate-400">
                                        This action cannot be undone and will permanently remove this record from your history.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel className="rounded-xl bg-white/[0.06] border-white/[0.10] text-slate-200 hover:bg-white/[0.10]">
                                        Cancel
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        className="rounded-xl bg-rose-500 hover:bg-rose-600 text-white"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteEpisode(ep.id);
                                        }}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>

                                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-teal-300 group-hover:translate-x-0.5 transition-transform">
                                  View details <ChevronRight className="w-3.5 h-3.5" />
                                </span>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
