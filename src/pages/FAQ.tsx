import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ChevronDown,
  BookOpen,
  CloudSun,
  FileText,
  ShieldCheck,
  HeartPulse,
  Compass,
  Mail,
  MessageSquareHeart,
  X,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";

type FaqCategory =
  | "all"
  | "getting-started"
  | "climate"
  | "reports"
  | "privacy"
  | "medical";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "all">;
  question: string;
  answer: string;
  highlights?: string[];
  link?: { label: string; to: string };
}

const CATEGORIES: {
  id: FaqCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "All Topics", icon: Compass },
  { id: "getting-started", label: "Getting Started", icon: BookOpen },
  { id: "climate", label: "Climate & Alerts", icon: CloudSun },
  { id: "reports", label: "Reports & AI", icon: FileText },
  { id: "privacy", label: "Privacy & Account", icon: ShieldCheck },
  { id: "medical", label: "Medical & Safety", icon: HeartPulse },
];

const CATEGORY_LABEL: Record<Exclude<FaqCategory, "all">, string> = {
  "getting-started": "Getting Started",
  climate: "Climate & Alerts",
  reports: "Reports & AI",
  privacy: "Privacy & Account",
  medical: "Medical & Safety",
};

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-hidroally",
    category: "getting-started",
    question: "What is HidroAlly and who is it built for?",
    answer:
      "HidroAlly is a digital health companion created by Giftovate Therapeutics Ltd. (in partnership with the Beyond Sweat Foundation) for people living with hyperhidrosis — excessive sweating that affects palms, underarms, feet, face, or the whole body. It helps you log episodes and dry days, spot real triggers, follow local weather risks, and walk into dermatologist visits with a clear, structured clinical report.",
  },
  {
    id: "how-to-log",
    category: "getting-started",
    question: "How do I log a flare-up or a dry day?",
    answer:
      "Tap Log in the bottom navigation (or sidebar on desktop) to record a flare-up in under 20 seconds. Select the affected body areas, rate severity using the clinical HDSS 1–4 scale, pick likely triggers (such as heat, humidity, stress, exercise, caffeine, or spicy food), and add any optional notes. On calm days, log a Dry Day — tracking good days helps reveal what actually works for you.",
    link: { label: "Go to Episode History", to: "/history" },
  },
  {
    id: "what-is-hdss",
    category: "getting-started",
    question: "What does the HDSS 1–4 severity scale mean?",
    answer:
      "HidroAlly uses the Hyperhidrosis Disease Severity Scale (HDSS), the standard 4-point scale dermatologists use worldwide to measure how sweating affects daily life:",
    highlights: [
      "HDSS 1 (Mild): Never noticeable and never interferes with daily activities.",
      "HDSS 2 (Moderate): Tolerable, though sometimes interferes with daily activities.",
      "HDSS 3 (Barely Tolerable): Barely tolerable and frequently interferes with daily activities.",
      "HDSS 4 (Intolerable): Intolerable and always interferes with daily activities.",
    ],
  },
  {
    id: "why-dry-days",
    category: "getting-started",
    question: "Why should I log dry days alongside flare-ups?",
    answer:
      "Dry days give you and your dermatologist a balanced picture of your month. Seeing which temperatures, routines, fabrics, or treatments line up with calm days makes it much easier to track real progress instead of remembering only the hardest flares.",
  },
  {
    id: "is-it-free",
    category: "getting-started",
    question: "Is HidroAlly free to use?",
    answer:
      "Yes. Core episode and dry-day logging, Climate Alerts, Climate History, analytics, educational chat support, and downloadable Clinical PDF Reports are available to support hyperhidrosis warriors worldwide at no cost.",
  },
  {
    id: "how-climate-alerts-work",
    category: "climate",
    question: "How do Climate Alerts calculate my sweat risk?",
    answer:
      "When location permission is enabled, HidroAlly pulls live local weather data — temperature, relative humidity, dew point, and UV index — and combines those readings into a plain-language sweat-risk summary with practical cooling precautions. Because weather is dynamic, always pair alerts with how your body feels in the moment.",
    link: { label: "Open Climate Alerts", to: "/climate" },
  },
  {
    id: "humidity-vs-temp",
    category: "climate",
    question: "Why do some alerts focus on heat instead of humidity?",
    answer:
      "Not every high-risk day is driven by humidity. On hot, dry afternoons, air temperature and sun exposure can trigger sweating even when humidity is low. On cooler, damp days, higher humidity and dew point make sweat evaporate more slowly. HidroAlly reads the actual dominant driver so the message matches what is really outside.",
  },
  {
    id: "climate-history",
    category: "climate",
    question: "What is Climate History and how is it different from Episode History?",
    answer:
      "Episode History records your personal logged flare-ups and dry days. Climate History automatically saves a daily snapshot of your real local weather and sweat-risk level (up to 30 recent days on your device) so you can compare how the weather felt on specific days against your own symptoms.",
    link: { label: "View Climate History", to: "/climate/history" },
  },
  {
    id: "predictive-notifications",
    category: "climate",
    question: "How do smart check-in and weather notifications work?",
    answer:
      "Instead of nagging you with generic missed check-in reminders, HidroAlly sends timely, supportive alerts based on upcoming weather shifts and your own logging patterns — helping you stay ahead of humid or hot spells and quickly record how your day went.",
  },
  {
    id: "closed-app-alerts",
    category: "climate",
    question: "Can I receive climate alerts when HidroAlly is closed?",
    answer:
      "Yes. On supported mobile devices and browsers, enabling notifications lets HidroAlly deliver background climate alerts even when the app is closed. You can pause or change alert preferences anytime in Settings or your phone's notification settings.",
  },
  {
    id: "clinical-pdf",
    category: "reports",
    question: "How do I export a Clinical PDF Report for my dermatologist?",
    answer:
      "Open the Insights page and select Export Clinical PDF Report. HidroAlly compiles your timeline, HDSS 1–4 breakdown, most affected areas, top triggers, dry days, and tailored discussion checklists into a crisp, print-ready 4-page A4 report you can bring to an appointment or email directly to your doctor.",
  },
  {
    id: "hidroally-chat",
    category: "reports",
    question: "What can I ask the HidroAlly assistant?",
    answer:
      "You can ask questions about daily hyperhidrosis management, clothing and cooling habits, preparing questions for a dermatologist, understanding treatment categories (like antiperspirants, iontophoresis, or prescription options), and reflecting on your logged patterns. Always confirm treatment choices with a qualified clinician.",
  },
  {
    id: "specialist-radar",
    category: "reports",
    question: "What is Specialist Radar?",
    answer:
      "Specialist Radar helps you locate dermatologists and clinics near your area so you can take the next step toward professional care with your Clinical PDF Report in hand. Clinic listings are provided for convenience; always verify credentials, availability, and fees directly with the clinic.",
  },
  {
    id: "wearable-eda",
    category: "reports",
    question: "Are wearable EDA and heart-rate readings live medical sensors?",
    answer:
      "No. Readings shown in the wearable hub preview are clearly labelled as simulated data for education and demonstration. Simulated readings are never mixed into your real Climate Alert severity scores or clinical flare history.",
  },
  {
    id: "data-privacy",
    category: "privacy",
    question: "Is my health data private and secure?",
    answer:
      "Yes. Your health logs are encrypted in transit (HTTPS/TLS) and isolated per account using database row-level security so only you can view your private timeline. We never sell, rent, or trade your personal or health data to advertisers or data brokers.",
    link: { label: "Read Privacy Policy", to: "/privacy" },
  },
  {
    id: "units-and-mfa",
    category: "privacy",
    question: "How do I switch between °C / °F or add extra account security?",
    answer:
      "You can toggle Celsius (°C) and Fahrenheit (°F) directly on Climate Alerts or inside Settings. For stronger sign-in security, HidroAlly supports Google Sign-In and optional multi-factor authentication (MFA) from your account profile settings.",
  },
  {
    id: "export-delete-account",
    category: "privacy",
    question: "Can I delete my account and health data permanently?",
    answer:
      "Yes — you stay in full control of your data. Download your Clinical PDF Report anytime for your personal records, and email support@hidroally.com whenever you would like us to permanently erase your account and associated health logs. We respond within 30 days.",
  },
  {
    id: "medical-disclaimer",
    category: "medical",
    question: "Does HidroAlly replace a doctor or diagnose hyperhidrosis?",
    answer:
      "No. HidroAlly is an educational and symptom-tracking companion, not a medical device. It does not diagnose, prescribe, treat, or cure any condition. Use your logs and reports to have more productive conversations with a licensed dermatologist or physician.",
  },
  {
    id: "urgent-care",
    category: "medical",
    question: "When should I seek urgent medical care instead of tracking?",
    answer:
      "Seek prompt medical evaluation if you experience sudden, unexplained night sweats, heavy sweating with fever, unexplained weight loss, chest pain, shortness of breath, dizziness, fainting, or signs of severe heat exhaustion or heatstroke. Contact emergency services right away for urgent symptoms.",
  },
];

