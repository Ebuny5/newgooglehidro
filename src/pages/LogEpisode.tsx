import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import AppLayout from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import AIGeneratedInsights from "@/components/episode/AIGeneratedInsights";
import EpisodeProcessingView from "@/components/episode/EpisodeProcessingView";
import { SeverityLevel, BodyArea, Trigger } from "@/types";
import {
  CalendarIcon, Clock, Loader2, LayoutDashboard, History,
  Plus, Droplets, Square, X, Info, Check, BookOpen, PenLine,
  BookmarkCheck, Mic
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEngagement } from "@/hooks/useEngagement";
import { useEpisodes } from "@/hooks/useEpisodes";
import { useProfile } from "@/hooks/useProfile";
import { generateEpisodeInsights, newInsightState } from "@/features/insights/insightEngine";
import { loadInsightState, saveInsightState } from "@/features/insights/insightState";
import { loggingReminderService, LAST_LOG_TIME_KEY, CURRENT_HDSS_KEY } from "@/services/LoggingReminderService";
import { useVoiceLogging } from "@/hooks/useVoiceLogging";
import VoiceVisualizer from "@/components/episode/VoiceVisualizer";
import { checkWarriorEligibility, hasLoggedToday } from "@/utils/warriorEligibility";

// ── COMPREHENSIVE CLINICAL KNOWLEDGE MATRIX ──────────────────────────────────
const CLINICAL_KNOWLEDGE: Record<string, { title: string; mechanism: string; icon: string }> = {
  // Primary Focal Zones
  palms: {
    title: "Palmar Hyperhidrosis",
    mechanism: "High eccrine density on volar skin. Rapid barrier breakdown, grip failure, paper/screen damage, and handshake avoidance.",
    icon: "✋"
  },
  underarms: {
    title: "Axillary Hyperhidrosis",
    mechanism: "Dense eccrine and apocrine concentration in the axillary vault causing garment saturation, salt staining, and contact irritation.",
    icon: "👕"
  },
  soles: {
    title: "Plantar Hyperhidrosis",
    mechanism: "Plantar eccrine hyperactivity compromises foot traction, accelerates shoe degradation, and increases risk of fungal maceration.",
    icon: "🦶"
  },
  feet: {
    title: "Foot & Digital Perspiration",
    mechanism: "Weight-bearing occlusion fosters bacterial breakdown of keratin, causing painful friction shears and bromhidrosis.",
    icon: "👟"
  },
  face: {
    title: "Craniofacial (Facial)",
    mechanism: "Preotic facial thermoreceptors produce immediate visual sweating under both mild ambient heat and subtle social evaluation.",
    icon: "👤"
  },
  scalp: {
    title: "Cranial (Scalp)",
    mechanism: "High follicular vascularity across the galea aponeurotica; trapped by hair, leading to rapid sweat pooling and facial dripping.",
    icon: "🧢"
  },
  hands: {
    title: "Manual Hyperhidrosis",
    mechanism: "Hyperactive sympathetic discharge via T2-T3 thoracic ganglia targeting the volar hand surfaces.",
    icon: "👋"
  },
  legs: {
    title: "Femoral / Lower Extremity Hyperhidrosis",
    mechanism: "Lower extremity sweating leading to sweat pooling, skin chafing, and gait friction irritation.",
    icon: "🦵"
  },

  // Truncal / Secondary Zones (Head & Neck Now Separated)
  head: {
    title: "Diffuse Cranial Perspiration (Head)",
    mechanism: "Generalized sweating across the cranial vault. Often indicates systemic thermoregulatory compensation, endocrine shifts, or secondary sudomotor activity.",
    icon: "👤"
  },
  neck: {
    title: "Cervical & Nape Perspiration (Neck)",
    mechanism: "Sympathetic outflow across lateral cervical dermatomes and the posterior nape. Strongly correlated with vasomotor instability and secondary hyperhidrosis.",
    icon: "🧣"
  },
  chest: {
    title: "Anterior Truncal Perspiration",
    mechanism: "Broad surface-area sweating often linked to rapid post-exertional cooling, hormonal shifts, or autonomic overcompensation.",
    icon: "🫁"
  },
  trunk: {
    title: "Generalized Truncal Hyperhidrosis",
    mechanism: "Clothing saturation, core thermal dysregulation, and widespread compensatory sweating across the full torso.",
    icon: "👕"
  },
  back: {
    title: "Posterior Truncal Sweating",
    mechanism: "Seated posture traps thermal radiation against spinal dermatomes, blocking normal convective evaporative cooling.",
    icon: "🥋"
  },
  groin: {
    title: "Inguinal Hyperhidrosis",
    mechanism: "Intertriginous friction under high regional humidity, significantly increasing the risk of chafing and epidermal barrier breakdown.",
    icon: "🩲"
  },
  thighs: {
    title: "Femoral Perspiration",
    mechanism: "Commonly occurs during prolonged sitting or brisk movement; exacerbated by non-breathable synthetic clothing.",
    icon: "🦵"
  },
  entire_body: {
    title: "Generalized Diaphoresis",
    mechanism: "Multisegmental sweating across non-focal dermatomes; warrants review for secondary, metabolic, or medication-related drivers.",
    icon: "🌐"
  },

  // Phase 1: Environment & Situation
  hot_temperature: {
    title: "Hot Temperature",
    mechanism: "Directly stimulates preoptic anterior hypothalamic thermoreceptors to trigger eccrine sweating for core defense.",
    icon: "🌡️"
  },
  humidity: {
    title: "Evaporative Failure",
    mechanism: "High ambient vapor pressure halts sweat evaporation, causing rapid sweat pooling on the skin rather than cooling.",
    icon: "💧"
  },
  transitional_temp: {
    title: "Transitional Temperature Shift",
    mechanism: "Sudden temperature contrast (e.g., exiting air-conditioning into heat) sparks transient autonomic overcompensation.",
    icon: "🔄"
  },
  sun_exposure: {
    title: "Radiant Solar Load",
    mechanism: "Direct infrared radiation on dermal nociceptors elevates skin temperature faster than core thermoregulation can adapt.",
    icon: "☀️"
  },
  synthetic_fabrics: {
    title: "Occlusive Microclimate",
    mechanism: "Non-breathable fibers (polyester, nylon) trap heat and humidity against the skin, blocking convective cooling.",
    icon: "🧶"
  },
  poor_ventilation: {
    title: "Microclimate Stagnation / Poor Ventilation",
    mechanism: "Zero air velocity halts boundary-layer sweat evaporation, trapping ambient humidity against skin and accelerating clothing saturation.",
    icon: "🚪"
  },
  crowded_spaces: {
    title: "Social-Thermal Density",
    mechanism: "Combines shared ambient body heat and reduced ventilation with subtle social evaluation, activating dual sweat pathways.",
    icon: "👥"
  },
  bright_lights: {
    title: "Sensory & Thermal Strain",
    mechanism: "Intense lighting emits radiant heat while stimulating the autonomic nervous system via visual sensory pathways.",
    icon: "💡"
  },
  loud_noises: {
    title: "Acoustic Sympathetic Arousal",
    mechanism: "Sudden or sustained loud noise stimulates the locus coeruleus, prompting an acute noradrenergic release.",
    icon: "🔊"
  },
  no_trigger: {
    title: "Spontaneous Idiopathic Episode",
    mechanism: "Intrinsic paroxysmal burst of the sympathetic sweat axis without any identifiable external or emotional trigger.",
    icon: "❓"
  },

  // Phase 2: Emotional & Cognitive
  work_pressure: {
    title: "Cognitive Workload & Stress",
    mechanism: "Professional deadlines and high-pressure tasks stimulate acute sympathetic outflow, triggering sudden sudomotor responses in palms, underarms, or face.",
    icon: "💼"
  },
  fear: {
    title: "Acute Fight-or-Flight Response",
    mechanism: "Sudden fear or threat detection triggers instantaneous epinephrine release, driving rapid eccrine sweating across palmar and plantar surfaces.",
    icon: "😱"
  },
  stress: {
    title: "Sympathoadrenal Activation",
    mechanism: "Acute mental stress triggers rapid acetylcholine release onto eccrine M3 receptors within milliseconds.",
    icon: "⚡"
  },
  anxiety: {
    title: "Anticipatory Sympathetic Priming",
    mechanism: "Heightened vigilance regarding sweating lowers the threshold for eccrine activation, creating a reinforcing feedback loop.",
    icon: "🧠"
  },
  anticipatory: {
    title: "Conditioned Sweating Reflex",
    mechanism: "Remembering or dreading a past sweating episode activates autonomic memory circuits prior to any physical trigger.",
    icon: "⏳"
  },
  public_speaking: {
    title: "Performance Social Strain",
    mechanism: "Perceived social scrutiny produces an intense surge of epinephrine, provoking abrupt palmar and facial sweating.",
    icon: "🎙️"
  },
  nervousness: {
    title: "Acute Adrenergic Surge",
    mechanism: "Peripheral vasoconstriction paired with sudomotor activation, resulting in cold, clammy hands and feet.",
    icon: "😬"
  },
  embarrassment: {
    title: "Dysautonomic Flushing & Sweating",
    mechanism: "Facial cutaneous vasodilation accompanied by instant craniofacial perspiration mediated by trigeminal autonomic fibers.",
    icon: "😳"
  },
  excitement: {
    title: "High Sympathetic Valence",
    mechanism: "Intense positive emotional anticipation shares identical autonomic arousal pathways with acute fight-or-flight states.",
    icon: "🤩"
  },
  anger: {
    title: "Noradrenergic Hypertensive Spike",
    mechanism: "Abrupt catecholamine release accelerates heart rate and triggers prompt eccrine activity across the forehead and trunk.",
    icon: "💢"
  },

  // Phase 3: Physical, Dietary & Lifestyle (Includes Trekking)
  dancing: {
    title: "Rhythmic Exertion & Movement",
    mechanism: "Continuous body movement elevates internal core metabolic temperature, triggering active thermoregulatory sweating.",
    icon: "💃"
  },
  trekking: {
    title: "Locomotive Exertion (Trekking)",
    mechanism: "Prolonged ambulation recruits major lower-extremity muscle groups, initiating metabolic heat production that commands active eccrine discharge.",
    icon: "🥾"
  },
  physical_exertion: {
    title: "Metabolic Thermogenesis",
    mechanism: "Active muscular contraction generates internal heat, commanding massive eccrine recruitment for core defense.",
    icon: "🏃"
  },
  spicy_food: {
    title: "Gustatory Sweating (TRPV1)",
    mechanism: "Capsaicin stimulates oral thermal pain receptors (TRPV1), tricking the brain into reacting as if core temperature spiked.",
    icon: "🌶️"
  },
  caffeine: {
    title: "Adenosine Antagonism",
    mechanism: "Caffeine stimulates the central nervous system, increasing heart rate, blood pressure, and resting sweat gland sensitivity.",
    icon: "☕"
  },
  hot_drinks: {
    title: "Oropharyngeal Thermal Reflex",
    mechanism: "Direct heat on abdominal and esophageal thermoreceptors induces immediate reflexive sweating even before core temp rises.",
    icon: "🍵"
  },
  alcohol: {
    title: "Peripheral Vasodilation",
    mechanism: "Ethanol widens cutaneous capillaries, inducing flushing and compensatory sweating while altering central thermoregulation.",
    icon: "🍷"
  },
  heavy_meals: {
    title: "Diet-Induced Thermogenesis",
    mechanism: "Gastrointestinal metabolism and digestion elevate internal heat production, provoking truncal perspiration.",
    icon: "🍽️"
  },
  nicotine: {
    title: "Nicotinic Receptor Stimulation",
    mechanism: "Nicotine binds acetylcholine receptors in sympathetic autonomic ganglia, directly stimulating sweat gland activity.",
    icon: "🚬"
  },

  // Phase 4: Medication, Systemic & Hormonal
  bp_meds: {
    title: "Blood Pressure Medication",
    mechanism: "Antihypertensive agents alter peripheral resistance, inducing compensatory autonomic vasomotor sweating episodes.",
    icon: "💊"
  },
  diabetes_meds: {
    title: "Insulin / Diabetes Medication",
    mechanism: "Blood glucose fluctuations stimulate adrenaline release, which acts as a potent eccrine sweat trigger.",
    icon: "💉"
  },
  new_medication: {
    title: "Drug-Induced Diaphoresis",
    mechanism: "Numerous pharmacotherapies (such as SSRIs or cholinergics) alter neurotransmitter balance and stimulate sweating.",
    icon: "🔔"
  },
  supplements: {
    title: "Herbal/Metabolic Stimulation",
    mechanism: "Thermogenic or stimulant compounds (e.g., yohimbine, ephedra, guarana) increase basal sudomotor sensitivity.",
    icon: "🌿"
  },
  hormonal: {
    title: "Endocrine Thermoregulatory Shifts",
    mechanism: "Estrogen or thyroid fluctuations narrow the hypothalamic thermoneutral zone, triggering sudden hot flashes.",
    icon: "🧬"
  },
  fever: {
    title: "Pyrogenic Defervescence",
    mechanism: "As the hypothalamic temperature set-point resets, profuse sweating occurs to dissipate accumulated fever heat.",
    icon: "🤒"
  }
};

