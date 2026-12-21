import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Lightbulb,
  Bug,
  Palette,
  CloudSun,
  Heart,
  Mail,
  ExternalLink,
  Copy,
  Check,
  Send,
  RotateCcw,
  CheckCircle2,
  Smile,
  Meh,
  Frown,
  Laugh,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";

const SUPPORT_EMAIL = "support@hidroally.com";
const GOOGLE_SURVEY_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSfHBkUOMxFhB03UyfpnrEQk5VlszVUFN2n-TqjRwJ1ehqSeTw/viewform?fbzx=7815900527824722421";

type FeedbackTopicId = "idea" | "bug" | "design" | "alerts" | "love";

const TOPICS: {
  id: FeedbackTopicId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  iconClass: string;
}[] = [
  {
    id: "idea",
    label: "Feature Idea",
    desc: "Something new to build",
    icon: Lightbulb,
    activeClass: "bg-amber-50 border-amber-400 text-amber-950 ring-1 ring-amber-300",
    iconClass: "bg-amber-100 text-amber-700",
  },
  {
    id: "bug",
    label: "Bug or Issue",
    desc: "Something isn't working",
    icon: Bug,
    activeClass: "bg-rose-50 border-rose-400 text-rose-950 ring-1 ring-rose-300",
    iconClass: "bg-rose-100 text-rose-700",
  },
  {
    id: "design",
    label: "Design & Flow",
    desc: "Layout, colors, or text",
    icon: Palette,
    activeClass: "bg-violet-50 border-violet-400 text-violet-950 ring-1 ring-violet-300",
    iconClass: "bg-violet-100 text-violet-700",
  },
  {
    id: "alerts",
    label: "Alerts & Weather",
    desc: "Climate or notifications",
    icon: CloudSun,
    activeClass: "bg-sky-50 border-sky-400 text-sky-950 ring-1 ring-sky-300",
    iconClass: "bg-sky-100 text-sky-700",
  },
  {
    id: "love",
    label: "Share a Win",
    desc: "Tell us what helped",
    icon: Heart,
    activeClass: "bg-pink-50 border-pink-400 text-pink-950 ring-1 ring-pink-300",
    iconClass: "bg-pink-100 text-pink-700",
  },
];

const RATINGS = [
  { value: 1, label: "Needs work", icon: Frown, color: "text-rose-600 bg-rose-50 border-rose-300" },
  { value: 2, label: "Okay", icon: Meh, color: "text-amber-600 bg-amber-50 border-amber-300" },
  { value: 3, label: "Good", icon: Smile, color: "text-sky-600 bg-sky-50 border-sky-300" },
  { value: 4, label: "Great", icon: Laugh, color: "text-teal-600 bg-teal-50 border-teal-300" },
  { value: 5, label: "Love it", icon: Sparkles, color: "text-pink-600 bg-pink-50 border-pink-300" },
];