const FAQ = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<FaqCategory>("all");
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchCat = activeCategory === "all" || item.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        (item.highlights?.some((h) => h.toLowerCase().includes(q)) ?? false) ||
        CATEGORY_LABEL[item.category].toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory]);

  const countsByCategory = useMemo(() => {
    const map: Record<FaqCategory, number> = {
      all: FAQ_ITEMS.length,
      "getting-started": 0,
      climate: 0,
      reports: 0,
      privacy: 0,
      medical: 0,
    };
    for (const item of FAQ_ITEMS) {
      map[item.category] += 1;
    }
    return map;
  }, []);

  return (
    <AppLayout>
      <div className="min-h-[100dvh] w-full bg-[#F5F7FD] lg:bg-transparent text-slate-900">
        {/* Bright Blended Indigo-Cerulean Hero (no black) */}
        <section
          className="w-full relative overflow-hidden text-white lg:rounded-3xl"
          style={{
            background:
              "radial-gradient(60% 95% at 88% 12%, rgba(165, 243, 252, 0.34) 0%, transparent 60%), radial-gradient(50% 90% at 10% 95%, rgba(244, 114, 182, 0.25) 0%, transparent 60%), linear-gradient(128deg, #2563EB 0%, #4F46E5 50%, #7C3AED 100%)",
          }}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-end">
              <div className="lg:col-span-7 space-y-3.5">
                <p className="text-xs font-semibold tracking-wide text-sky-100">
                  HidroAlly Help Center
                  <span className="mx-2 opacity-60">·</span>
                  <span className="tabular-nums">{FAQ_ITEMS.length} Answers</span>
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  Frequently Asked Questions
                </h1>
                <p className="text-sm sm:text-base text-indigo-50/95 leading-relaxed max-w-xl">
                  Straightforward answers on episode tracking, HDSS severity, Climate Alerts,
                  clinical reports, privacy, and everyday hyperhidrosis support.
                </p>
              </div>

              {/* Search Bar */}
              <div className="lg:col-span-5">
                <label htmlFor="faq-search" className="sr-only">
                  Search frequently asked questions
                </label>
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-indigo-500 absolute left-4 pointer-events-none" />
                  <input
                    id="faq-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search HDSS, climate, PDF, privacy..."
                    className="w-full min-h-[48px] pl-11 pr-11 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 text-sm shadow-lg shadow-indigo-900/15 focus:outline-none focus:ring-2 focus:ring-white/80"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-2 py-8 lg:py-10 space-y-8">
          {/* Interactive Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="FAQ categories">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                      : "bg-white text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200/80"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{cat.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? "text-indigo-100" : "text-slate-400"
                    }`}
                  >
                    {countsByCategory[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2-column Desktop Split: FAQ Accordion + Helpful Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Accordion List */}
            <div className="lg:col-span-8 space-y-3">
              {filteredItems.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200/80 p-8 sm:p-10 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900">
                    No matching questions found
                  </p>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Try searching a shorter word like <span className="font-medium text-slate-800">climate</span>,{" "}
                    <span className="font-medium text-slate-800">HDSS</span>, or{" "}
                    <span className="font-medium text-slate-800">delete</span>, or message our team directly.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveCategory("all");
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Reset filters
                    </button>
                    <Link
                      to="/contact"
                      className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Ask support
                    </Link>
                  </div>
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const isOpen = openId === item.id;
                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl bg-white transition-all border ${
                        isOpen
                          ? "border-indigo-200 shadow-sm shadow-indigo-900/5"
                          : "border-slate-200/80 hover:border-indigo-200/70"
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenId(isOpen ? "" : item.id)}
                        className="w-full flex items-start justify-between gap-4 p-5 sm:p-6 text-left min-h-[56px]"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <p className="text-xs font-medium text-indigo-600/90">
                            <span className="tabular-nums text-slate-400">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{CATEGORY_LABEL[item.category]}</span>
                          </p>
                          <h2 className="text-[15px] sm:text-base font-semibold text-slate-900 leading-snug">
                            {item.question}
                          </h2>
                        </div>
                        <span
                          className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                            isOpen
                              ? "rotate-180 bg-indigo-100 text-indigo-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-5 sm:px-6 pb-6 pt-0 space-y-3.5 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                          <p className="pt-4">{item.answer}</p>
                          {item.highlights && (
                            <ul className="space-y-2 rounded-xl bg-indigo-50/60 border border-indigo-100 p-4 text-[13px] text-slate-700">
                              {item.highlights.map((line) => (
                                <li key={line} className="leading-relaxed">
                                  {line}
                                </li>
                              ))}
                            </ul>
                          )}
                          {item.link && (
                            <Link
                              to={item.link.to}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-800 hover:underline pt-1 whitespace-nowrap"
                            >
                              {item.link.label}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>

            {/* Right Helpful Support Column */}
            <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
              {/* Still need help */}
              <div
                className="rounded-2xl p-6 text-white space-y-4"
                style={{
                  background:
                    "linear-gradient(145deg, #0D9488 0%, #0284C7 60%, #4F46E5 100%)",
                }}
              >
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold tracking-tight">Still have a question?</h2>
                  <p className="text-xs sm:text-sm text-cyan-50/95 leading-relaxed">
                    Our support team reads every message and typically replies within 24–48
                    business hours.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <Link
                    to="/contact"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sky-800 hover:bg-sky-50 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" />
                    Contact Support
                  </Link>
                  <Link
                    to="/feedback"
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageSquareHeart className="w-4 h-4" />
                    Share Feedback
                  </Link>
                </div>

                <p className="text-xs text-cyan-100/90 pt-1">
                  Direct email:{" "}
                  <a
                    href="mailto:support@hidroally.com"
                    className="font-semibold text-white underline underline-offset-2"
                  >
                    support@hidroally.com
                  </a>
                </p>
              </div>

              {/* Medical Safety Callout (soft warm amber, no black, no border-l-4) */}
              <div className="rounded-2xl bg-amber-50/90 border border-amber-200/80 p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <h3 className="text-sm font-bold">Need Immediate Medical Help?</h3>
                </div>
                <p className="text-xs text-amber-900/85 leading-relaxed">
                  For urgent concerns — such as severe heat illness, sudden unexplained night
                  sweats with fever, chest pain, or fainting — please contact a healthcare
                  provider or your local emergency services immediately.
                </p>
                <p className="text-xs text-amber-800/80">
                  HidroAlly supports tracking and education and does not replace professional
                  medical advice.
                </p>
              </div>

              {/* Legal Quick Links */}
              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3">
                <p className="text-xs font-semibold text-slate-500">Policies &amp; Resources</p>
                <div className="flex flex-col divide-y divide-slate-100 text-sm">
                  <Link
                    to="/privacy"
                    className="py-2.5 flex items-center justify-between text-slate-700 hover:text-indigo-700 font-medium transition-colors"
                  >
                    <span>Privacy Policy</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    to="/terms"
                    className="py-2.5 flex items-center justify-between text-slate-700 hover:text-indigo-700 font-medium transition-colors"
                  >
                    <span>Terms of Service</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    to="/legal"
                    className="py-2.5 flex items-center justify-between text-slate-700 hover:text-indigo-700 font-medium transition-colors"
                  >
                    <span>Legal Information</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default FAQ;