// ── ANATOMICAL ZONE LISTS ───────────────────────────────────────────────────
const PRIMARY_ZONES = [
  { id: "palms", label: "Palms", icon: "✋" },
  { id: "underarms", label: "Underarms", icon: "👕" },
  { id: "soles", label: "Soles", icon: "🦶" },
  { id: "feet", label: "Feet", icon: "👟" },
  { id: "face", label: "Face", icon: "👤" },
  { id: "scalp", label: "Scalp", icon: "🧢" },
  { id: "hands", label: "Hands", icon: "👋" },
  { id: "legs", label: "Legs", icon: "🦵" },
];

// Head and Neck are now distinct, separate zones
const TRUNCAL_ZONES = [
  { id: "head", label: "Head", icon: "👤" },
  { id: "neck", label: "Neck", icon: "🧣" },
  { id: "trunk", label: "Trunk / Full Torso", icon: "👕" },
  { id: "chest", label: "Chest", icon: "🫁" },
  { id: "back", label: "Back", icon: "🥋" },
  { id: "groin", label: "Groin", icon: "🩲" },
  { id: "thighs", label: "Thighs", icon: "🦵" },
  { id: "entire_body", label: "Entire Body", icon: "🌐" },
];

// ── 4 COMPREHENSIVE TRIGGER PHASES ──────────────────────────────────────────
const TRIGGER_GROUPS = [
  {
    phase: "Phase 1: Environment & Situation",
    desc: "Physical surroundings and thermal changes that amplify eccrine activity",
    colorKey: "sky" as const,
    customType: "environment",
    placeholder: "e.g. Humid subway, A/C blast...",
    items: [
      { id: "hot_temperature", label: "Hot Temperature", type: "environment", icon: "🌡️" },
      { id: "humidity", label: "High Humidity", type: "environment", icon: "💧" },
      { id: "transitional_temp", label: "Temperature Shift", type: "environment", icon: "🔄" },
      { id: "sun_exposure", label: "Sun Exposure", type: "environment", icon: "☀️" },
      { id: "synthetic_fabrics", label: "Synthetic Fabrics", type: "environment", icon: "🧶" },
      { id: "poor_ventilation", label: "Poor Airflow / No Ventilation", type: "environment", icon: "🚪" },
      { id: "crowded_spaces", label: "Crowded Space", type: "social", icon: "👥" },
      { id: "bright_lights", label: "Bright Lights", type: "environment", icon: "💡" },
      { id: "loud_noises", label: "Loud Noises", type: "environment", icon: "🔊" },
      { id: "no_trigger", label: "No Clear Trigger", type: "spontaneous", icon: "❓" },
    ]
  },
  {
    phase: "Phase 2: Emotional & Cognitive",
    desc: "Psychological and cognitive catalysts that activate the sympathetic fight-or-flight reflex",
    colorKey: "rose" as const,
    customType: "emotional",
    placeholder: "e.g. Job interview, Social worry...",
    items: [
      { id: "work_pressure", label: "Work Pressure", type: "emotional", icon: "💼" },
      { id: "fear", label: "Fear", type: "emotional", icon: "😱" },
      { id: "stress", label: "Stress", type: "emotional", icon: "⚡" },
      { id: "anxiety", label: "Anxiety", type: "emotional", icon: "🧠" },
      { id: "anticipatory", label: "Anticipatory Sweating", type: "emotional", icon: "⏳" },
      { id: "public_speaking", label: "Public Speaking", type: "social", icon: "🎙️" },
      { id: "nervousness", label: "Nervousness", type: "emotional", icon: "😬" },
      { id: "embarrassment", label: "Embarrassment", type: "emotional", icon: "😳" },
      { id: "excitement", label: "Excitement", type: "emotional", icon: "🤩" },
      { id: "anger", label: "Anger / Frustration", type: "emotional", icon: "💢" },
    ]
  },
  {
    phase: "Phase 3: Physical, Dietary & Lifestyle",
    desc: "Locomotion, exertion, stimulants, and gustatory triggers elevating core temperature",
    colorKey: "orange" as const,
    customType: "physical",
    placeholder: "e.g. Cycling, Energy drink...",
    items: [
      { id: "dancing", label: "Dancing", type: "physical", icon: "💃" },
      { id: "trekking", label: "Trekking / Walking", type: "physical", icon: "🥾" },
      { id: "physical_exertion", label: "Exercise / Exertion", type: "physical", icon: "🏃" },
      { id: "spicy_food", label: "Spicy Food", type: "dietary", icon: "🌶️" },
      { id: "caffeine", label: "Caffeine / Coffee", type: "dietary", icon: "☕" },
      { id: "hot_drinks", label: "Hot Drinks", type: "dietary", icon: "🍵" },
      { id: "alcohol", label: "Alcohol", type: "dietary", icon: "🍷" },
      { id: "heavy_meals", label: "Heavy Meals", type: "dietary", icon: "🍽️" },
      { id: "nicotine", label: "Nicotine", type: "lifestyle", icon: "🚬" },
    ]
  },
  {
    phase: "Phase 4: Medication, Systemic & Hormonal",
    desc: "Pharmacological and endocrine changes that alter central thermoregulation",
    colorKey: "purple" as const,
    customType: "medication",
    placeholder: "e.g. Antidepressant, Thyroid flare...",
    items: [
      { id: "bp_meds", label: "Blood Pressure Medication", type: "medication", icon: "💊" },
      { id: "diabetes_meds", label: "Insulin / Diabetes Medication", type: "medication", icon: "💉" },
      { id: "new_medication", label: "New Medication", type: "medication", icon: "🔔" },
      { id: "supplements", label: "Supplements / Herbal", type: "dietary", icon: "🌿" },
      { id: "hormonal", label: "Hormonal / Menopause", type: "systemic", icon: "🧬" },
      { id: "fever", label: "Fever / Infection", type: "systemic", icon: "🤒" },
    ]
  }
];

