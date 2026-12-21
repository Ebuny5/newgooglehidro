/**
 * Dashboard.tsx  (src/pages/Dashboard.tsx)  The ANALYTICS page, "Lagoon" v2.
 * Same shared calculation as Insights (buildInsightsViewModel). HDSS is always a
 * whole grade. Areas are shown exactly as the patient logged them (no grouping).
 */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ChevronRight, PlusCircle, Sparkles, X } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { useEpisodes } from "@/hooks/useEpisodes";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useEngagement } from "@/hooks/useEngagement";
import { buildInsightsViewModel } from "@/features/insights/insightsAnalytics";
import { hdssRound } from "@/features/insights/insightEngine";
import {
  buildBuckets, buildCalendar, consistency, describeRow, summaryItems, timeGrid, TIME_ROWS, GRADE_COLOR, GRADE_NAME, DRY_COLOR,
  type Bucket, type CalCell, type Period,
} from "@/features/insights/analyticsSeries";
import { Bar, Line, ComposedChart, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { buildSamplePreviewEpisodes } from "@/features/insights/samplePreviewData";

const DISPLAY = "'Fraunces', Georgia, serif";
const BODY = "'DM Sans', system-ui, sans-serif";
const INK = "#0b3b3a", MUTED = "#3f6f6c";
const PIE = ["#e11d48", "#7c3aed", "#0d9488", "#0284c7", "#db2777", "#ea580c", "#4d7c0f", "#64748b"];
const TONE: Record<string, string> = { teal: "#0f766e", violet: "#7c3aed", pink: "#db2777", green: "#15803d", amber: "#b45309" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PAGE_BG = "radial-gradient(50% 30% at 50% 0%, rgba(111,66,193,0.04) 0%, transparent 70%), #F3F6FA";
const pct = (x: number) => `${Math.round(x * 100)}%`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const gradeInk = (g: number) => (g <= 2 ? INK : "#fff");
const declaredFrom = (d?: string | null) => (/primary/i.test(d || "") ? "primary" : /secondary/i.test(d || "") ? "secondary" : "unsure") as "primary" | "secondary" | "unsure";

function Panel({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        obs.disconnect();
      }
    }, { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`rounded-[22px] backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 sm:p-6 transition-all duration-700 ease-out ${className}`}
      style={{
        ...style,
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(24px)",
      }}
    >
      {children}
    </section>
  );
}

const Title = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-4 text-center">
    <h3 className="text-xl font-semibold leading-snug" style={{ fontFamily: DISPLAY, color: INK }}>{children}</h3>
    {sub && <p className="text-sm mt-0.5" style={{ color: MUTED }}>{sub}</p>}
  </div>
);
const Tile = ({ bg, fg, label, value, sub }: { bg: string; fg: string; label: string; value: string; sub?: string }) => (
  <div className="rounded-[24px] p-4 shadow-md min-h-[112px] flex flex-col" style={{ background: bg, color: fg }}>
    <p className="text-xs font-semibold opacity-90">{label}</p>
    <p className="text-4xl font-semibold leading-none mt-1" style={{ fontFamily: DISPLAY }}>{value}</p>
    {sub && <p className="text-sm mt-auto pt-2 opacity-95 leading-snug">{sub}</p>}
  </div>
);

function Popup({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5" style={{ background: "rgba(11,59,58,.40)" }} onClick={onClose}>
      <div className="w-full max-w-sm max-h-[80vh] overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl" style={{ fontFamily: BODY, color: INK }} onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-2">
          <h4 className="text-xl font-semibold leading-snug" style={{ fontFamily: DISPLAY }}>{title}</h4>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-full bg-teal-50 shrink-0"><X className="h-4 w-4" /></button>
        </div>
        <div className="text-[15px] leading-relaxed space-y-2.5">{children}</div>
        <button onClick={onClose} className="mt-4 w-full py-3 rounded-2xl text-white font-semibold" style={{ background: "#0f766e" }}>Got it</button>
      </div>
    </div>
  );
}

/** One logged entry, organised: time + grade, then Affected areas, then Triggers as separate chips. */
function EntryCard({ row }: { row: any }) {
  const d = describeRow(row);
  return (
    <li className="rounded-2xl border border-teal-100 bg-white p-3.5 space-y-2.5 list-none">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[15px]">{d.when}</span>
        {d.dry
          ? <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-white" style={{ background: DRY_COLOR }}>Dry day</span>
          : <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: GRADE_COLOR[d.grade - 1], color: gradeInk(d.grade) }}>HDSS {d.grade}</span>}
      </div>
      {!d.dry && d.areas.length > 0 && (
        <div><p className="text-xs font-semibold" style={{ color: TONE.teal }}>Affected areas</p>
          <div className="flex flex-wrap gap-1.5 mt-1">{d.areas.map(a => <span key={a} className="text-[13px] px-2.5 py-1 rounded-full bg-teal-50 font-medium" style={{ color: "#115e59" }}>{a}</span>)}</div></div>)}
      {!d.dry && d.triggers.length > 0 && (
        <div><p className="text-xs font-semibold" style={{ color: TONE.violet }}>Triggers</p>
          <div className="flex flex-wrap gap-1.5 mt-1">{d.triggers.map(t => <span key={t} className="text-[13px] px-2.5 py-1 rounded-full bg-violet-50 font-medium" style={{ color: "#5b21b6" }}>{t}</span>)}</div></div>)}
    </li>
  );
}