const Feedback = () => {
  const [topic, setTopic] = useState<FeedbackTopicId>("idea");
  const [rating, setRating] = useState<number>(4);
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [includeDeviceInfo, setIncludeDeviceInfo] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectedTopic = useMemo(
    () => TOPICS.find((t) => t.id === topic) ?? TOPICS[0],
    [topic]
  );
  const selectedRating = useMemo(
    () => RATINGS.find((r) => r.value === rating) ?? RATINGS[3],
    [rating]
  );

  const composedBody = useMemo(() => {
    const lines = [
      `Topic: ${selectedTopic.label}`,
      `Experience Rating: ${rating}/5 (${selectedRating.label})`,
      headline.trim() ? `Summary: ${headline.trim()}` : "",
      "",
      message.trim(),
      "",
      replyEmail.trim() ? `Reply email: ${replyEmail.trim()}` : "",
      includeDeviceInfo && typeof navigator !== "undefined"
        ? `Device context: ${navigator.platform || "Web"} · Viewport ${window.innerWidth}x${window.innerHeight}`
        : "",
    ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""));
    return lines.join("\n").trim();
  }, [selectedTopic.label, rating, selectedRating.label, headline, message, replyEmail, includeDeviceInfo]);

  const mailtoHref = useMemo(() => {
    const subject = `[HidroAlly Feedback · ${selectedTopic.label}] ${
      headline.trim() || `${rating}/5 ${selectedRating.label}`
    }`;
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      composedBody
    )}`;
  }, [selectedTopic.label, headline, rating, selectedRating.label, composedBody]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) {
      setError("Please share at least a short sentence (10+ characters) so we can act on your feedback.");
      return;
    }
    setError("");
    setSubmitted(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(composedBody);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setHeadline("");
    setMessage("");
    setError("");
    setCopied(false);
  };

  return (
    <AppLayout>
      <div className="min-h-[100dvh] w-full bg-[#FDF7F9] lg:bg-transparent text-slate-900">
        {/* Vibrant Rose → Berry → Violet Hero (no black) */}
        <section
          className="w-full relative overflow-hidden text-white lg:rounded-3xl"
          style={{
            background:
              "radial-gradient(60% 95% at 88% 12%, rgba(253, 224, 71, 0.28) 0%, transparent 58%), radial-gradient(50% 90% at 10% 95%, rgba(244, 114, 182, 0.36) 0%, transparent 60%), linear-gradient(128deg, #E11D48 0%, #DB2777 48%, #7C3AED 100%)",
          }}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-end">
              <div className="lg:col-span-8 space-y-3.5">
                <p className="text-xs font-semibold tracking-wide text-rose-100">
                  Shape HidroAlly Together
                  <span className="mx-2 opacity-60">·</span>
                  Community Voices
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  Share Your Feedback
                </h1>
                <p className="text-sm sm:text-base text-rose-50/95 leading-relaxed max-w-2xl">
                  Every improvement inside HidroAlly — from clearer weather alerts to dermatologist
                  reports — starts with honest feedback from people living with hyperhidrosis.
                </p>
              </div>

              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <a
                  href={GOOGLE_SURVEY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-2xl bg-white text-rose-700 hover:bg-rose-50 text-xs sm:text-sm font-semibold shadow-lg shadow-rose-900/15 transition-colors whitespace-nowrap"
                >
                  Open Full Survey Form
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-2 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left: Creative Interactive Form OR Ready-to-Send Confirmation */}
            <div className="lg:col-span-8">
              {submitted ? (
                <div className="rounded-3xl bg-white border border-rose-200/80 p-6 sm:p-9 shadow-sm space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Thank you for speaking up!
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Your feedback is formatted and ready. Tap below to send it straight to our
                        team at{" "}
                        <span className="font-semibold text-slate-800">{SUPPORT_EMAIL}</span> or
                        copy it to share in our survey.
                      </p>
                    </div>
                  </div>

                  {/* Preview box */}
                  <div className="rounded-2xl bg-rose-50/60 border border-rose-100 p-5 space-y-2">
                    <p className="text-xs font-semibold text-rose-700">
                      {selectedTopic.label}
                      <span className="mx-1.5 text-rose-300">·</span>
                      <span className="tabular-nums">{rating}/5</span> {selectedRating.label}
                    </p>
                    {headline.trim() && (
                      <p className="text-sm font-bold text-slate-900">{headline.trim()}</p>
                    )}
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {message.trim()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={mailtoHref}
                      className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white text-sm font-semibold shadow-sm transition-all whitespace-nowrap"
                    >
                      <Mail className="w-4 h-4" />
                      Send to {SUPPORT_EMAIL}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy text
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-rose-50 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Write another
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-3xl bg-white border border-rose-100/90 p-5 sm:p-8 shadow-sm space-y-7"
                >
                  {/* Step 1: Topic */}
                  <div className="space-y-3">
                    <label className="block text-sm font-bold text-slate-900">
                      1. What is your feedback about?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {TOPICS.map((item) => {
                        const Icon = item.icon;
                        const active = topic === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setTopic(item.id)}
                            className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all min-h-[68px] ${
                              active
                                ? item.activeClass
                                : "bg-slate-50/60 border-slate-200/80 text-slate-700 hover:bg-white hover:border-slate-300"
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconClass}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs sm:text-sm font-bold leading-tight">
                                {item.label}
                              </span>
                              <span className="block text-[11px] opacity-75 mt-0.5 leading-snug">
                                {item.desc}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Experience Rating */}
                  <div className="space-y-3">
                    <label className="block text-sm font-bold text-slate-900">
                      2. How is your experience with HidroAlly so far?
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {RATINGS.map((r) => {
                        const Icon = r.icon;
                        const active = rating === r.value;
                        return (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setRating(r.value)}
                            className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl border transition-all min-h-[72px] ${
                              active
                                ? `${r.color} shadow-sm scale-[1.02]`
                                : "bg-slate-50/70 border-slate-200/80 text-slate-500 hover:bg-white hover:text-slate-700"
                            }`}
                            aria-pressed={active}
                          >
                            <Icon className="w-5 h-5" />
                            <span className="text-[10px] sm:text-xs font-semibold text-center leading-tight">
                              {r.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Details */}
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-slate-900">
                      3. Tell us your thoughts
                    </label>

                    <div className="space-y-1.5">
                      <label htmlFor="fb-headline" className="text-xs font-medium text-slate-600">
                        Short title (optional)
                      </label>
                      <input
                        id="fb-headline"
                        type="text"
                        maxLength={90}
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="e.g., Add weekly dry-day streak summary"
                        className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-200 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="fb-message" className="text-xs font-medium text-slate-600">
                          Details <span className="text-rose-600">*</span>
                        </label>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {message.length}/1200
                        </span>
                      </div>
                      <textarea
                        id="fb-message"
                        rows={5}
                        maxLength={1200}
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="Describe what you loved, what felt confusing, or what would make HidroAlly truly life-changing for you..."
                        className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-200 transition-all resize-y"
                      />
                      {error && (
                        <p className="text-xs font-medium text-rose-600 pt-0.5">{error}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div className="space-y-1.5">
                        <label htmlFor="fb-email" className="text-xs font-medium text-slate-600">
                          Email for follow-up (optional)
                        </label>
                        <input
                          id="fb-email"
                          type="email"
                          value={replyEmail}
                          onChange={(e) => setReplyEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full min-h-[44px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-200 transition-all"
                        />
                      </div>

                      <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer min-h-[44px]">
                        <input
                          type="checkbox"
                          checked={includeDeviceInfo}
                          onChange={(e) => setIncludeDeviceInfo(e.target.checked)}
                          className="w-4 h-4 rounded accent-rose-600 shrink-0"
                        />
                        <span className="text-xs text-slate-600 leading-snug">
                          Include basic screen size for bug reports
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                      Prepares your message for{" "}
                      <span className="font-semibold text-slate-700">{SUPPORT_EMAIL}</span>
                    </p>
                    <button
                      type="submit"
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-violet-600 hover:from-rose-700 hover:via-pink-700 hover:to-violet-700 text-white text-sm font-semibold shadow-md shadow-rose-500/20 transition-all whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" />
                      Prepare Feedback
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right Column: Community Impact + Survey + Support */}
            <aside className="lg:col-span-4 space-y-4">
              <div
                className="rounded-3xl p-6 text-white space-y-3"
                style={{
                  background:
                    "linear-gradient(150deg, #7C3AED 0%, #9333EA 52%, #DB2777 100%)",
                }}
              >
                <h2 className="text-lg font-bold tracking-tight">Built with warriors, for warriors</h2>
                <p className="text-xs sm:text-sm text-purple-50/95 leading-relaxed">
                  Real suggestions from our community directly led to Climate History, smarter
                  check-in alerts, cleaner dermatologist PDF reports, and clearer HDSS severity
                  tracking.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-rose-100 p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Prefer our quick survey?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  You can also submit structured feedback anytime through the official HidroAlly
                  community Google Form.
                </p>
                <a
                  href={GOOGLE_SURVEY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Open Google Form
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500">Need a direct reply?</p>
                <Link
                  to="/contact"
                  className="py-2 flex items-center justify-between text-sm font-semibold text-slate-800 hover:text-rose-700 transition-colors"
                >
                  <span>Contact Us ({SUPPORT_EMAIL})</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
                <Link
                  to="/faqs"
                  className="py-2 flex items-center justify-between text-sm font-semibold text-slate-800 hover:text-rose-700 transition-colors border-t border-slate-100"
                >
                  <span>Check the FAQ</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Feedback;
