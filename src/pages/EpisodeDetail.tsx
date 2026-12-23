import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Trash2,
  Calendar,
  Clock,
  Sparkles,
  Activity,
  MapPin,
  Zap,
  BookOpen,
  Plus,
  History,
  BarChart3,
  ChevronRight,
  Info,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { format } from "date-fns";
import { useEpisodes } from "@/hooks/useEpisodes";
import { cn } from "@/lib/utils";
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

// ── HDSS SEVERITY PALETTE (MATCHES LOG EPISODE) ──────────────────────────────
const HDSS_CONFIG: Record<
  number,
  {
    grade: number;
    hdss: string;
    title: string;
    subtitle: string;
    desc: string;
    emoji: string;
    heroAccent: string;
    pill: string;
    barActive: string;
    softBg: string;
    softBorder: string;
    textAccent: string;
    dot: string;
  }
> = {
  1: {
    grade: 1,
    hdss: "HDSS 1",
    title: "Mild",
    subtitle: "Never noticeable",
    desc: "Sweating is never noticeable and never interferes with daily life.",
    emoji: "💧",
    heroAccent: "from-emerald-500 to-teal-500",
    pill: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
    barActive: "bg-emerald-500 text-white border-emerald-500 shadow-sm",
    softBg: "bg-emerald-50",
    softBorder: "border-emerald-200/80",
    textAccent: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  2: {
    grade: 2,
    hdss: "HDSS 2",
    title: "Moderate",
    subtitle: "Tolerable",
    desc: "Tolerable, but sometimes interferes with daily activities.",
    emoji: "💦",
    heroAccent: "from-amber-400 to-orange-400",
    pill: "bg-amber-500/20 text-amber-200 border-amber-400/40",
    barActive: "bg-amber-500 text-white border-amber-500 shadow-sm",
    softBg: "bg-amber-50",
    softBorder: "border-amber-200/80",
    textAccent: "text-amber-700",
    dot: "bg-amber-500",
  },
  3: {
    grade: 3,
    hdss: "HDSS 3",
    title: "Severe",
    subtitle: "Barely tolerable",
    desc: "Barely tolerable; frequently interferes with daily tasks.",
    emoji: "🌧️",
    heroAccent: "from-orange-500 to-rose-500",
    pill: "bg-orange-500/20 text-orange-200 border-orange-400/40",
    barActive: "bg-orange-500 text-white border-orange-500 shadow-sm",
    softBg: "bg-orange-50",
    softBorder: "border-orange-200/80",
    textAccent: "text-orange-700",
    dot: "bg-orange-500",
  },
  4: {
    grade: 4,
    hdss: "HDSS 4",
    title: "Intolerable",
    subtitle: "Intolerable",
    desc: "Intolerable; constantly interferes with daily activities.",
    emoji: "⛈️",
    heroAccent: "from-rose-500 to-pink-600",
    pill: "bg-rose-500/20 text-rose-200 border-rose-400/40",
    barActive: "bg-rose-600 text-white border-rose-600 shadow-sm",
    softBg: "bg-rose-50",
    softBorder: "border-rose-200/80",
    textAccent: "text-rose-700",
    dot: "bg-rose-500",
  },
};

const BODY_AREA_META: Record<string, { label: string; emoji: string; zone: "primary" | "truncal" }> = {
  palms: { label: "Palms", emoji: "✋", zone: "primary" },
  underarms: { label: "Underarms", emoji: "👕", zone: "primary" },
  soles: { label: "Soles", emoji: "🦶", zone: "primary" },
  feet: { label: "Feet", emoji: "👟", zone: "primary" },
  feet_soles: { label: "Feet & Soles", emoji: "🦶", zone: "primary" },
  face: { label: "Face", emoji: "👤", zone: "primary" },
  scalp: { label: "Scalp", emoji: "🧢", zone: "primary" },
  face_scalp: { label: "Face & Scalp", emoji: "👤", zone: "primary" },
  hands: { label: "Hands", emoji: "👋", zone: "primary" },
  fingers: { label: "Fingers", emoji: "🤚", zone: "primary" },
  toes: { label: "Toes", emoji: "🦶", zone: "primary" },
  legs: { label: "Legs", emoji: "🦵", zone: "primary" },
  head: { label: "Head", emoji: "👤", zone: "truncal" },
  neck: { label: "Neck", emoji: "🧣", zone: "truncal" },
  trunk: { label: "Trunk / Full Torso", emoji: "👕", zone: "truncal" },
  chest: { label: "Chest", emoji: "🫁", zone: "truncal" },
  back: { label: "Back", emoji: "🥋", zone: "truncal" },
  groin: { label: "Groin", emoji: "🩲", zone: "truncal" },
  thighs: { label: "Thighs", emoji: "🦵", zone: "truncal" },
  entire_body: { label: "Entire Body", emoji: "🌐", zone: "truncal" },
};

const TRIGGER_STYLES: Record<string, { label: string; badge: string; dot: string }> = {
  environment: { label: "Environment", badge: "bg-sky-50 border-sky-200/90 text-sky-900", dot: "bg-sky-500" },
  environmental: { label: "Environment", badge: "bg-sky-50 border-sky-200/90 text-sky-900", dot: "bg-sky-500" },
  situational: { label: "Situational", badge: "bg-sky-50 border-sky-200/90 text-sky-900", dot: "bg-sky-500" },
  social: { label: "Social", badge: "bg-rose-50 border-rose-200/90 text-rose-900", dot: "bg-rose-500" },
  emotional: { label: "Emotional", badge: "bg-rose-50 border-rose-200/90 text-rose-900", dot: "bg-rose-500" },
  physical: { label: "Physical", badge: "bg-orange-50 border-orange-200/90 text-orange-900", dot: "bg-orange-500" },
  dietary: { label: "Dietary", badge: "bg-amber-50 border-amber-200/90 text-amber-900", dot: "bg-amber-500" },
  lifestyle: { label: "Lifestyle", badge: "bg-orange-50 border-orange-200/90 text-orange-900", dot: "bg-orange-500" },
  medication: { label: "Medication", badge: "bg-purple-50 border-purple-200/90 text-purple-900", dot: "bg-purple-500" },
  medical: { label: "Medical", badge: "bg-purple-50 border-purple-200/90 text-purple-900", dot: "bg-purple-500" },
  systemic: { label: "Systemic", badge: "bg-purple-50 border-purple-200/90 text-purple-900", dot: "bg-purple-500" },
  spontaneous: { label: "Spontaneous", badge: "bg-slate-100 border-slate-200 text-slate-800", dot: "bg-slate-500" },
  custom: { label: "Custom", badge: "bg-violet-50 border-violet-200/90 text-violet-900", dot: "bg-violet-500" },
};

const formatAreaFallback = (raw: string) =>
  raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const EpisodeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { episodes, loading, deleteEpisode } = useEpisodes();

  if (loading) {
    return (
      <AppLayout>
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 space-y-5">
          <div className="h-48 bg-slate-200/70 rounded-3xl animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-slate-200/60 rounded-2xl animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 h-56 bg-slate-200/60 rounded-3xl animate-pulse" />
            <div className="lg:col-span-5 h-56 bg-slate-200/60 rounded-3xl animate-pulse" />
          </div>
        </div>
      </AppLayout>
    );
  }

  const episode = episodes.find((ep) => ep.id === id);

  if (!episode) {
    return (
      <AppLayout>
        <div className="w-full max-w-lg mx-auto px-4 pt-16 pb-20">
          <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-3xl">
              🔍
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Episode not found</h2>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                This episode record doesn&apos;t exist or may have been deleted from your history.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors"
              >
                Back to History
              </button>
              <button
                type="button"
                onClick={() => navigate("/log-episode")}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition-colors"
              >
                Log New Episode
              </button>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  const isDryDay = Boolean(episode.is_dry_day);
  const sevKey = Math.min(4, Math.max(1, episode.severityLevel || 1));
  const severity = HDSS_CONFIG[sevKey] ?? HDSS_CONFIG[1];

  const primaryAreas = episode.bodyAreas.filter((a) => BODY_AREA_META[a]?.zone === "primary");
  const otherAreas = episode.bodyAreas.filter((a) => BODY_AREA_META[a]?.zone !== "primary");

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/70 lg:bg-transparent pb-28 lg:pb-12">
        <div className="w-full max-w-5xl mx-auto px-0 sm:px-4 lg:px-6 lg:pt-2 space-y-5">

          {/* ── CLINICAL HERO HEADER ───────────────────────────────────────── */}
          <div className="w-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white pt-5 pb-7 px-5 sm:px-7 rounded-b-[2rem] sm:rounded-3xl shadow-xl border border-white/10">
            {/* Top controls row */}
            <div className="flex items-center justify-between gap-3 mb-6">
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to History
              </button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-300/25 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Episode?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently remove this record from your episode history and clinical insights.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
                      onClick={async () => {
                        if (id) {
                          await deleteEpisode(id);
                          navigate("/history");
                        }
                      }}
                    >
                      Delete Permanently
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            {/* Date + Severity display */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
              <div className="space-y-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border",
                    isDryDay
                      ? "text-teal-200 bg-teal-500/20 border-teal-400/40"
                      : severity.pill
                  )}
                >
                  {isDryDay ? (
                    <>
                      <Sparkles className="h-3 w-3" /> Dry Mode Record
                    </>
                  ) : (
                    <>✦ Episode Record · {severity.hdss}</>
                  )}
                </span>

                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                  {format(episode.datetime, "EEEE, MMMM d, yyyy")}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-teal-300" />
                    {format(episode.datetime, "MMM d, yyyy")}
                  </span>
                  <span className="text-white/25">•</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-teal-300">
                    <Clock className="h-3.5 w-3.5" />
                    {format(episode.datetime, "h:mm a")}
                  </span>
                </div>
              </div>

              {/* Right severity highlight card */}
              <div
                className={cn(
                  "inline-flex items-center gap-3.5 rounded-2xl px-4 py-3.5 border border-white/15 bg-gradient-to-br shadow-lg shrink-0",
                  isDryDay ? "from-teal-500 to-emerald-500" : severity.heroAccent
                )}
              >
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shrink-0">
                  {isDryDay ? "✨" : severity.emoji}
                </div>
                <div className="pr-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/85">
                    {isDryDay ? "Maintenance Day" : severity.hdss}
                  </p>
                  <p className="text-base font-extrabold text-white leading-tight">
                    {isDryDay ? "Dry Day" : `${severity.title}`}
                  </p>
                  <p className="text-xs text-white/90">
                    {isDryDay ? "Zero active sweating" : severity.subtitle}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 sm:px-0 space-y-5">
            {/* ── SUMMARY STATS STRIP ──────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className={cn("rounded-2xl p-4 border shadow-xs flex items-center gap-3.5 bg-white", isDryDay ? "border-teal-200/80" : severity.softBorder)}>
                <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", isDryDay ? "bg-teal-50 text-teal-600" : `${severity.softBg} ${severity.textAccent}`)}>
                  {isDryDay ? <Sparkles className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    {isDryDay ? "Status" : "Severity Grade"}
                  </p>
                  <p className="text-base font-extrabold text-slate-900 truncate">
                    {isDryDay ? "Dry / Therapy Active" : `${severity.hdss} · ${severity.title}`}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl p-4 border border-slate-200/80 bg-white shadow-xs flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Affected Areas
                  </p>
                  <p className="text-base font-extrabold text-slate-900">
                    {episode.bodyAreas.length} {episode.bodyAreas.length === 1 ? "zone" : "zones"} logged
                  </p>
                </div>
              </div>

              <div className="rounded-2xl p-4 border border-slate-200/80 bg-white shadow-xs flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <Zap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Suspected Triggers
                  </p>
                  <p className="text-base font-extrabold text-slate-900">
                    {episode.triggers.length} {episode.triggers.length === 1 ? "trigger" : "triggers"} logged
                  </p>
                </div>
              </div>
            </div>

            {/* ── MAIN 2-COLUMN CONTENT GRID ───────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

              {/* LEFT COLUMN: AREAS + TRIGGERS */}
              <div className="lg:col-span-7 space-y-5">

                {/* AFFECTED BODY AREAS */}
                <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                        <MapPin className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-base font-bold text-slate-900">Affected Body Areas</h2>
                        <p className="text-xs text-slate-500">Anatomical zones recorded during this entry</p>
                      </div>
                    </div>
                  </div>

                  {episode.bodyAreas.length === 0 ? (
                    <div className="rounded-2xl bg-teal-50/70 border border-teal-200/70 p-4 text-sm text-teal-900">
                      {isDryDay
                        ? "No sweating zones logged — recorded as a dry or maintenance day."
                        : "No specific body areas were recorded for this episode."}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {primaryAreas.length > 0 && (
                        <div className="rounded-2xl bg-emerald-50/75 border border-emerald-200/80 p-4 space-y-2.5">
                          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">
                            Primary Focal Zones
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {primaryAreas.map((area) => {
                              const meta = BODY_AREA_META[area];
                              return (
                                <span
                                  key={area}
                                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-emerald-300/80 text-sm font-semibold text-emerald-950 shadow-2xs"
                                >
                                  <span className="text-base">{meta?.emoji ?? "📍"}</span>
                                  <span>{meta?.label ?? formatAreaFallback(area)}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {otherAreas.length > 0 && (
                        <div className="rounded-2xl bg-amber-50/75 border border-amber-200/80 p-4 space-y-2.5">
                          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-800">
                            Secondary, Truncal &amp; Custom Zones
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {otherAreas.map((area) => {
                              const meta = BODY_AREA_META[area];
                              return (
                                <span
                                  key={area}
                                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-amber-300/80 text-sm font-semibold text-amber-950 shadow-2xs"
                                >
                                  <span className="text-base">{meta?.emoji ?? "📍"}</span>
                                  <span>{meta?.label ?? formatAreaFallback(area)}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* LOGGED TRIGGERS */}
                <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-2xl bg-violet-50 border border-violet-200/70 text-violet-600 flex items-center justify-center shrink-0">
                      <Zap className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Suspected Triggers</h2>
                      <p className="text-xs text-slate-500">Contributors tagged alongside this entry</p>
                    </div>
                  </div>

                  {episode.triggers.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4 text-sm text-slate-600">
                      {isDryDay
                        ? "Dry maintenance entry — no flare-up triggers recorded."
                        : "No specific triggers were tagged for this episode."}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      {episode.triggers.map((trigger, index) => {
                        const rawType = String(trigger?.type ?? "custom").toLowerCase();
                        const style = TRIGGER_STYLES[rawType] ?? TRIGGER_STYLES.custom;
                        return (
                          <div
                            key={`${trigger?.value || trigger?.label || index}-${index}`}
                            className={cn(
                              "inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs sm:text-sm font-semibold",
                              style.badge
                            )}
                          >
                            <span className={cn("w-2 h-2 rounded-full shrink-0", style.dot)} />
                            <span>{trigger?.label || trigger?.value || "Unknown trigger"}</span>
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 pl-0.5">
                              {style.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* RIGHT COLUMN: NOTEBOOK NOTES + HDSS SCALE + QUICK ACTIONS */}
              <div className="lg:col-span-5 space-y-5">

                {/* EPISODE NOTES (LINED NOTEBOOK SHEET) */}
                <section className="relative rounded-l-xl rounded-r-3xl overflow-hidden bg-[#fffdf6] border border-amber-200/90 border-r-[6px] border-r-amber-100 shadow-xs">
                  {/* Spiral binding edge */}
                  <div className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-slate-200/90 via-slate-100 to-transparent border-r border-rose-300/70 flex flex-col items-center justify-evenly py-3 pointer-events-none">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span
                        key={i}
                        className="w-2.5 h-2.5 rounded-full bg-slate-700/80 border-2 border-slate-300"
                      />
                    ))}
                  </div>

                  <div className="pl-11 pr-5 pt-4 pb-2.5 border-b border-rose-200/70 bg-[#fffaf0] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-indigo-600" />
                      <h2 className="text-sm font-bold text-slate-900">Episode Notes</h2>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {format(episode.datetime, "MMM d")}
                    </span>
                  </div>

                  <div className="pl-11 pr-5 py-4 min-h-[120px] bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_27px,rgba(148,163,184,0.25)_27px,rgba(148,163,184,0.25)_28px)]">
                    {episode.notes && episode.notes.trim().length > 0 ? (
                      <p className="text-sm text-slate-800 leading-[28px] whitespace-pre-wrap break-words">
                        {episode.notes}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-400 italic leading-[28px]">
                        No optional notes were recorded for this entry.
                      </p>
                    )}
                  </div>
                </section>

                {/* HDSS SCALE CONTEXT */}
                {!isDryDay && (
                  <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900">HDSS Scale Context</h2>
                      <span className={cn("text-[11px] font-bold px-2.5 py-0.5 rounded-full border", severity.softBg, severity.softBorder, severity.textAccent)}>
                        {severity.hdss}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {[1, 2, 3, 4].map((grade) => {
                        const cfg = HDSS_CONFIG[grade];
                        const isActive = grade === sevKey;
                        return (
                          <div
                            key={grade}
                            className={cn(
                              "rounded-xl py-2.5 px-2 border text-center transition-all",
                              isActive
                                ? cfg.barActive
                                : "bg-slate-50 border-slate-200/80 text-slate-400"
                            )}
                          >
                            <p className="text-xs font-extrabold">{grade}</p>
                            <p className="text-[10px] font-semibold truncate">{cfg.title}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                      <Info className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span>{severity.desc}</span>
                    </div>
                  </section>
                )}

                {/* QUICK NAVIGATION */}
                <section className="rounded-3xl bg-white border border-slate-200/80 shadow-xs p-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => navigate("/log-episode")}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity shadow-xs"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Log New Episode
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-80" />
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate("/history")}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold transition-colors"
                    >
                      <History className="h-3.5 w-3.5" />
                      All History
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/insights")}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold transition-colors"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Insights
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default EpisodeDetail;