// ── FLO COLOR SCHEMES ────────────────────────────────────────────────────────
const FLO_THEMES = {
  emerald: {
    surface: "bg-emerald-100/75 border-emerald-200/90",
    unselected: "bg-emerald-50/90 border border-emerald-300/75 text-emerald-950 hover:bg-white/90",
    selected: "bg-emerald-200/95 border-2 border-emerald-600 text-emerald-950 shadow-xs ring-2 ring-emerald-500/25",
    badge: "bg-emerald-600 text-white",
    addBtn: "text-emerald-950 bg-emerald-50/90 hover:bg-white border-emerald-300/80",
    chip: "bg-emerald-50 text-emerald-950 border-emerald-300",
    chipDivider: "border-emerald-200/80",
    input: "border-emerald-300 bg-white",
    addSolid: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  amber: {
    surface: "bg-amber-100/75 border-amber-200/90",
    unselected: "bg-amber-50/90 border border-amber-300/75 text-amber-950 hover:bg-white/90",
    selected: "bg-amber-200/95 border-2 border-amber-600 text-amber-950 shadow-xs ring-2 ring-amber-500/25",
    badge: "bg-amber-600 text-white",
    addBtn: "text-amber-950 bg-amber-50/90 hover:bg-white border-amber-300/80",
    chip: "bg-amber-100 text-amber-900 border-amber-300",
    chipDivider: "border-amber-200/80",
    input: "border-amber-300 bg-white",
    addSolid: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  sky: {
    surface: "bg-sky-100/70 border-sky-200/90",
    unselected: "bg-sky-50/90 border border-sky-300/75 text-sky-950 hover:bg-white/90",
    selected: "bg-sky-200/95 border-2 border-sky-600 text-sky-950 shadow-xs ring-2 ring-sky-500/25",
    badge: "bg-sky-600 text-white",
    addBtn: "text-sky-950 bg-sky-50/90 hover:bg-white border-sky-300/80",
    chip: "bg-white/85 text-sky-950 border-sky-300",
    chipDivider: "border-sky-200/80",
    input: "border-sky-300 bg-white",
    addSolid: "bg-sky-600 hover:bg-sky-700 text-white",
  },
  rose: {
    surface: "bg-rose-100/70 border-rose-200/90",
    unselected: "bg-rose-50/90 border border-rose-300/75 text-rose-950 hover:bg-white/90",
    selected: "bg-rose-200/95 border-2 border-rose-600 text-rose-950 shadow-xs ring-2 ring-rose-500/25",
    badge: "bg-rose-600 text-white",
    addBtn: "text-rose-950 bg-rose-50/90 hover:bg-white border-rose-300/80",
    chip: "bg-white/85 text-rose-950 border-rose-300",
    chipDivider: "border-rose-200/80",
    input: "border-rose-300 bg-white",
    addSolid: "bg-rose-600 hover:bg-rose-700 text-white",
  },
  orange: {
    surface: "bg-orange-100/70 border-orange-200/90",
    unselected: "bg-orange-50/90 border border-orange-300/75 text-orange-950 hover:bg-white/90",
    selected: "bg-orange-200/95 border-2 border-orange-600 text-orange-950 shadow-xs ring-2 ring-orange-500/25",
    badge: "bg-orange-600 text-white",
    addBtn: "text-orange-950 bg-orange-50/90 hover:bg-white border-orange-300/80",
    chip: "bg-white/85 text-orange-950 border-orange-300",
    chipDivider: "border-orange-200/80",
    input: "border-orange-300 bg-white",
    addSolid: "bg-orange-600 hover:bg-orange-700 text-white",
  },
  purple: {
    surface: "bg-purple-100/70 border-purple-200/90",
    unselected: "bg-purple-50/90 border border-purple-300/75 text-purple-950 hover:bg-white/90",
    selected: "bg-purple-200/95 border-2 border-purple-600 text-purple-950 shadow-xs ring-2 ring-purple-500/25",
    badge: "bg-purple-600 text-white",
    addBtn: "text-purple-950 bg-purple-50/90 hover:bg-white border-purple-300/80",
    chip: "bg-white/85 text-purple-950 border-purple-300",
    chipDivider: "border-purple-200/80",
    input: "border-purple-300 bg-white",
    addSolid: "bg-purple-600 hover:bg-purple-700 text-white",
  },
};

const HDSS_GRADES = [
  {
    grade: 1 as SeverityLevel,
    title: "HDSS 1 · Mild",
    subtitle: "Never noticeable",
    desc: "Sweating is never noticeable and never interferes with daily life.",
    unselected: "bg-emerald-50/90 border-emerald-200/90 text-emerald-950 hover:bg-emerald-100/75 hover:border-emerald-300",
    selected: "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-200/70 ring-2 ring-emerald-400/35",
    subUnselected: "text-emerald-800/80",
    subSelected: "text-emerald-50",
    dot: "bg-emerald-500",
  },
  {
    grade: 2 as SeverityLevel,
    title: "HDSS 2 · Moderate",
    subtitle: "Tolerable",
    desc: "Tolerable, but sometimes interferes with daily activities.",
    unselected: "bg-amber-50/90 border-amber-200/90 text-amber-950 hover:bg-amber-100/75 hover:border-amber-300",
    selected: "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-200/70 ring-2 ring-amber-400/35",
    subUnselected: "text-amber-800/80",
    subSelected: "text-amber-50",
    dot: "bg-amber-500",
  },
  {
    grade: 3 as SeverityLevel,
    title: "HDSS 3 · Severe",
    subtitle: "Barely tolerable",
    desc: "Barely tolerable; frequently interferes with daily tasks.",
    unselected: "bg-orange-50/90 border-orange-200/90 text-orange-950 hover:bg-orange-100/75 hover:border-orange-300",
    selected: "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-200/70 ring-2 ring-orange-400/35",
    subUnselected: "text-orange-800/80",
    subSelected: "text-orange-50",
    dot: "bg-orange-500",
  },
  {
    grade: 4 as SeverityLevel,
    title: "HDSS 4 · Intolerable",
    subtitle: "Intolerable",
    desc: "Intolerable; constantly interferes with daily activities.",
    unselected: "bg-rose-50/90 border-rose-200/90 text-rose-950 hover:bg-rose-100/75 hover:border-rose-300",
    selected: "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-200/70 ring-2 ring-rose-400/35",
    subUnselected: "text-rose-800/80",
    subSelected: "text-rose-50",
    dot: "bg-rose-500",
  },
];

// ── LIVE ANALOG WALL CLOCK COMPONENT ─────────────────────────────────────────
const AnalogWallClock = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const seconds = now.getSeconds();
  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = hours * 30 + minutes * 0.5;

  const ticks = Array.from({ length: 60 }, (_, i) => i);

  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative w-[126px] h-[126px] sm:w-44 sm:h-44 lg:w-48 lg:h-48 rounded-full p-1.5 sm:p-2 bg-gradient-to-br from-slate-200 via-white to-indigo-100 shadow-[0_10px_28px_-8px_rgba(30,41,59,0.26),inset_0_1px_2px_rgba(255,255,255,0.95)] border border-slate-200/90">
        <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-[inset_0_2px_4px_rgba(15,23,42,0.06)]">
          <defs>
            <radialGradient id="clockDialGrad" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f1f5f9" />
            </radialGradient>
          </defs>
          <circle cx="80" cy="80" r="76" fill="url(#clockDialGrad)" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="80" cy="80" r="71" fill="none" stroke="#e2e8f0" strokeWidth="0.75" />

          {/* Tick marks */}
          {ticks.map((t) => {
            const isHour = t % 5 === 0;
            const angle = (t * 6 * Math.PI) / 180;
            const rOuter = 68;
            const rInner = isHour ? 59.5 : 63.5;
            const x1 = 80 + rInner * Math.sin(angle);
            const y1 = 80 - rInner * Math.cos(angle);
            const x2 = 80 + rOuter * Math.sin(angle);
            const y2 = 80 - rOuter * Math.cos(angle);
            return (
              <line
                key={t}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isHour ? "#1e293b" : "#94a3b8"}
                strokeWidth={isHour ? 2.4 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Numerals */}
          <text x="80" y="34" textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize="13.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif">12</text>
          <text x="128" y="81" textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize="13.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif">3</text>
          <text x="80" y="128" textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize="13.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif">6</text>
          <text x="32" y="81" textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize="13.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif">9</text>

          {/* Hour hand */}
          <g transform={`rotate(${hourDeg} 80 80)`}>
            <line x1="80" y1="86" x2="80" y2="47" stroke="#0f172a" strokeWidth="4.4" strokeLinecap="round" />
          </g>

          {/* Minute hand */}
          <g transform={`rotate(${minDeg} 80 80)`}>
            <line x1="80" y1="88" x2="80" y2="33" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* Second hand */}
          <g transform={`rotate(${secDeg} 80 80)`}>
            <line x1="80" y1="95" x2="80" y2="25" stroke="#0d9488" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="80" cy="95" r="2.3" fill="#0d9488" />
          </g>

          {/* Center pin */}
          <circle cx="80" cy="80" r="4.6" fill="#0f172a" />
          <circle cx="80" cy="80" r="2.1" fill="#14b8a6" />
        </svg>
      </div>
      <p className="mt-2.5 text-xs font-mono font-bold text-slate-800 bg-slate-100/90 border border-slate-200/80 px-3 py-0.5 rounded-full tabular-nums">
        {format(now, "h:mm:ss a")}
      </p>
    </div>
  );
};

// ── ANCHORED MICRO-TOOLTIP COMPONENT ─────────────────────────────────────────
const MicroTooltip = ({
  icon,
  title,
  mechanism,
  align = "center",
  onDismiss
}: {
  icon: string;
  title: string;
  mechanism: string;
  align?: "left" | "right" | "center";
  onDismiss: () => void;
}) => {
  const alignClasses =
    align === "left" ? "left-0" :
    align === "right" ? "right-0" :
    "left-1/2 -translate-x-1/2";

  const arrowClasses =
    align === "left" ? "left-6" :
    align === "right" ? "right-6" :
    "left-1/2 -translate-x-1/2";

  return (
    <div
      onClick={onDismiss}
      className={`absolute bottom-[calc(100%+8px)] ${alignClasses} z-50 w-56 sm:w-64 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white border border-teal-400/50 shadow-2xl cursor-pointer select-none animate-in fade-in zoom-in-95 duration-150`}
    >
      <div className="flex items-center justify-between gap-1.5 mb-1">
        <div className="flex items-center gap-1.5 truncate">
          <span className="text-xs">{icon}</span>
          <span className="text-[10px] font-bold text-teal-300 truncate">{title}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
          className="text-slate-400 hover:text-white p-0.5"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <p className="text-[10px] text-slate-200 leading-tight">
        {mechanism}
      </p>
      <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/10 text-[8px] text-teal-300/80 font-mono">
        <span>Clinical insight</span>
        <span>Tap to close</span>
      </div>
      <div className={`absolute top-full ${arrowClasses} border-4 border-transparent border-t-slate-900`} />
    </div>
  );
};

// ── MAIN LOG EPISODE COMPONENT ───────────────────────────────────────────────
const LogEpisode = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { trackAction } = useEngagement();
  const { episodes } = useEpisodes();
  const searchParams = new URLSearchParams(location.search);
  const isNow = searchParams.get("now") === "true";

  // Form State
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState<string>(format(new Date(), "HH:mm"));
  const [severity, setSeverity] = useState<SeverityLevel | null>(null);

  // Compute combined timestamp date & time for upper-right header synchronization
  const selectedTimestampDate = useMemo(() => {
    if (!date) return new Date();
    const [h, m] = (time || "00:00").split(":").map(Number);
    const d = new Date(date);
    d.setHours(isNaN(h) ? 0 : h, isNaN(m) ? 0 : m, 0, 0);
    return d;
  }, [date, time]);
  const [bodyAreas, setBodyAreas] = useState<string[]>([]);
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [isNotebookOpen, setIsNotebookOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDryDay, setIsDryDay] = useState<boolean>(false);
  const [dryDayFactors, setDryDayFactors] = useState<string[]>([]);
  const [showInsights, setShowInsights] = useState<boolean>(false);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState<boolean>(false);
  const [lastLoggedDisplay, setLastLoggedDisplay] = useState<string>("");
  const [lastSavedEpisodeId, setLastSavedEpisodeId] = useState<string | null>(null);

  // Custom Items State
  const [showCustomPrimaryAreaInput, setShowCustomPrimaryAreaInput] = useState(false);
  const [customPrimaryAreaText, setCustomPrimaryAreaText] = useState("");
  const [customPrimaryAreas, setCustomPrimaryAreas] = useState<string[]>([]);
  const [showCustomAreaInput, setShowCustomAreaInput] = useState(false);
  const [customAreaText, setCustomAreaText] = useState("");
  const [activeCustomTriggerPhase, setActiveCustomTriggerPhase] = useState<string | null>(null);
  const [customTriggerInputs, setCustomTriggerInputs] = useState<Record<string, string>>({});
  const [customTriggerPhaseMap, setCustomTriggerPhaseMap] = useState<Record<string, string>>({});

  // 10s Micro-Tooltip Lifecycle
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const tooltipTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerTooltip = (id: string) => {
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    if (!CLINICAL_KNOWLEDGE[id]) {
      setActiveTooltipId(null);
      return;
    }
    setActiveTooltipId(id);
    tooltipTimerRef.current = setTimeout(() => {
      setActiveTooltipId(null);
      tooltipTimerRef.current = null;
    }, 10000);
  };

  useEffect(() => {
    return () => {
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    };
  }, []);

  // Live Accurate Time Sync
  const syncLiveTime = useCallback(() => {
    const currentNow = new Date();
    setDate(currentNow);
    setTime(format(currentNow, "HH:mm"));
  }, []);

  useEffect(() => {
    syncLiveTime();
    const handleFocus = () => syncLiveTime();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") syncLiveTime();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [syncLiveTime]);

  useEffect(() => {
    const lastLogTime = localStorage.getItem(LAST_LOG_TIME_KEY);
    if (lastLogTime) {
      setLastLoggedDisplay(format(new Date(parseInt(lastLogTime)), "MMM d, h:mm a"));
    } else {
      setLastLoggedDisplay("First time logging");
    }
  }, []);

  useEffect(() => {
    if (isNow) syncLiveTime();
  }, [isNow, syncLiveTime]);

  const episodesThisWeek = useMemo(() => {
    if (!episodes) return 0;
    return episodes.filter(e => {
      const diff = (Date.now() - new Date(e.datetime).getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 7;
    }).length;
  }, [episodes]);

  // Toggles
  const toggleArea = (areaId: string) => {
    setBodyAreas(prev =>
      prev.includes(areaId) ? prev.filter(a => a !== areaId) : [...prev, areaId]
    );
  };

  const toggleTrigger = (item: { id: string; label: string; type: string }) => {
    setTriggers(prev => {
      const exists = prev.some(t => t.value === item.id);
      if (exists) {
        return prev.filter(t => t.value !== item.id);
      } else {
        return [...prev, { type: item.type as any, value: item.id, label: item.label } as unknown as Trigger];
      }
    });
  };

  const toggleDryFactor = (label: string) => {
    setDryDayFactors(prev =>
      prev.includes(label) ? prev.filter(f => f !== label) : [...prev, label]
    );
  };

  const handleAddCustomPrimaryArea = () => {
    const trimmed = customPrimaryAreaText.trim();
    if (trimmed) {
      if (!bodyAreas.includes(trimmed)) {
        setBodyAreas(prev => [...prev, trimmed]);
      }
      if (!customPrimaryAreas.includes(trimmed)) {
        setCustomPrimaryAreas(prev => [...prev, trimmed]);
      }
      setCustomPrimaryAreaText("");
      setShowCustomPrimaryAreaInput(false);
    }
  };

  const handleAddCustomArea = () => {
    const trimmed = customAreaText.trim();
    if (trimmed && !bodyAreas.includes(trimmed)) {
      setBodyAreas(prev => [...prev, trimmed]);
      setCustomAreaText("");
      setShowCustomAreaInput(false);
    }
  };

  const handleAddCustomTriggerForPhase = (phase: string, customType: string) => {
    const trimmed = (customTriggerInputs[phase] || "").trim();
    if (trimmed) {
      if (!triggers.some(t => t.value === trimmed)) {
        setTriggers(prev => [...prev, { type: customType as any, value: trimmed, label: trimmed } as unknown as Trigger]);
      }
      setCustomTriggerPhaseMap(prev => ({ ...prev, [trimmed]: phase }));
      setCustomTriggerInputs(prev => ({ ...prev, [phase]: "" }));
      setActiveCustomTriggerPhase(null);
    }
  };

  // Submit Handler
  const handleSubmit = useCallback(async (
    e?: React.FormEvent,
    manualNotes?: string,
    manualBodyAreas?: string[],
    manualTriggers?: Trigger[],
    manualSeverity?: SeverityLevel
  ) => {
    if (e) e.preventDefault();
    const finalBodyAreas = isDryDay ? [] : (manualBodyAreas ?? bodyAreas);
    const finalTriggers = isDryDay ? [] : (manualTriggers ?? triggers);
    const finalSeverity = isDryDay ? (1 as SeverityLevel) : (manualSeverity ?? severity);

    if (!user) {
      toast({ title: "Authentication required", description: "Please log in to save episodes.", variant: "destructive" });
      navigate("/login");
      return;
    }
    if (!date) {
      toast({ title: "Date required", description: "Please select a date for the episode.", variant: "destructive" });
      return;
    }
    if (!isDryDay && finalSeverity === null) {
      toast({ title: "HDSS grade required", description: "Please tap your current HDSS grade (1–4) for this episode.", variant: "destructive" });
      return;
    }
    if (!isDryDay && finalBodyAreas.length === 0) {
      if (manualNotes === undefined) {
        toast({ title: "Body areas required", description: "Please select at least one affected body area.", variant: "destructive" });
        return;
      }
    }

    // Daily limit check for non-warriors
    const eligibility = checkWarriorEligibility(episodes || []);
    if (!eligibility.unlocked && hasLoggedToday(episodes || [])) {
      toast({
        title: "Daily logging limit reached ⏳",
        description: "Non-warriors can log 1 episode per day. Log 8 flare-ups across 2 weeks to unlock the Hyperhidrosis Warrior Badge for unlimited daily logs.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    const [hours, minutes] = time.split(":").map(Number);
    const datetime = new Date(date);
    datetime.setHours(hours, minutes);

    const baseNotes = manualNotes !== undefined ? manualNotes : notes;
    const finalNotes = isDryDay
      ? [
          dryDayFactors.length > 0 ? `Factors: ${dryDayFactors.join(", ")}` : "",
          baseNotes?.trim() ? `Context: ${baseNotes.trim()}` : ""
        ].filter(Boolean).join(" | ") || "Dry day / maintenance logged"
      : baseNotes;

    try {
      const triggerStrings = finalTriggers.map((t) =>
        JSON.stringify({ type: t.type, value: t.value, label: t.label })
      );

      const { data, error } = await supabase.from("episodes").insert({
        user_id: user.id,
        severity: finalSeverity,
        body_areas: finalBodyAreas,
        triggers: triggerStrings,
        notes: finalNotes || null,
        date: datetime.toISOString(),
        is_dry_day: isDryDay,
      }).select();

      if (error) throw error;

      if (data && data[0]) {
        setLastSavedEpisodeId(data[0].id);
        localStorage.setItem(CURRENT_HDSS_KEY, finalSeverity.toString());
        const existingLogsStr = localStorage.getItem("sweatSmartLogs");
        const existingLogs = existingLogsStr ? JSON.parse(existingLogsStr) : [];
        const newLog = {
          id: data[0].id,
          datetime: datetime.toISOString(),
          severityLevel: finalSeverity,
          is_dry_day: isDryDay,
          hdssLevel: finalSeverity
        };
        localStorage.setItem("sweatSmartLogs", JSON.stringify([newLog, ...existingLogs]));
      }

      if (isDryDay) {
        trackAction("dry_mode_entries");
      } else {
        trackAction("episodes_logged");
      }

      loggingReminderService.handleLogSaved();

      setIsLoadingInsights(true);
      try {
        const triggerData = (finalTriggers || []).map(t => ({
          type: t.type,
          value: t.value,
          label: t.label,
        }));

        const newEpisodeForStreak = {
          id: data?.[0]?.id || "temp",
          datetime: datetime.toISOString(),
          severityLevel: finalSeverity,
          is_dry_day: isDryDay,
          hdssLevel: finalSeverity
        };

        const fullEpisodesList = [newEpisodeForStreak, ...(episodes || [])];

        let loadedState = newInsightState();
        if (user?.id) {
          try {
            loadedState = await loadInsightState(user.id);
          } catch (stErr) {
            console.warn("Could not load insight state, using fresh default state:", stErr);
          }
        }

        const savedEpId = data?.[0]?.id || "temp";
        const dtRaw = (profile as any)?.diagnosis_type || (profile as any)?.diagnosisType || "";
        const declaredType = dtRaw.includes("Primary") ? "primary" : dtRaw.includes("Secondary") ? "secondary" : "unsure";

        const bracketMap: Record<string, number> = {
          "Childhood under 13": 10,
          "Teens 13-19": 16,
          "20-25": 23,
          "26-39": 32,
          "40 or older": 45,
        };
        const onsetAge = (profile as any)?.onset_bracket ? (bracketMap[(profile as any).onset_bracket] ?? null) : (profile?.age ? Number(profile.age) : null);
        const familyHistory = (profile as any)?.family_history === "Yes" ? true : (profile as any)?.family_history === "No" ? false : null;
        const nightSweats = (profile as any)?.night_sweats === "Never" ? false : (profile as any)?.night_sweats ? true : null;
        const onMedication = typeof (profile as any)?.on_medication === "boolean" ? (profile as any).on_medication : null;
        const conditions = Array.isArray((profile as any)?.conditions) ? (profile as any).conditions : undefined;

        const insights = generateEpisodeInsights(
          {
            severity: finalSeverity,
            bodyAreas: finalBodyAreas as string[],
            triggers: triggerData,
            notes: finalNotes,
            isDryDay,
            datetime: datetime.toISOString(),
            episodeId: savedEpId,
            episodesList: fullEpisodesList as any[],
            userName: profile?.display_name || undefined,
            profile: {
              declaredType,
              onsetAge,
              familyHistory,
              nightSweats,
              onMedication,
              conditions,
            },
          },
          loadedState
        );

        if (user?.id && !isDryDay) {
          try {
            await supabase.from("profiles").update({
              pattern_reading: insights.lean,
              pattern_confidence: insights.readingConfidence,
              pattern_episode_count: insights.entries,
              pattern_updated_at: new Date().toISOString(),
            } as any).eq("user_id", user.id);
          } catch (patErr) {
            console.warn("Could not save pattern reading to profile:", patErr);
          }
        }

        if (user?.id && insights.newState) {
          try {
            await saveInsightState(user.id, insights.newState);
          } catch (saveStErr) {
            console.warn("Could not save updated insight state:", saveStErr);
          }
        }

        let finalInsights: any = { ...insights, source: 'fallback' };
        if (!isDryDay && user?.id) {
          try {
            const location = await new Promise<{ lat: number; lon: number } | undefined>((resolve) => {
              if (!navigator.geolocation) return resolve(undefined);
              const timer = setTimeout(() => resolve(undefined), 3000);
              navigator.geolocation.getCurrentPosition(
                (pos) => { clearTimeout(timer); resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); },
                () => { clearTimeout(timer); resolve(undefined); },
                { maximumAge: 30 * 60 * 1000, timeout: 3000 },
              );
            });
            const aiCall = supabase.functions.invoke('generate-episode-insights', {
              body: {
                severity: finalSeverity,
                bodyAreas: finalBodyAreas,
                triggers: triggerData,
                notes: finalNotes,
                isDryDay: false,
                episodeId: savedEpId,
                userName: profile?.display_name || undefined,
                recentRelief: insights.immediateRelief || [],
                location,
                profile: { declaredType, onsetAge, familyHistory, nightSweats, onMedication, conditions },
              },
            });
            const res = await aiCall;
            if (res && !res.error && res.data?.insights?.clinicalAnalysis) {
              finalInsights = { ...insights, ...res.data.insights, source: 'ai' };
            }
          } catch (aiErr) {
            console.warn('AI analysis unavailable, using offline engine:', aiErr);
          }
        }
        setAiInsights(finalInsights);
        toast(
          isDryDay
            ? { title: "Dry day recorded ✨", description: "Zero sweating logged for this period." }
            : { title: "Episode logged 🎉", description: "Clinical recommendations generated." }
        );
      } catch (insightError) {
        console.error("Insight error:", insightError);
      } finally {
        setIsLoadingInsights(false);
        setShowInsights(true);
      }
    } catch (error) {
      toast({ title: "Failed to log", description: "Could not save your episode.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  }, [user, date, time, severity, bodyAreas, triggers, notes, isDryDay, dryDayFactors, episodes, navigate, toast, trackAction]);

  // Voice logging hook
  const {
    isListening,
    voiceStatus,
    startListening,
    stopListening,
    transcript,
    volume,
  } = useVoiceLogging({
    onAnalysisComplete: async (detectedAreas, detectedTriggers, transcriptText, extractedSeverity) => {
      setBodyAreas(detectedAreas);
      setTriggers(detectedTriggers);
      setNotes(transcriptText);
      if (transcriptText?.trim()) setIsNotebookOpen(true);

      const finalSeverity = extractedSeverity ? (extractedSeverity as SeverityLevel) : severity;
      if (extractedSeverity) setSeverity(finalSeverity);

      if (!finalSeverity) {
        toast({
          title: "Almost done — pick your HDSS grade",
          description: "Your areas, triggers, and notes are filled in. Tap HDSS 1–4, then Record Episode.",
        });
        return;
      }

      await handleSubmit(
        undefined,
        transcriptText,
        detectedAreas,
        detectedTriggers,
        finalSeverity
      );
    }
  });

  const voiceUIStatus = {
    LISTENING: { label: "LISTENING", hint: "Speak naturally about your episode" },
    CONFIRMING: { label: "CONFIRMING", hint: "Processing symptoms..." },
    REASONING: { label: "REASONING", hint: "Synthesizing clinical markers" },
    SAVING: { label: "SAVING", hint: "Saving episode record" },
  }[voiceStatus as string] || { label: "Voice log", hint: "Tap to record by voice" };

  if (showInsights) {
    return (
      <AppLayout>
        <div className="min-h-screen bg-background py-8 px-4 text-foreground">
          <div className="max-w-xl mx-auto space-y-4">
            {isLoadingInsights ? (
              <EpisodeProcessingView onComplete={() => setIsLoadingInsights(false)} />
            ) : aiInsights ? (
              <AIGeneratedInsights insights={aiInsights} />
            ) : (
              <div className="w-full bg-card rounded-lg p-6 border border-border text-center">
                <p className="text-card-foreground text-sm">Episode saved. View your history for full longitudinal tracking.</p>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                onClick={() => navigate("/home")}
                className="w-full min-h-[56px] rounded-lg bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 text-sm"
              >
                <LayoutDashboard className="h-4 w-4" /> Go to Dashboard
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => {
                    syncLiveTime();
                    setSeverity(null);
                    setBodyAreas([]);
                    setCustomPrimaryAreas([]);
                    setCustomTriggerPhaseMap({});
                    setCustomTriggerInputs({});
                    setActiveCustomTriggerPhase(null);
                    setTriggers([]);
                    setNotes("");
                    setIsNotebookOpen(false);
                    setIsDryDay(false);
                    setDryDayFactors([]);
                    setShowInsights(false);
                    setAiInsights(null);
                  }}
                  className="min-h-[56px] rounded-lg border border-border bg-card hover:bg-accent text-card-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <Plus className="h-3.5 w-3.5" /> Log Another
                </Button>
                <Button
                  onClick={() => navigate("/history")}
                  className="min-h-[56px] rounded-lg border border-border bg-card hover:bg-accent text-card-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <History className="h-3.5 w-3.5" /> View History
                </Button>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/70 lg:bg-transparent pb-28 lg:pb-12">

        <div className="w-full max-w-6xl mx-auto px-0 lg:px-6 lg:pt-2">
          {/* ── TOP HERO HEADER (CORNER BADGE + DATE/TIME; CENTERED TITLE) ───── */}
          <div className="w-full bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white pt-2.5 pb-6 px-2.5 sm:px-3.5 rounded-b-[2rem] lg:rounded-3xl shadow-xl mb-5 border border-white/10">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] sm:tracking-[0.2em] text-teal-300 bg-teal-500/15 px-2.5 sm:px-3 py-1 rounded-full border border-teal-400/30 shrink-0">
                ✦ Clinical Suite
              </span>
              <div className="flex flex-col sm:flex-row items-end sm:items-center sm:gap-2 bg-white/[0.08] border border-white/15 rounded-2xl sm:rounded-full px-3 sm:px-3.5 py-1 sm:py-1.5 text-right shrink-0">
                <p className="text-[11px] sm:text-sm font-bold text-white whitespace-nowrap leading-tight">{format(selectedTimestampDate, "EEEE, MMM d")}</p>
                <span className="hidden sm:inline text-white/30 text-xs">•</span>
                <p className="text-[10px] sm:text-xs text-teal-300 font-mono font-semibold whitespace-nowrap leading-tight">{format(selectedTimestampDate, "h:mm a")}</p>
              </div>
            </div>
            <div className="text-center mt-3 sm:mt-2 px-3 sm:px-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Log Episode
              </h1>
              <p className="text-xs sm:text-sm text-slate-300/85 mt-1 max-w-2xl mx-auto leading-relaxed">
                Standardized HDSS &amp; anatomical tracking. Every entry dynamically refines your clinical care algorithms.
              </p>
            </div>
          </div>

          <div className="w-full px-4 lg:px-0 flex flex-col gap-4 lg:gap-6">
            {/* ── ROW 1: AFFECTED AREAS (LEFT) & CORE CONTROLS (RIGHT) ─────────── */}
            <div className="contents lg:grid lg:grid-cols-12 lg:gap-6 lg:items-stretch">
              {/* ── RIGHT COLUMN ON DESKTOP (TIMESTAMP, DRY MODE, HDSS) ────────── */}
              <div className="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-5 lg:order-2 lg:min-w-0 lg:w-full">

                {/* ── CARD: LIVE ANALOG WALL CLOCK, DATE & TIME ────────────────── */}
                <div className="order-1 lg:order-none w-full bg-white rounded-3xl px-4 pt-4 pb-5 sm:px-5 lg:px-6 lg:pt-4 lg:pb-5 shadow-xs border border-slate-100 lg:flex-1 lg:flex lg:flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-indigo-600" />
                      <h3 className="text-sm lg:text-base font-bold text-slate-800">Timestamp</h3>
                    </div>
                    <button
                      type="button"
                      onClick={syncLiveTime}
                      className="text-[10px] lg:text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-full transition-colors whitespace-nowrap"
                    >
                      Sync Current Time
                    </button>
                  </div>
                  <div className="flex flex-row items-start gap-3 sm:gap-5 lg:gap-6 mt-1">
                    <AnalogWallClock />
                    <div className="flex-1 min-w-0 flex flex-col justify-center space-y-2.5 sm:space-y-4 min-h-[126px] sm:min-h-[176px] lg:min-h-[192px]">
                      <div>
                        <Label className="text-[11px] font-semibold text-slate-500 mb-1 sm:mb-1.5 block">Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className="w-full h-10 sm:h-12 lg:h-[52px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700 transition-colors"
                            >
                              <span className="truncate">{date ? format(date, "MMM d, yyyy") : "Date"}</span>
                              <CalendarIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 shrink-0 ml-1" />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0 rounded-2xl shadow-2xl border-slate-200">
                            <Calendar mode="single" selected={date} onSelect={setDate} disabled={(d) => d > new Date()} />
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div>
                        <Label className="text-[11px] font-semibold text-slate-500 mb-1 sm:mb-1.5 block">Episode Time</Label>
                        <div className="h-10 sm:h-12 lg:h-[52px] px-2.5 sm:px-3.5 rounded-xl sm:rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center">
                          <Input
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="w-full border-0 bg-transparent p-0 text-xs sm:text-sm font-semibold text-slate-700 h-auto focus-visible:ring-0 focus-visible:ring-offset-0"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── CARD: DRY MODE TOGGLE ────────────────────────────────────── */}
                <div className="order-2 lg:order-none w-full bg-white rounded-3xl p-5 lg:p-6 shadow-xs border border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 text-lg font-bold shrink-0">
                      ✨
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm lg:text-base font-bold text-slate-800">Dry Mode / Treatment Active</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Zero active sweating or therapy maintenance day</p>
                    </div>
                  </div>
                  <Switch
                    checked={isDryDay}
                    onCheckedChange={setIsDryDay}
                    className="data-[state=checked]:bg-teal-500 shrink-0"
                  />
                </div>

                {!isDryDay ? (
                  /* ── CARD 1: EPISODE SEVERITY (HDSS 1-4, NO DEFAULT) ────────── */
                  <div className="order-3 lg:order-none w-full bg-white rounded-3xl p-5 lg:p-6 shadow-xs border border-slate-100 lg:flex-[1.6] lg:flex lg:flex-col lg:justify-between">
                    <div className="mb-3 lg:mb-4">
                      <span className="text-indigo-600 font-bold text-xs uppercase tracking-wider block">Validated Scale</span>
                      <h3 className="text-sm lg:text-base font-bold text-slate-800">Hyperhidrosis Disease Severity (HDSS)</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Tap the grade that matches your episode right now</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 lg:gap-3 lg:flex-1">
                      {HDSS_GRADES.map(item => {
                        const isSelected = severity === item.grade;
                        return (
                          <button
                            key={item.grade}
                            type="button"
                            onClick={() => setSeverity(item.grade)}
                            className={cn(
                              "p-3 lg:p-4 rounded-2xl text-left border transition-all active:scale-[0.98] relative overflow-hidden flex flex-col justify-center",
                              isSelected ? item.selected : item.unselected
                            )}
                          >
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="inline-flex items-center gap-1.5 text-xs lg:text-sm font-bold">
                                {!isSelected && <span className={cn("w-2 h-2 rounded-full shrink-0", item.dot)} />}
                                {item.title}
                              </span>
                            </div>
                            <p className={cn("text-[11px] lg:text-xs line-clamp-2", isSelected ? item.subSelected : item.subUnselected)}>
                              {item.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 lg:mt-4 p-3 lg:p-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] lg:text-xs text-slate-600 flex items-start gap-2">
                      <Info className="h-3.5 w-3.5 lg:h-4 lg:w-4 text-slate-400 mt-0.5 shrink-0" />
                      <span>
                        {severity
                          ? HDSS_GRADES.find(g => g.grade === severity)?.desc
                          : "No grade selected yet — tap HDSS 1, 2, 3, or 4 above."}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* ── ACTIONS BAR (IN-COLUMN WHEN DRY MODE IS ON) ─────────────── */
                  <div className="order-9 lg:order-none w-full relative overflow-hidden p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-teal-950 text-white border border-teal-400/25 shadow-[0_18px_38px_-14px_rgba(15,23,42,0.5)] flex flex-col justify-center gap-3.5 lg:mt-auto">
                    <div aria-hidden="true" className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-teal-400/20 blur-2xl" />
                    <div className="relative text-center space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-teal-300 bg-teal-500/15 border border-teal-400/30 px-2.5 py-0.5 rounded-full">
                        ✦ Ready to Save
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                        Save Your Dry Day
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Log this treatment or zero-sweating day to strengthen your recovery streak.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      disabled={isSubmitting}
                      className={cn(
                        "relative overflow-hidden w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-400 hover:from-teal-300 hover:to-indigo-300 text-white font-extrabold transition-all shadow-lg shadow-teal-500/25 text-sm flex items-center justify-center gap-2 active:scale-[0.99]",
                        isSubmitting && "cursor-wait animate-beam-glow"
                      )}
                    >
                      {isSubmitting ? (
                        <>
                          <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-beam-sweep" />
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                          <span className="relative">Saving Dry Day...</span>
                        </>
                      ) : (
                        <>
                          <BookmarkCheck className="h-4 w-4 stroke-[2.5] text-white" />
                          Record Dry Day
                        </>
                      )}
                    </button>
                    <p className="relative text-center text-[11px] font-medium text-teal-200/85">
                      {episodesThisWeek} total episode{episodesThisWeek !== 1 ? "s" : ""} recorded in the past 7 days
                    </p>
                  </div>
                )}

              </div>

              {/* ── LEFT COLUMN ON DESKTOP (AFFECTED AREAS OR DRY DAY CARD) ────── */}
              <div className="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-7 lg:order-1 lg:min-w-0 lg:w-full">
          {!isDryDay ? (
            <>
              {/* ── GOLDEN HEADER CARD: AFFECTED AREAS ─────────────────────────── */}
              <div className="order-4 lg:order-none w-full relative rounded-3xl px-5 pt-10 pb-5 bg-gradient-to-br from-amber-100 via-yellow-50 to-amber-200/80 border border-amber-300/80 shadow-xs">
                <span className="absolute top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-800 bg-amber-200/75 px-2.5 py-0.5 rounded-full border border-amber-300/80">
                  ✦ Anatomical Mapping
                </span>
                <h2 className="text-lg font-extrabold text-amber-950 tracking-tight">Affected Areas</h2>
                <p className="text-xs text-amber-900/80 mt-0.5 leading-relaxed">
                  Tap every area that sweated. Primary = classic focal zones, Secondary = truncal and whole-body zones.
                </p>
              </div>

              {/* ── CARD 2: PRIMARY FOCAL ZONES (FLO EMERALD THEME) ────────────── */}
              <div className="order-5 lg:order-none w-full bg-emerald-100/75 rounded-3xl p-5 shadow-xs border border-emerald-200/90">
                <div className="mb-3">
                  <span className="text-emerald-800 font-bold text-xs uppercase tracking-wider block">Primary Focal</span>
                  <h3 className="text-sm font-bold text-emerald-950">Classic Focal Zones</h3>
                  <p className="text-xs text-emerald-800/75">Bilateral, symmetrical eccrine distribution</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {PRIMARY_ZONES.map((zone, idx) => {
                    const isSelected = bodyAreas.includes(zone.id);
                    const isLeftCol = idx % 2 === 0;
                    const align = isLeftCol ? "left" : "right";
                    const info = CLINICAL_KNOWLEDGE[zone.id];
                    const theme = FLO_THEMES.emerald;

                    return (
                      <div key={zone.id} className="relative">
                        {activeTooltipId === zone.id && info && (
                          <MicroTooltip
                            icon={info.icon}
                            title={info.title}
                            mechanism={info.mechanism}
                            align={align}
                            onDismiss={() => setActiveTooltipId(null)}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            toggleArea(zone.id);
                            triggerTooltip(zone.id);
                          }}
                          className={cn(
                            "w-full min-h-[48px] py-2.5 px-3 rounded-2xl flex items-center justify-between gap-2 transition-all active:scale-95 text-left",
                            isSelected ? theme.selected : theme.unselected
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base shrink-0">{zone.icon}</span>
                            <span className="text-[11px] font-semibold leading-tight truncate">{zone.label}</span>
                          </div>
                          {isSelected && (
                            <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${theme.badge}`}>
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Primary Area Badges */}
                {bodyAreas.filter(a => customPrimaryAreas.includes(a) && !PRIMARY_ZONES.some(p => p.id === a)).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-emerald-200/80">
                    {bodyAreas
                      .filter(a => customPrimaryAreas.includes(a) && !PRIMARY_ZONES.some(p => p.id === a))
                      .map(customArea => (
                        <span
                          key={customArea}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-950 border border-emerald-300"
                        >
                          📍 {customArea}
                          <button
                            type="button"
                            onClick={() => {
                              toggleArea(customArea);
                              setCustomPrimaryAreas(prev => prev.filter(a => a !== customArea));
                            }}
                            className="hover:text-emerald-950"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                <div className="mt-3 pt-1">
                  {!showCustomPrimaryAreaInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomPrimaryAreaInput(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-emerald-950 bg-emerald-50/90 hover:bg-white transition-colors border border-emerald-300/80"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add custom area
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        value={customPrimaryAreaText}
                        onChange={(e) => setCustomPrimaryAreaText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomPrimaryArea())}
                        placeholder="e.g. Forehead, Wrists..."
                        className="h-9 text-xs rounded-xl border-emerald-300 bg-white w-48"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomPrimaryArea}
                        className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowCustomPrimaryAreaInput(false); setCustomPrimaryAreaText(""); }}
                        className="text-xs text-slate-500 hover:text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ── CARD 3: SECONDARY & TRUNCAL ZONES (HEAD & NECK SPLIT) ───────── */}
              <div className="order-6 lg:order-none w-full bg-amber-100/75 rounded-3xl p-5 shadow-xs border border-amber-200/90">
                <div className="mb-3">
                  <span className="text-amber-800 font-bold text-xs uppercase tracking-wider block">Secondary & Truncal</span>
                  <h3 className="text-sm font-bold text-amber-950">Truncal & Generalized Zones</h3>
                  <p className="text-xs text-amber-900/75">Systemic, endocrine, or compensatory sweating</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {TRUNCAL_ZONES.map((zone, idx) => {
                    const isSelected = bodyAreas.includes(zone.id);
                    const isLeftCol = idx % 2 === 0;
                    const align = isLeftCol ? "left" : "right";
                    const info = CLINICAL_KNOWLEDGE[zone.id];
                    const theme = FLO_THEMES.amber;

                    return (
                      <div key={zone.id} className="relative">
                        {activeTooltipId === zone.id && info && (
                          <MicroTooltip
                            icon={info.icon}
                            title={info.title}
                            mechanism={info.mechanism}
                            align={align}
                            onDismiss={() => setActiveTooltipId(null)}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            toggleArea(zone.id);
                            triggerTooltip(zone.id);
                          }}
                          className={cn(
                            "w-full min-h-[48px] py-2.5 px-3 rounded-2xl flex items-center justify-between gap-2 transition-all active:scale-95 text-left",
                            isSelected ? theme.selected : theme.unselected
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base shrink-0">{zone.icon}</span>
                            <span className="text-[11px] font-semibold leading-tight truncate">{zone.label}</span>
                          </div>
                          {isSelected && (
                            <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${theme.badge}`}>
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Area Badges */}
                {bodyAreas.filter(a => !PRIMARY_ZONES.some(p => p.id === a) && !TRUNCAL_ZONES.some(t => t.id === a) && !customPrimaryAreas.includes(a)).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-amber-200/80">
                    {bodyAreas
                      .filter(a => !PRIMARY_ZONES.some(p => p.id === a) && !TRUNCAL_ZONES.some(t => t.id === a) && !customPrimaryAreas.includes(a))
                      .map(customArea => (
                        <span
                          key={customArea}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300"
                        >
                          📍 {customArea}
                          <button
                            type="button"
                            onClick={() => toggleArea(customArea)}
                            className="hover:text-amber-950"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                <div className="mt-3 pt-1">
                  {!showCustomAreaInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomAreaInput(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-amber-950 bg-amber-50/90 hover:bg-white transition-colors border border-amber-300/80"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add custom area
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Input
                        value={customAreaText}
                        onChange={(e) => setCustomAreaText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomArea())}
                        placeholder="e.g. Lower legs, Flank..."
                        className="h-9 text-xs rounded-xl border-amber-300 w-48"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomArea}
                        className="h-9 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowCustomAreaInput(false); setCustomAreaText(""); }}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </>
          ) : (
            /* ── SPECIALIZED DRY DAY RECOVERY CARD ── */
            <div className="order-3 lg:order-none w-full bg-white rounded-3xl p-5 lg:p-6 shadow-xs border border-teal-100 space-y-4 animate-in fade-in duration-200 lg:h-full lg:flex lg:flex-col lg:justify-between">
              <div>
                <span className="text-teal-600 font-bold text-xs uppercase tracking-wider block">
                  Therapeutic Success Tracking
                </span>
                <h3 className="text-sm font-bold text-slate-800">What Kept You Dry Today?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tap all treatments, environments, and routines that contributed to zero sweating today.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  "🧴 Clinical Antiperspirant (Applied Last Night)",
                  "💊 Oral Medication (e.g., Glycopyrrolate)",
                  "⚡ Iontophoresis / In-Clinic Therapy",
                  "❄️ Continuous AC / Personal Fan",
                  "🧘 Low Stress / Restful Day",
                  "👕 Breathable / Natural Fabrics",
                  "🌿 Cool / Low-Humidity Climate"
                ].map((factor) => {
                  const isSelected = dryDayFactors.includes(factor);
                  return (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => toggleDryFactor(factor)}
                      className={cn(
                        "py-2 px-3 rounded-2xl text-xs font-semibold border transition-all text-left flex items-center gap-1.5 active:scale-95",
                        isSelected
                          ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                          : "bg-teal-50/60 text-teal-950 border-teal-200/70 hover:bg-teal-100/60"
                      )}
                    >
                      <span>{factor}</span>
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <Label htmlFor="dry-notes" className="text-xs font-bold text-slate-700 block mb-1">
                  Notes & Environmental Context <span className="font-normal text-slate-400">— What worked?</span>
                </Label>
                <Textarea
                  id="dry-notes"
                  placeholder="e.g., Applied Qbrexza at 10 PM last night, kept desk fan on low, worked in an air-conditioned room all afternoon..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="rounded-2xl border-slate-200 text-xs min-h-[95px] resize-none focus:border-teal-400"
                />
                </div>
              </div>
              )}
              </div>
            </div>

            {!isDryDay && (
              <>
                {/* ── ROW 2: STANDALONE ETIOLOGY CORRELATION HEADER CARD ───────── */}
                <div className="order-7 lg:order-none w-full relative rounded-3xl px-5 pt-9 pb-5 lg:px-6 lg:pt-4 lg:pb-5 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100/80 border border-violet-300/80 shadow-xs">
                  {/* Centered upper-middle eyebrow badge pushed to top edge */}
                  <span className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-violet-800 bg-violet-200/70 px-3 py-0.5 rounded-full border border-violet-300/80">
                    ✦ Etiology Correlation
                  </span>

                  <div className="flex flex-col lg:flex-row lg:items-start gap-2.5">
                    {/* Upper-left title & subtitle */}
                    <div className="text-left lg:max-w-[300px] xl:max-w-[340px]">
                      <h2 className="text-lg font-extrabold text-violet-950 tracking-tight leading-tight">Suspected Triggers</h2>
                      <p className="text-xs text-violet-900/75 mt-1 leading-relaxed">
                        Select all autonomic, thermal, and locomotive contributors across the four clinical phases.
                      </p>
                    </div>
                  </div>

                  {/* Unassigned custom triggers (e.g. from voice logging) */}
                  {triggers.filter(t => !TRIGGER_GROUPS.some(g => g.items.some(i => i.id === t.value)) && !customTriggerPhaseMap[t.value]).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-violet-200/80">
                      {triggers
                        .filter(t => !TRIGGER_GROUPS.some(g => g.items.some(i => i.id === t.value)) && !customTriggerPhaseMap[t.value])
                        .map(customTrig => (
                          <span
                            key={customTrig.value}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/80 text-violet-900 border border-violet-300"
                          >
                            ⚡ {customTrig.label}
                            <button
                              type="button"
                              onClick={() => toggleTrigger({ id: customTrig.value, label: customTrig.label, type: "custom" })}
                              className="hover:text-violet-950"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                {/* ── ROW 3 & 4: INDEPENDENT 2×2 TRIGGER PHASE CARDS ──────────── */}
                <div className="contents lg:grid lg:grid-cols-2 lg:gap-5 lg:items-stretch">
                  {TRIGGER_GROUPS.map((group) => {
                    const theme = FLO_THEMES[group.colorKey];
                    const phaseCustomTriggers = triggers.filter(
                      t => !group.items.some(i => i.id === t.value) && customTriggerPhaseMap[t.value] === group.phase
                    );
                    const isAddingHere = activeCustomTriggerPhase === group.phase;
                    const inputVal = customTriggerInputs[group.phase] || "";

                    return (
                      <div
                        key={group.phase}
                        className={cn(
                          "order-8 lg:order-none w-full rounded-3xl p-5 border shadow-xs flex flex-col",
                          theme.surface
                        )}
                      >
                        <div className="mb-3">
                          <h4 className="text-sm font-bold text-slate-900">{group.phase}</h4>
                          <p className="text-[11px] text-slate-700/80 mt-0.5">{group.desc}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {group.items.map((item, idx) => {
                            const isSelected = triggers.some(t => t.value === item.id);
                            const isLeftCol = idx % 2 === 0;
                            const align = isLeftCol ? "left" : "right";
                            const info = CLINICAL_KNOWLEDGE[item.id];

                            return (
                              <div key={item.id} className="relative">
                                {activeTooltipId === item.id && info && (
                                  <MicroTooltip
                                    icon={info.icon}
                                    title={info.title}
                                    mechanism={info.mechanism}
                                    align={align}
                                    onDismiss={() => setActiveTooltipId(null)}
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleTrigger(item);
                                    triggerTooltip(item.id);
                                  }}
                                  className={cn(
                                    "w-full min-h-[48px] py-2.5 px-3 rounded-2xl flex items-center justify-between gap-2 transition-all active:scale-95 text-left",
                                    isSelected ? theme.selected : theme.unselected
                                  )}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-base shrink-0">{item.icon}</span>
                                    <span className="text-[11px] font-semibold leading-tight truncate">{item.label}</span>
                                  </div>
                                  {isSelected && (
                                    <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${theme.badge}`}>
                                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                                    </span>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Custom triggers added inside this phase */}
                        {phaseCustomTriggers.length > 0 && (
                          <div className={cn("mt-3 flex flex-wrap gap-2 pt-3 border-t", theme.chipDivider)}>
                            {phaseCustomTriggers.map(customTrig => (
                              <span
                                key={customTrig.value}
                                className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border", theme.chip)}
                              >
                                ⚡ {customTrig.label}
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleTrigger({ id: customTrig.value, label: customTrig.label, type: group.customType });
                                    setCustomTriggerPhaseMap(prev => {
                                      const next = { ...prev };
                                      delete next[customTrig.value];
                                      return next;
                                    });
                                  }}
                                  className="opacity-70 hover:opacity-100"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Per-card Add custom trigger control directly below the triggers */}
                        <div className="mt-3 pt-1">
                          {!isAddingHere ? (
                            <button
                              type="button"
                              onClick={() => setActiveCustomTriggerPhase(group.phase)}
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-colors border",
                                theme.addBtn
                              )}
                            >
                              <Plus className="h-3.5 w-3.5" /> Add custom trigger
                            </button>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <Input
                                value={inputVal}
                                onChange={(e) => setCustomTriggerInputs(prev => ({ ...prev, [group.phase]: e.target.value }))}
                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomTriggerForPhase(group.phase, group.customType))}
                                placeholder={group.placeholder}
                                className={cn("h-9 text-xs rounded-xl w-48", theme.input)}
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleAddCustomTriggerForPhase(group.phase, group.customType)}
                                className={cn("h-9 px-3 rounded-xl text-xs font-semibold", theme.addSolid)}
                              >
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveCustomTriggerPhase(null);
                                  setCustomTriggerInputs(prev => ({ ...prev, [group.phase]: "" }));
                                }}
                                className="text-xs text-slate-500 hover:text-slate-700"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ── ROW 5: QUALITATIVE NOTES & RECORD EPISODE BAR ────────────── */}
                <div className="contents lg:grid lg:grid-cols-12 lg:gap-6 lg:items-stretch">
                  <div className="order-9 lg:order-none lg:col-span-7 w-full flex flex-col">
                    {!isNotebookOpen ? (
                      /* ── CLOSED NOTEBOOK COVER ── */
                      <button
                        type="button"
                        onClick={() => setIsNotebookOpen(true)}
                        className="group relative w-full min-h-[210px] lg:flex-1 text-left rounded-l-xl rounded-r-3xl overflow-hidden bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.45)] border-y border-l border-indigo-400/20 border-r-[8px] border-r-amber-50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-10px_rgba(15,23,42,0.55)] active:translate-y-0"
                      >
                        {/* Stitched spine on left edge */}
                        <div className="absolute inset-y-0 left-0 w-8 sm:w-9 bg-gradient-to-r from-slate-950/90 via-indigo-950/80 to-indigo-900/40 border-r border-dashed border-amber-200/30 flex flex-col items-center justify-evenly py-4 pointer-events-none">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-100/25" />
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-100/25" />
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-100/25" />
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-100/25" />
                        </div>

                        {/* Stacked paper edge strip on right */}
                        <div className="absolute inset-y-2 right-0 w-1.5 bg-[repeating-linear-gradient(to_bottom,#fef3c7_0px,#fef3c7_2px,#e2e8f0_2px,#e2e8f0_4px)] opacity-80 pointer-events-none" />

                        {/* Bookmark ribbon at top right */}
                        <div className="absolute top-0 right-10 w-5 h-10 bg-gradient-to-b from-teal-400 to-teal-600 shadow-md [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)] pointer-events-none" />

                        {/* Elastic band near right */}
                        <div className="absolute inset-y-0 right-4 w-2 bg-amber-300/80 shadow-inner pointer-events-none" />

                        {/* Cover label plate */}
                        <div className="relative pl-12 pr-12 py-6 sm:py-7 flex flex-col justify-center h-full">
                          <div className="max-w-md rounded-2xl bg-[#fdfbf4]/95 border border-amber-200/80 px-5 py-4 shadow-md transition-transform duration-200 group-hover:scale-[1.01]">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-800">
                                <BookOpen className="h-3 w-3 text-teal-600" /> Personal Notebook
                              </span>
                              {notes.trim().length > 0 && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                                  Has notes
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                              Record Optional Notes
                            </h3>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {notes.trim().length > 0
                                ? `"${notes.trim().slice(0, 88)}${notes.trim().length > 88 ? "..." : ""}"`
                                : "Tap to open this notebook and type whatever you want about your episode."}
                            </p>
                            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 group-hover:text-teal-700 transition-colors">
                              <PenLine className="h-3.5 w-3.5" />
                              {notes.trim().length > 0 ? "Open notebook to edit" : "Open notebook"}
                            </div>
                          </div>
                        </div>
                      </button>
                    ) : (
                      /* ── OPEN LINED NOTEBOOK PAGE ── */
                      <div className="relative w-full min-h-[210px] lg:flex-1 rounded-l-xl rounded-r-3xl overflow-hidden bg-[#fffdf6] border border-amber-200/90 border-r-[6px] border-r-amber-100 shadow-[0_12px_28px_-10px_rgba(30,41,59,0.2)] flex flex-col animate-in fade-in zoom-in-[0.99] duration-150">
                        {/* Spiral binding edge */}
                        <div className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-slate-200/90 via-slate-100 to-transparent border-r border-rose-300/70 flex flex-col items-center justify-evenly py-3 pointer-events-none z-10">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <span
                              key={i}
                              className="w-3 h-3 rounded-full bg-slate-700/80 border-2 border-slate-300 shadow-inner"
                            />
                          ))}
                        </div>

                        {/* Notebook page header */}
                        <div className="pl-11 pr-4 pt-3.5 pb-2 border-b border-rose-200/70 flex items-center justify-between gap-2 bg-[#fffaf0]">
                          <div className="flex items-center gap-2 min-w-0">
                            <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
                            <h3 className="text-sm font-bold text-slate-800 truncate">Record Optional Notes</h3>
                            <span className="hidden sm:inline text-[10px] font-mono text-slate-400">
                              • {format(selectedTimestampDate, "MMM d")}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsNotebookOpen(false)}
                            className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-950 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-full transition-colors shrink-0"
                          >
                            Close Cover
                          </button>
                        </div>

                        {/* Lined paper writing area */}
                        <div className="relative flex-1 flex flex-col pl-11 pr-4 py-1 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_27px,rgba(148,163,184,0.28)_27px,rgba(148,163,184,0.28)_28px)]">
                          <Textarea
                            autoFocus
                            placeholder="Type whatever you want here — how it felt, where you were, what helped, or anything else on your mind..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full flex-1 min-h-[140px] border-0 bg-transparent p-0 pt-1 text-sm text-slate-800 placeholder:text-slate-400 leading-[28px] resize-none focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
                          />
                        </div>

                        {/* Bottom note line */}
                        <div className="pl-11 pr-4 py-1.5 bg-[#fffaf0]/90 border-t border-amber-100 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Saved privately with this episode</span>
                          {notes.length > 0 && (
                            <span className="font-mono text-slate-600">{notes.length} chars</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="order-10 lg:order-none lg:col-span-5 w-full relative overflow-hidden p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-teal-950 text-white border border-teal-400/25 shadow-[0_18px_38px_-14px_rgba(15,23,42,0.5)] flex flex-col justify-center gap-3.5">
                    <div aria-hidden="true" className="pointer-events-none absolute -top-14 -right-14 w-40 h-40 rounded-full bg-teal-400/20 blur-2xl" />
                    <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-12 w-36 h-36 rounded-full bg-indigo-500/20 blur-2xl" />

                    <div className="relative text-center space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-teal-300 bg-teal-500/15 border border-teal-400/30 px-2.5 py-0.5 rounded-full">
                        ✦ Ready to Save
                      </span>
                      <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                        Save This Episode
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">
                        Your entry updates your HDSS trend and trigger insights right away.
                      </p>
                    </div>

                    <div className="relative flex items-center justify-center gap-1.5 text-[11px] font-medium text-teal-200/95 bg-white/[0.06] border border-white/10 rounded-full px-3 py-1.5 mx-auto">
                      <Mic className="h-3.5 w-3.5 text-teal-300 shrink-0" />
                      <span>Or tap the bubble button below for voice logging</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      disabled={isSubmitting}
                      className={cn(
                        "relative overflow-hidden w-full py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-teal-400 via-cyan-400 to-indigo-400 hover:from-teal-300 hover:to-indigo-300 text-white font-extrabold transition-all shadow-lg shadow-teal-500/25 text-sm flex items-center justify-center gap-2 active:scale-[0.99]",
                        isSubmitting && "cursor-wait animate-beam-glow"
                      )}
                    >
                      {isSubmitting ? (
                        <>
                          <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-beam-sweep" />
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                          <span className="relative">Storing Clinical Metrics...</span>
                        </>
                      ) : (
                        <>
                          <BookmarkCheck className="h-4 w-4 stroke-[2.5] text-white" />
                          Record Episode
                        </>
                      )}
                    </button>

                    <p className="relative text-center text-[11px] font-medium text-teal-200/85">
                      {episodesThisWeek} total episode{episodesThisWeek !== 1 ? "s" : ""} recorded in the past 7 days
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── VOICE LOGGING FLOATING ASSISTANT (LOWEST RIGHT CORNER) ───────────── */}
        <div
          className={cn(
            "fixed right-3 z-50 flex flex-col items-end gap-3",
            user ? "bottom-20 lg:bottom-3" : "bottom-3"
          )}
        >
          {isListening && (
            <div className="bg-slate-900/90 backdrop-blur-md border border-teal-500/40 rounded-2xl p-4 shadow-2xl mb-1 max-w-[220px] text-white">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-300">
                  {voiceUIStatus.label}
                </span>
              </div>
              <p className="text-xs text-slate-300 italic">{voiceUIStatus.hint}</p>
              <VoiceVisualizer volume={volume} isListening={voiceStatus === "LISTENING"} />
              {transcript && (
                <p className="text-[10px] text-teal-200 mt-2 line-clamp-2 border-t border-slate-700 pt-1">
                  "{transcript}"
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            aria-label={isListening ? "Stop voice logging" : "Start voice logging"}
            className={cn(
              "w-14 h-14 lg:w-14 lg:h-14 rounded-full flex items-center justify-center shadow-2xl transition-all active:scale-95 border-2 border-white/25",
              isListening
                ? "bg-red-500 text-white animate-pulse"
                : "bg-gradient-to-tr from-indigo-600 to-teal-500 text-white shadow-indigo-500/30 hover:scale-105"
            )}
          >
            {isListening ? <Square className="h-5 w-5 fill-current" /> : <Droplets className="h-6 w-6" />}
          </button>
        </div>

      </div>
    </AppLayout>
  );
};

export default LogEpisode;