const HDSS_SHORT_MEANING: Record<number, string> = {
  1: "Noticeable, never interferes with daily activities",
  2: "Tolerable, sometimes interferes with daily activities",
  3: "Barely tolerable, frequently interferes with daily activities",
  4: "Intolerable, always interferes with daily activities",
};

function ChartTooltip({ active, payload, target }: { active?: boolean; payload?: any[]; target: "bars" | "severity" }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  if (target === "severity") {
    const avg = row["Avg Severity"];
    if (avg == null) return null;
    return (
      <div className="rounded-2xl bg-white border border-purple-200 shadow-xl px-3.5 py-2.5 text-xs" style={{ color: INK }}>
        <p className="font-semibold text-purple-900 mb-1">{cap(row.full || row.name)}</p>
        <div className="flex items-center gap-2 font-semibold text-purple-700">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600 shrink-0" />
          <span>Average Severity: HDSS {avg}</span>
        </div>
        <p className="text-[11px] text-purple-600 mt-0.5">{GRADE_NAME[avg - 1]}</p>
      </div>
    );
  }

  const barItems = payload.filter((p) => p.dataKey !== "Avg Severity" && Number(p.value) > 0);
  return (
    <div className="rounded-2xl bg-white border border-teal-100 shadow-xl px-3.5 py-2.5 text-xs" style={{ color: INK }}>
      <p className="font-semibold mb-1">{cap(row.full || row.name)}</p>
      {barItems.length > 0 ? (
        <div className="space-y-1">
          {barItems.map((it) => (
            <div key={it.dataKey} className="flex items-center justify-between gap-4 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: it.color }} />
                {it.name}
              </span>
              <span className="font-bold tabular-nums">{it.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: MUTED }}>No entries logged</p>
      )}
    </div>
  );
}

// Recharts Composed Chart: Stacked Severity Bars + Connected Average Severity Line
function GroupedChart({
  buckets,
  period,
  sel,
  selKind,
  onBarSelect,
  onSeveritySelect,
}: {
  buckets: Bucket[];
  period: Period;
  sel: number | null;
  selKind: "bars" | "severity";
  onBarSelect: (i: number) => void;
  onSeveritySelect: (i: number) => void;
}) {
  const [hoverTarget, setHoverTarget] = useState<"bars" | "severity">("bars");
  const lastDotTapRef = useRef<number>(0);

  const data = buckets.map((b, i) => {
    const totalEps = (b.byGrade[0] || 0) + (b.byGrade[1] || 0) + (b.byGrade[2] || 0) + (b.byGrade[3] || 0);
    const weightedSum = (b.byGrade[0] || 0) * 1 + (b.byGrade[1] || 0) * 2 + (b.byGrade[2] || 0) * 3 + (b.byGrade[3] || 0) * 4;
    const avgSeverity = totalEps > 0 ? hdssRound(weightedSum / totalEps) : null;
    return {
      name: b.label,
      sub: b.sub,
      full: b.full,
      index: i,
      "HDSS 1": b.byGrade[0] || 0,
      "HDSS 2": b.byGrade[1] || 0,
      "HDSS 3": b.byGrade[2] || 0,
      "HDSS 4": b.byGrade[3] || 0,
      "Dry Days": b.dry || 0,
      "Avg Severity": avgSeverity,
    };
  });

  const maxLeft = Math.max(
    1,
    ...data.map((d) => {
      const epSum = d["HDSS 1"] + d["HDSS 2"] + d["HDSS 3"] + d["HDSS 4"];
      return period === "days" ? epSum + d["Dry Days"] : Math.max(epSum, d["Dry Days"]);
    }),
  );
  const leftTop = maxLeft === 1 ? 2 : maxLeft;
  const leftTicks = Array.from({ length: leftTop + 1 }, (_, i) => i);

  const renderSeverityDot = (isActive: boolean) => (props: any) => {
    const { cx, cy, payload, value, index } = props;
    if (value == null || cx == null || cy == null) return <g key={`empty-dot-${index}`} />;
    const idx = payload?.index ?? index;
    const isSelected = selKind === "severity" && sel === idx;
    const handleDotTap = (e: any) => {
      e?.stopPropagation?.();
      lastDotTapRef.current = Date.now();
      setHoverTarget("severity");
      onSeveritySelect(idx);
    };
    return (
      <g
        key={`sev-dot-${isActive ? "active-" : ""}${idx}`}
        style={{ cursor: "pointer" }}
        onMouseEnter={() => setHoverTarget("severity")}
        onPointerDown={() => {
          lastDotTapRef.current = Date.now();
          setHoverTarget("severity");
        }}
        onClick={handleDotTap}
      >
        <circle cx={cx} cy={cy} r={16} fill="transparent" />
        <circle
          cx={cx}
          cy={cy}
          r={isSelected || isActive ? 7 : 5.5}
          fill="#7c3aed"
          stroke="#ffffff"
          strokeWidth={2}
        />
      </g>
    );
  };

  return (
    <div className="w-full h-[300px] sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 14, right: 2, left: 2, bottom: 24 }}
          barCategoryGap={period === "days" ? "14%" : "18%"}
          barGap={2}
          onClick={(e) => {
            if (Date.now() - lastDotTapRef.current < 250) return;
            if (e && e.activeTooltipIndex !== undefined && hoverTarget === "bars") {
              onBarSelect(e.activeTooltipIndex);
            }
          }}
        >
          <XAxis
            dataKey="name"
            stroke={MUTED}
            tick={{ fontSize: 10, fill: MUTED }}
            tickLine={false}
            tickMargin={6}
            interval={period === "months" ? "preserveStartEnd" : 0}
            label={{ value: "Episode days and date", position: "insideBottom", offset: -16, fill: INK, fontSize: 12, fontWeight: 600 }}
          />
          <YAxis
            yAxisId="left"
            width={38}
            stroke={MUTED}
            tick={{ fontSize: 11, fill: MUTED }}
            tickLine={false}
            tickMargin={4}
            domain={[0, leftTop]}
            ticks={leftTicks}
            allowDecimals={false}
            label={{ value: "Count", angle: -90, position: "insideLeft", offset: 8, style: { textAnchor: "middle" }, fill: INK, fontSize: 11, fontWeight: 600 }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            width={38}
            stroke="#7c3aed"
            tick={{ fontSize: 11, fill: "#7c3aed" }}
            domain={[0, 4]}
            ticks={[1, 2, 3, 4]}
            tickLine={false}
            tickMargin={4}
            label={{ value: "Severity", angle: 90, position: "insideRight", offset: 8, style: { textAnchor: "middle" }, fill: "#7c3aed", fontSize: 11, fontWeight: 600 }}
          />
          <Tooltip content={<ChartTooltip target={hoverTarget} />} />
          <Bar
            yAxisId="left"
            dataKey="HDSS 1"
            fill={GRADE_COLOR[0]}
            stackId="ep"
            maxBarSize={28}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHoverTarget("bars")}
            onClick={(_d, idx) => { setHoverTarget("bars"); onBarSelect(idx); }}
          />
          <Bar
            yAxisId="left"
            dataKey="HDSS 2"
            fill={GRADE_COLOR[1]}
            stackId="ep"
            maxBarSize={28}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHoverTarget("bars")}
            onClick={(_d, idx) => { setHoverTarget("bars"); onBarSelect(idx); }}
          />
          <Bar
            yAxisId="left"
            dataKey="HDSS 3"
            fill={GRADE_COLOR[2]}
            stackId="ep"
            maxBarSize={28}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHoverTarget("bars")}
            onClick={(_d, idx) => { setHoverTarget("bars"); onBarSelect(idx); }}
          />
          <Bar
            yAxisId="left"
            dataKey="HDSS 4"
            fill={GRADE_COLOR[3]}
            stackId="ep"
            maxBarSize={28}
            radius={[6, 6, 0, 0]}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHoverTarget("bars")}
            onClick={(_d, idx) => { setHoverTarget("bars"); onBarSelect(idx); }}
          />
          <Bar
            yAxisId="left"
            dataKey="Dry Days"
            fill={DRY_COLOR}
            stackId={period === "days" ? "ep" : "dry"}
            maxBarSize={28}
            radius={[6, 6, 0, 0]}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => setHoverTarget("bars")}
            onClick={(_d, idx) => { setHoverTarget("bars"); onBarSelect(idx); }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="Avg Severity"
            stroke="#7c3aed"
            strokeWidth={3}
            connectNulls
            dot={renderSeverityDot(false)}
            activeDot={renderSeverityDot(true)}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function Calendar({ cal, onPick }: { cal: CalCell[][]; onPick: (c: CalCell) => void }) {
  // Flatten to show recent active days in an intuitive interactive monthly grid view
  const allCells = useMemo(() => {
    const flat: CalCell[] = [];
    cal.forEach(col => col.forEach(c => flat.push(c)));
    return flat.filter(c => c.kind !== "future").slice(-35); // Last 35 logged/past days
  }, [cal]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-7 gap-2">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
          <div key={i} className="text-center text-xs font-semibold py-1" style={{ color: MUTED }}>{d}</div>
        ))}
        {allCells.map((c) => {
          const isDry = c.kind === "dry";
          const isEp = c.kind === "episode";
          const gradeCol = isEp ? GRADE_COLOR[(c.grade || 1) - 1] : isDry ? DRY_COLOR : "#e2e8f0";
          const dateStr = `${c.date.getDate()} ${MONTHS[c.date.getMonth()]}`;
          return (
            <button
              key={c.key}
              onClick={() => onPick(c)}
              className="group relative aspect-square rounded-2xl p-1.5 flex flex-col items-center justify-between transition-all hover:scale-105 border border-teal-100/60 shadow-sm"
              style={{
                background: isEp ? `linear-gradient(135deg, ${gradeCol}22, ${gradeCol}44)` : isDry ? "linear-gradient(135deg, #dcfce7, #bbf7d0)" : "#f8fafc",
                borderColor: isEp ? gradeCol : isDry ? DRY_COLOR : "#e2e8f0"
              }}
            >
              <span className="text-[11px] font-bold" style={{ color: INK }}>{c.date.getDate()}</span>
              {isEp && <span className="w-3 h-3 rounded-full shadow-xs" style={{ background: gradeCol }} title={`HDSS ${c.grade}`} />}
              {isDry && <span className="w-3 h-3 rounded-full bg-emerald-600 shadow-xs" title="Dry day" />}
              {!isEp && !isDry && <span className="w-2 h-2 rounded-full bg-slate-300" />}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-center" style={{ color: MUTED }}>Showing recent tracking history. Tap any date cell to inspect exact logs.</p>
    </div>
  );
}

// ── Recharts Solid Pie Chart for affected areas ──
function Donut({ items, onPick }: { items: { label: string; count: number; color: string }[]; onPick: (i: number) => void }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        obs.disconnect();
      }
    }, { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const data = items.map((it, i) => ({ name: it.label, value: it.count, color: it.color, index: i }));
  return (
    <div ref={ref} className={`w-full h-[280px] flex items-center justify-center ${isVisible ? "radial-sweep-chart" : "opacity-0"}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={0}
            outerRadius={115}
            paddingAngle={2}
            onClick={(entry) => {
              if (entry && entry.index !== undefined) {
                onPick(entry.index);
              }
            }}
            style={{ cursor: "pointer" }}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} stroke="#fff" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ background: "#fff", borderRadius: "16px", border: "1px solid #ccfbf1", boxShadow: "0 12px 32px rgba(15,118,110,0.15)", padding: "10px 14px" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

const TRIGGER_COLORS = ["#F59E0B", "#6F42C1", "#1976D2", "#D81B60", "#E53935"];

function RadarTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div className="rounded-2xl bg-white border border-amber-200 shadow-xl px-3.5 py-2.5 text-xs" style={{ color: INK }}>
      <p className="font-semibold text-slate-900 mb-1">{d.subject}</p>
      <div className="flex items-center gap-2 font-bold text-amber-700">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
        <span>Frequency: {d.value}% ({plural(d.count, "episode")})</span>
      </div>
      <p className="text-[11px] text-slate-500 mt-0.5">Typical severity: HDSS {d.typical || 1}</p>
    </div>
  );
}

const RADAR_STYLES = `
@keyframes lineBeam {
  0% { filter: drop-shadow(0 0 2px rgba(245, 158, 11, 0.4)); }
  50% { filter: drop-shadow(0 0 12px rgba(245, 158, 11, 0.95)); }
  100% { filter: drop-shadow(0 0 2px rgba(245, 158, 11, 0.4)); }
}
.radar-polygon {
  animation: lineBeam 2.5s ease-in-out infinite;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
}
@keyframes sweepReveal {
  0% { clip-path: circle(0% at 50% 50%); opacity: 0; transform: scale(0.92); }
  100% { clip-path: circle(100% at 50% 50%); opacity: 1; transform: scale(1); }
}
.radial-sweep-chart {
  animation: sweepReveal 1100ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes curtainWipe {
  0% { clip-path: inset(0 100% 0 0); opacity: 0; }
  100% { clip-path: inset(0 0% 0 0); opacity: 1; }
}
.area-curtain-reveal {
  animation: curtainWipe 1000ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
`;

const renderPolarTick = ({ payload, x, y, textAnchor }: any) => {
  const labelText = payload.value;
  let line1 = labelText;
  let line2 = "";
  if (labelText === "Crowded Space") {
    line1 = "Crowded";
    line2 = "Space";
  } else if (labelText === "Temperature Shift") {
    line1 = "Temperature";
    line2 = "Shift";
  } else if (labelText === "High Humidity") {
    line1 = "High";
    line2 = "Humidity";
  }
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor={textAnchor} fill="#0F172A" fontSize={13} fontWeight={700} fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif">
        {line2 ? (
          <>
            <tspan x={0} dy={-4}>{line1}</tspan>
            <tspan x={0} dy={15}>{line2}</tspan>
          </>
        ) : (
          <tspan x={0} dy={4}>{line1}</tspan>
        )}
      </text>
    </g>
  );
};

const renderRadarDot = (props: any) => {
  const { cx, cy, index } = props;
  if (cx == null || cy == null) return <g key={`empty-dot-${index}`} />;
  const col = TRIGGER_COLORS[index % TRIGGER_COLORS.length];
  return (
    <g key={`radar-dot-${index}`}>
      <circle cx={cx} cy={cy} r={6.5} fill={col} stroke="#ffffff" strokeWidth={2} />
    </g>
  );
};

// ── Recharts Radar (Spider) Chart for Triggers ──
function TriggerRadar({ triggers, onPick }: { triggers: any[]; onPick: (t: any) => void }) {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const data = triggers.slice(0, 5).map(t => {
    let lbl = t.label;
    if (/^high\s+umidity$/i.test(lbl) || lbl === "High umidity") lbl = "High Humidity";
    return {
      subject: lbl,
      value: Math.round(t.share * 100),
      count: t.count,
      typical: t.typical,
      trigger: t,
    };
  });

  return (
    <div ref={containerRef} className="space-y-4 px-1 sm:px-3 mt-2 mb-3">
      <style>{RADAR_STYLES}</style>
      <svg style={{ height: 0, width: 0, position: "absolute" }}>
        <defs>
          <linearGradient id="radarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#6F42C1" stopOpacity={0.55} />
          </linearGradient>
        </defs>
      </svg>
      <div
        className={`w-full h-[340px] sm:h-[400px] ${isVisible ? "radial-sweep-chart" : "opacity-0"}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data} margin={{ top: 16, right: 20, bottom: 16, left: 20 }}>
            <PolarGrid stroke="#CBD5E1" strokeWidth={1.2} />
            <PolarAngleAxis dataKey="subject" tick={renderPolarTick} />
            <PolarRadiusAxis angle={30} domain={[0, 75]} ticks={[25, 50, 75]} stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: "'Plus Jakarta Sans', sans-serif" }} />
            <Radar
              name="Triggers"
              dataKey="value"
              stroke="#D97706"
              strokeWidth={3.5}
              fill="url(#radarGrad)"
              dot={renderRadarDot}
              className="radar-polygon"
            />
            <Tooltip content={<RadarTooltip />} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
        {triggers.slice(0, 5).map((t, idx) => {
          const col = TRIGGER_COLORS[idx % TRIGGER_COLORS.length];
          const sharePct = Math.round(t.share * 100);
          let lbl = t.label;
          if (/^high\s+umidity$/i.test(lbl) || lbl === "High umidity") lbl = "High Humidity";
          return (
            <button
              key={t.id}
              onClick={() => onPick(t)}
              className="text-left p-3 rounded-xl border border-teal-100 bg-white/95 hover:bg-teal-50/50 transition-all shadow-xs flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs" style={{ background: col }} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold whitespace-normal leading-tight" style={{ color: INK, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{lbl}</p>
                <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>{plural(t.count, "episode")} · {sharePct}%</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Recharts Multi-layered Smooth Area Chart for Time of Day & Weekdays ──
function TimeAreaChart({ grid }: { grid: any }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        obs.disconnect();
      }
    }, { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const data = weekdays.map((dayName, ci) => ({
    day: dayName,
    "Morning": grid.grid[0][ci],
    "Afternoon": grid.grid[1][ci],
    "Evening": grid.grid[2][ci],
    "Night": grid.grid[3][ci],
  }));

  const TIME_COLORS = [
    { key: "Morning", color: "#0284c7", label: "Morning" },
    { key: "Afternoon", color: "#f59e0b", label: "Afternoon" },
    { key: "Evening", color: "#7c3aed", label: "Evening" },
    { key: "Night", color: "#db2777", label: "Night" },
  ];

  return (
    <div ref={ref} className="space-y-3">
      <svg style={{ height: 0, width: 0, position: "absolute" }}>
        <defs>
          {TIME_COLORS.map(t => (
            <linearGradient key={t.key} id={`areaGrad-${t.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={t.color} stopOpacity={0.5} />
              <stop offset="95%" stopColor={t.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
      </svg>
      <div className={`w-full h-[250px] ${isVisible ? "area-curtain-reveal" : "opacity-0"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis dataKey="day" stroke={MUTED} tick={{ fontSize: 11, fill: MUTED }} tickLine={false} />
            <YAxis stroke={MUTED} tick={{ fontSize: 11, fill: MUTED }} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "#fff", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "10px 14px" }}
            />
            {TIME_COLORS.map(t => (
              <Area
                key={t.key}
                type="monotone"
                dataKey={t.key}
                stroke={t.color}
                strokeWidth={2.5}
                fillOpacity={1}
                fill={`url(#areaGrad-${t.key})`}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {TIME_COLORS.map(t => (
          <div key={t.key} className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/90 border border-slate-200">
            <span className="w-3 h-3 rounded-full" style={{ background: t.color }} />
            <span style={{ color: INK }}>{t.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type Pop = { title: string; body: React.ReactNode } | null;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { episodes: rawEpisodes, loading: isLoading, error, refetch } = useEpisodes();
  const { trackAction } = useEngagement();
  const [period, setPeriod] = useState<Period>("days");
  const [sel, setSel] = useState<number | null>(null);
  const [selKind, setSelKind] = useState<"bars" | "severity">("bars");
  const [pop, setPop] = useState<Pop>(null);
  const [samplePreview, setSamplePreview] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1"
  );

  useEffect(() => { trackAction("sweat_journey_views"); }, [trackAction]);
  useEffect(() => { if (user) { const t = setTimeout(() => { refetch(); }, 500); return () => clearTimeout(t); } }, [user?.id, refetch]);
  useEffect(() => {
    if (document.getElementById("lagoon-fonts")) return;
    const l = document.createElement("link"); l.id = "lagoon-fonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap";
    document.head.appendChild(l);
  }, []);

  const rows = useMemo(() => {
    if (rawEpisodes && rawEpisodes.length > 0) {
      return rawEpisodes.map((e: any) => ({ ...e, datetime: new Date(e.datetime), severityLevel: Number(e.severityLevel) }));
    }
    if (!user && samplePreview) {
      return buildSamplePreviewEpisodes();
    }
    return [];
  }, [rawEpisodes, user, samplePreview]);
  const diagnosis = (profile as any)?.diagnosis_type ?? (profile as any)?.diagnosis;
  const vm = useMemo(() => buildInsightsViewModel(rows, { declaredType: declaredFrom(diagnosis) }), [rows, diagnosis]);
  const buckets = useMemo(() => buildBuckets(rows, period), [rows, period]);
  const cal = useMemo(() => buildCalendar(rows), [rows]);
  const cons = useMemo(() => consistency(rows), [rows]);
  const grid = useMemo(() => timeGrid(rows), [rows]);
  useEffect(() => { setSel(null); }, [period]);

  const firstName = String((profile as any)?.display_name || user?.email?.split("@")[0] || "Warrior").split(" ")[0];
  const shell = (children: React.ReactNode) => (
    <AppLayout>
      <div className="relative isolate w-full min-h-screen" style={{ fontFamily: BODY, color: INK, background: PAGE_BG }}>
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-6 pb-28">{children}</div>
        {pop && <Popup title={pop.title} onClose={() => setPop(null)}>{pop.body}</Popup>}
      </div>
    </AppLayout>
  );

  if (isLoading) return shell(<div className="space-y-4 pt-6">{[1, 2, 3].map(i => <div key={i} className="h-40 rounded-[22px] bg-white/60 animate-pulse" />)}</div>);
  if (error) return shell(
    <div className="text-center pt-16 space-y-4"><div className="text-5xl">⚠️</div>
      <h2 className="text-2xl font-semibold" style={{ fontFamily: DISPLAY }}>Unable to load your analytics</h2>
      <p className="text-base" style={{ color: MUTED }}>{String(error)}</p>
      <button onClick={refetch} className="px-6 py-3.5 rounded-2xl text-white font-semibold" style={{ background: "#0f766e" }}>Try again</button></div>);
  if (rows.length === 0) return shell(
    <div className="text-center pt-12 space-y-4">
      <div className="text-6xl">🌸</div>
      <h1 className="text-3xl font-semibold" style={{ fontFamily: DISPLAY }}>Welcome, {firstName}</h1>
      <p className="text-base max-w-sm mx-auto" style={{ color: MUTED }}>Log your first episode or dry day and your charts, triggers and patterns will appear here.</p>
      <button onClick={() => navigate("/log-episode")} className="w-full py-4 rounded-2xl text-white font-semibold flex items-center justify-center gap-2" style={{ background: "#0f766e" }}><PlusCircle className="h-5 w-5" />Log your first episode</button>
      {!user && (
        <div className="pt-2 space-y-2">
          <button onClick={() => setSamplePreview(true)} className="w-full py-3.5 rounded-2xl font-semibold border border-teal-200 bg-white/90 text-teal-900">
            Preview sample analytics charts
          </button>
          <button onClick={() => navigate("/login")} className="w-full py-2.5 text-sm font-medium text-teal-800 underline">
            Sign in to view your own logs
          </button>
        </div>
      )}
    </div>);

  // ── popups ──
  const openEp = (i: number) => { const b = buckets[i]; setSel(i); if (!b.count) return;
    setPop({ title: cap(b.full), body: (<>
      <p><b>{plural(b.count, "episode")}</b> logged{b.typical ? `, typically HDSS ${b.typical}` : ""}.</p>
      {b.byGrade.map((c, g) => c > 0 && (
        <div key={g} className="flex items-center justify-between rounded-xl px-3 py-2 bg-teal-50">
          <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-sm" style={{ background: GRADE_COLOR[g] }} />HDSS {g + 1} · {GRADE_NAME[g]}</span><b>{c}</b>
        </div>))}
    </>) }); };
  const openDry = (i: number) => { const b = buckets[i]; setSel(i);
    setPop({ title: cap(b.full), body: <p><b>{plural(b.dry, "dry day")}</b> logged. A dry day is a day you logged no sweating.</p> }); };
  const openCal = (c: CalCell) => {
    const d = c.date, label = `${WEEKDAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    const eps = c.rows.filter((r: any) => !r.is_dry_day);
    setPop({ title: label, body: c.kind === "none" ? <p>No entry this day. You did not log an episode or a dry day.</p> : (<>
      <p>{c.kind === "dry" ? "Dry day: you logged no sweating." : `${plural(eps.length, "episode")} logged. The worst was HDSS ${c.grade} (${GRADE_NAME[(c.grade || 1) - 1].toLowerCase()}).`}</p>
      <ul className="space-y-2 p-0">{c.rows.map((r: any, i: number) => <EntryCard key={i} row={r} />)}</ul></>) });
  };
  const openTrigger = (t: (typeof vm.triggers)[number]) => setPop({ title: t.label, body: (<>
    <p>You selected <b>{t.label}</b> in <b>{t.count} of your {vm.n} episodes</b> ({pct(t.share)}).</p>
    <p>Typically HDSS {t.typical}.</p>
    {(t.topArea || t.topWindow) && <p>{t.topArea ? `Most often with sweating on your ${t.topArea.toLowerCase()}. ` : ""}{t.topWindow ? `Usually in the ${t.topWindow.toLowerCase()}.` : ""}</p>}
  </>) });
  const pieItems = (() => {
    const top = vm.areas.slice(0, 7).map((a, i) => ({ label: a.label, count: a.count, color: PIE[i] }));
    const rest = vm.areas.slice(7).reduce((s, a) => s + a.count, 0);
    return rest ? [...top, { label: "Other areas", count: rest, color: PIE[7] }] : top;
  })();
  const openArea = (i: number) => { const it = pieItems[i];
    setPop({ title: it.label, body: <p>Logged in <b>{it.count} of your {vm.n} episodes</b> ({pct(it.count / Math.max(1, vm.n))}). Ranked <b>#{i + 1}</b> of {pieItems.length} {pieItems.length === 1 ? "area" : "areas"}.</p> }); };
  const openCell = (ri: number, ci: number) => { const c = grid.grid[ri][ci];
    setPop({ title: `${TIME_ROWS[ri]} on ${WEEKDAYS[ci]}s`, body: <p>{c ? `${plural(c, "episode")} logged at this time.` : "No episodes logged at this time."}</p> }); };

  const selB = sel !== null ? buckets[sel] : null;
  const maxTrig = Math.max(1, ...vm.triggers.slice(0, 6).map(t => t.count));
  const range = vm.range && vm.range[0] !== vm.range[1] ? `ranged ${vm.range[0]} to ${vm.range[1]}` : undefined;
  const PERIODS: [Period, string][] = [["days", "14 days"], ["weeks", "12 weeks"], ["months", "12 months"]];
  const items = summaryItems(buckets, period);

  return shell(
    <div className="space-y-6">
      {/* Executive Health Summary Banner (Full Width - Centered) */}
      <div className="col-span-full rounded-[26px] p-6 text-white shadow-xl relative overflow-hidden text-center flex flex-col items-center justify-center" style={{ background: "linear-gradient(135deg, #1E1B4B 0%, #1E3A8A 55%, #0F766E 100%)" }}>
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-teal-400/20 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 mb-4 flex flex-col items-center text-center">
          <span className="text-xs font-semibold tracking-wider uppercase px-3 py-1 rounded-full text-[#FCD34D] border border-amber-400/30" style={{ background: "rgba(252, 211, 77, 0.15)" }}>Clinical Analytics</span>
          <h2 className="text-2xl font-bold mt-2 text-white" style={{ fontFamily: DISPLAY }}>{firstName}&apos;s Health Overview</h2>
          <p className="text-sm text-[#CBD5E1] mt-0.5">Based on {vm.n} logged episodes and {vm.dry.total} dry days.</p>
        </div>
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/15 relative z-10">
          <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255, 255, 255, 0.10)", border: "1px solid rgba(255, 255, 255, 0.16)" }}>
            <p className="text-[11px] uppercase tracking-wide text-[#CBD5E1] font-medium">Episodes</p>
            <p className="text-2xl font-bold mt-1 text-white" style={{ fontFamily: DISPLAY }}>{vm.n}</p>
            <p className="text-[11px] text-[#CBD5E1] mt-0.5 truncate">{vm.trend.kind === "unknown" ? "Logged so far" : vm.trend.text}</p>
          </div>
          <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255, 255, 255, 0.10)", border: "1px solid rgba(255, 255, 255, 0.16)" }}>
            <p className="text-[11px] uppercase tracking-wide text-[#CBD5E1] font-medium">Typical Severity</p>
            <p className="text-2xl font-bold mt-1 text-white" style={{ fontFamily: DISPLAY }}>{vm.typical ? `HDSS ${vm.typical}` : "-"}</p>
            <p className="text-[11px] text-[#CBD5E1] mt-0.5 truncate">{range ?? (vm.typical ? GRADE_NAME[vm.typical - 1] : "Not rated")}</p>
          </div>
          <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255, 255, 255, 0.10)", border: "1px solid rgba(255, 255, 255, 0.16)" }}>
            <p className="text-[11px] uppercase tracking-wide text-[#CBD5E1] font-medium">Dry Days</p>
            <p className="text-2xl font-bold mt-1 text-white" style={{ fontFamily: DISPLAY }}>{vm.dry.total}</p>
            <p className="text-[11px] text-[#CBD5E1] mt-0.5 truncate">{vm.dry.streak > 0 ? `${vm.dry.streak}-day streak` : "No streak"}</p>
          </div>
          <div className="rounded-2xl p-3 text-center" style={{ background: "rgba(255, 255, 255, 0.10)", border: "1px solid rgba(255, 255, 255, 0.16)" }}>
            <p className="text-[11px] uppercase tracking-wide text-[#CBD5E1] font-medium">Consistency</p>
            <p className="text-2xl font-bold mt-1 text-white" style={{ fontFamily: DISPLAY }}>{cons.pct}%</p>
            <p className="text-[11px] text-[#CBD5E1] mt-0.5 truncate">{cons.logged}/{cons.days} active days</p>
          </div>
        </div>
      </div>

      {/* Desktop 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Row 1 Left: Your progression */}
        <Panel style={{ background: "#F7FBFF", border: "1px solid #DCEBFA" }}>
          <Title sub="Tap a bar for episode or dry day logs, or tap a purple dot for average severity.">Your progression</Title>
          <div className="flex bg-teal-50/80 rounded-2xl p-1 gap-1 mb-3">
            {PERIODS.map(([p, label]) => (
              <button key={p} onClick={() => setPeriod(p)} className="flex-1 py-2.5 rounded-xl text-[15px] font-semibold transition-all" style={period === p ? { background: "#0f766e", color: "#fff" } : { color: MUTED }}>{label}</button>))}
          </div>
          <GroupedChart
            buckets={buckets}
            period={period}
            sel={sel}
            selKind={selKind}
            onBarSelect={(i) => {
              if (sel === i && selKind === "bars") setSel(null);
              else { setSel(i); setSelKind("bars"); }
            }}
            onSeveritySelect={(i) => {
              if (sel === i && selKind === "severity") setSel(null);
              else { setSel(i); setSelKind("severity"); }
            }}
          />
          <div className="flex flex-wrap gap-2 mt-3">
            {GRADE_NAME.map((n, i) => (<span key={n} className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-white/90 border border-teal-100"><span className="w-3 h-3 rounded-sm" style={{ background: GRADE_COLOR[i] }} />HDSS {i + 1} {n}</span>))}
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-white/90 border border-teal-100"><span className="w-3 h-3 rounded-sm" style={{ background: DRY_COLOR }} />Dry days</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-purple-50/90 border border-purple-200 text-purple-900"><span className="w-3 h-3 rounded-full bg-purple-600" />Avg severity line</span>
          </div>

          {selB && selKind === "severity" && (
            <div className="mt-4 rounded-2xl bg-purple-50/90 border border-purple-200 p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-700">Average severity reading</p>
                  <p className="font-semibold text-lg" style={{ fontFamily: DISPLAY }}>{cap(selB.full)}</p>
                </div>
                <button onClick={() => setSel(null)} aria-label="Close" className="p-1.5 rounded-full bg-white shrink-0"><X className="h-4 w-4" /></button>
              </div>
              {selB.typical ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: GRADE_COLOR[selB.typical - 1], color: gradeInk(selB.typical) }}>
                      HDSS {selB.typical} · {GRADE_NAME[selB.typical - 1]}
                    </span>
                  </div>
                  <p className="text-sm text-purple-950">{HDSS_SHORT_MEANING[selB.typical]}.</p>
                  <p className="text-xs text-purple-800">Whole-number HDSS average across {plural(selB.count, "episode")} in this period.</p>
                </div>
              ) : (
                <p className="text-sm text-purple-900">No episodes with severity logged in this period.</p>
              )}
            </div>
          )}

          {selB && selKind === "bars" && (
            <div className="mt-4 rounded-2xl bg-teal-50/80 p-3.5">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div><p className="font-semibold text-lg" style={{ fontFamily: DISPLAY }}>{cap(selB.full)}</p>
                  <p className="text-sm" style={{ color: MUTED }}>{plural(selB.count, "episode")}{selB.dry ? ` · ${plural(selB.dry, "dry day")}` : ""}</p></div>
                <button onClick={() => setSel(null)} aria-label="Close" className="p-1.5 rounded-full bg-white shrink-0"><X className="h-4 w-4" /></button>
              </div>
              <ul className="space-y-2.5 p-0">
                {selB.rows.slice(0, 8).map((r, i) => <EntryCard key={i} row={r} />)}
                {selB.rows.length === 0 && <li className="text-[15px] list-none" style={{ color: MUTED }}>No entries in this period.</li>}
              </ul>
              {selB.rows.length > 8 && <p className="text-sm mt-2" style={{ color: MUTED }}>Showing the first 8 of {selB.rows.length} entries.</p>}
            </div>)}

          <div className="mt-4 rounded-2xl bg-white/90 border border-teal-100 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold mb-2" style={{ color: "#0f766e" }}><Sparkles className="h-4 w-4" />Summary</p>
            <dl className="space-y-2">
              {items.map(it => (
                <div key={it.label}><dt className="text-xs font-semibold" style={{ color: TONE[it.tone] }}>{it.label}</dt><dd className="text-[16px] font-semibold leading-snug">{it.value}</dd></div>))}
            </dl>
          </div>
        </Panel>

        {/* Row 1 Right: Your calendar */}
        <Panel style={{ background: "#F5FBF9", border: "1px solid #D7EFE8" }}>
          <Title sub="Interactive calendar view of your recent tracking history. Tap any date to inspect logs.">Your calendar</Title>
          <Calendar cal={cal} onPick={openCal} />
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-4 text-xs" style={{ color: MUTED }}>
            {GRADE_NAME.map((n, i) => <span key={n} className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-[3px]" style={{ background: GRADE_COLOR[i] }} />HDSS {i + 1}</span>)}
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: DRY_COLOR }} />Dry day</span>
          </div>
        </Panel>

        {/* Row 2 Left: Your triggers */}
        <Panel style={{ background: "#FAF8FF", border: "1px solid #E9E2FA" }}>
          <Title sub={vm.leader ? `${vm.leader.label} is your most consistent trigger. Tap a vertex or pill for details.` : "No single trigger clearly leads yet. Tap for details."}>Your triggers</Title>
          <TriggerRadar triggers={vm.triggers} onPick={openTrigger} />
          {vm.n < 10 && <p className="text-sm mt-3" style={{ color: MUTED }}>Log {10 - vm.n} more episodes to unlock deeper trigger insights.</p>}
        </Panel>

        {/* Row 2 Right: Affected areas */}
        <Panel style={{ background: "#FFF8FA", border: "1px solid #F8E1E9" }}>
          <Title sub="How often each area appears in your logs. Tap a slice for details.">Affected areas</Title>
          <Donut items={pieItems} onPick={openArea} />
          <ul className="mt-3 space-y-1.5 p-0">
            {pieItems.map((it, i) => (
              <li key={it.label} className="list-none"><button onClick={() => openArea(i)} className="w-full flex items-center gap-3 text-left py-1">
                <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: it.color }} />
                <span className="flex-1 text-[15px] font-medium">{it.label}</span>
                <span className="text-sm font-semibold">{plural(it.count, "episode")}</span>
              </button></li>))}
          </ul>
          <p className="text-xs mt-2" style={{ color: MUTED }}>An episode can involve several areas, so the counts add up to more than your episode total.</p>
        </Panel>
      </div>

      {/* Row 3 Full Width: When it happened */}
      <Panel className="col-span-full" style={{ background: "#FFFBF5", border: "1px solid #F6E8D2" }}>
        <Title sub={grid.timed >= 10 ? "Smooth multi-layered trends across days of the week by time of day." : `Unlocks at 10 episodes with a time (you have ${grid.timed})`}>When it happened</Title>
        {grid.timed >= 10 ? (
          <TimeAreaChart grid={grid} />
        ) : <div className="h-20 rounded-2xl bg-amber-50/60 flex items-center justify-center text-[15px]" style={{ color: MUTED }}>Log the time of your episodes to see this.</div>}
      </Panel>

      {/* Bottom Action Banners (2-column row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button onClick={() => navigate("/insights")} className="w-full rounded-[22px] p-4 flex items-center gap-3 text-left text-white shadow-lg" style={{ background: "linear-gradient(135deg,#0f766e,#0891b2)" }}>
          <BookOpen className="h-6 w-6 shrink-0" />
          <div className="flex-1"><p className="font-semibold text-base">Open your Care Guide</p><p className="text-sm opacity-90">Personalized clinical pattern reading and daily care guidance.</p></div>
          <ChevronRight className="h-5 w-5" />
        </button>
        <button onClick={() => navigate("/hidro-ally?from=dashboard_cta")} className="w-full rounded-[22px] p-4 flex items-center gap-3 text-left shadow-lg" style={{ background: "linear-gradient(135deg,#fde68a,#fbcfe8)", color: INK }}>
          <Sparkles className="h-6 w-6 shrink-0" />
          <div className="flex-1"><p className="font-semibold text-base">Ask HidroAlly</p><p className="text-sm">Not sure what a chart means? Ask your companion.</p></div>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
