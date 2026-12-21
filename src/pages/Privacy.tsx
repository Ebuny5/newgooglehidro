import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ShieldCheck,
  Lock,
  EyeOff,
  Download,
  Mail,
  Building2,
} from "lucide-react";
import PageTransition from "@/components/layout/PageTransition";

const EFFECTIVE_DATE = "December 20, 2026";

const SECTIONS = [
  { id: "overview", num: "01", title: "Our Privacy Promise" },
  { id: "collect", num: "02", title: "Information We Collect" },
  { id: "use", num: "03", title: "How We Use Your Data" },
  { id: "location", num: "04", title: "Location & Climate Alerts" },
  { id: "sharing", num: "05", title: "How We Share Data" },
  { id: "security", num: "06", title: "Security & Safeguards" },
  { id: "retention", num: "07", title: "Storage & Retention" },
  { id: "rights", num: "08", title: "Your Rights & Choices" },
  { id: "children", num: "09", title: "Children's Privacy" },
  { id: "transfers", num: "10", title: "International Transfers" },
  { id: "contact", num: "11", title: "Contact & Requests" },
];

export default function Privacy() {
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="min-h-[100dvh] w-full bg-[#F8FAFC] text-slate-900">
        {/* Full-Width Ocean Teal → Cyan → Sapphire Hero (no black) */}
        <header
          className="w-full relative overflow-hidden text-white"
          style={{
            background:
              "radial-gradient(55% 95% at 88% 10%, rgba(110, 231, 183, 0.30) 0%, transparent 62%), radial-gradient(50% 90% at 8% 95%, rgba(56, 189, 248, 0.28) 0%, transparent 60%), linear-gradient(128deg, #0F766E 0%, #0891B2 52%, #1D4ED8 100%)",
          }}
        >
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-11 lg:pt-12 lg:pb-14">
            <div className="flex items-center justify-between gap-4 mb-8 lg:mb-10">
              <button
                onClick={() => (window.history.length > 2 ? navigate(-1) : navigate("/"))}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              <nav className="inline-flex items-center p-1 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 shrink-0">
                <Link
                  to="/terms"
                  className="px-3.5 py-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Terms
                </Link>
                <span className="px-3.5 py-1.5 rounded-lg bg-white text-teal-800 text-xs font-semibold shadow-sm whitespace-nowrap shrink-0">
                  Privacy
                </span>
                <Link
                  to="/legal"
                  className="px-3.5 py-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 text-xs font-medium transition-colors hidden sm:inline-block whitespace-nowrap shrink-0"
                >
                  Legal
                </Link>
              </nav>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
              <div className="lg:col-span-8 space-y-4">
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-100">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>HidroAlly Privacy Center</span>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <span>NDPA &amp; GDPR Aligned</span>
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  Privacy Policy
                </h1>
                <p className="text-sm sm:text-base text-cyan-50/95 leading-relaxed max-w-2xl">
                  Health information deserves the highest level of respect. This policy explains, in
                  plain English, what <strong className="text-white font-semibold">Giftovate Therapeutics Ltd.</strong>{" "}
                  collects through HidroAlly, why we collect it, and how you stay in full control.
                </p>
                <p className="text-xs text-cyan-100/85">
                  Effective Date: <span className="text-white font-medium">{EFFECTIVE_DATE}</span>
                  <span className="mx-2 opacity-60">·</span>
                  Aligned with Nigeria NDPA &amp; GDPR privacy principles
                </p>
              </div>

              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 space-y-2 w-full lg:max-w-xs">
                  <p className="text-xs font-semibold text-white">Privacy or data requests?</p>
                  <p className="text-xs text-cyan-50/90 leading-relaxed">
                    Export or delete your account anytime. We respond within 30 days.
                  </p>
                  <a
                    href="mailto:support@hidroally.com"
                    className="inline-flex items-center gap-2 pt-1 text-xs font-semibold text-white hover:underline whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    support@hidroally.com
                  </a>
                </div>
              </div>
            </div>

            {/* At-a-glance trust strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-9">
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <EyeOff className="w-4 h-4 text-emerald-100 mb-2.5" />
                <p className="text-sm font-semibold text-white">We never sell health data</p>
                <p className="text-xs text-cyan-50/90 mt-1.5 leading-relaxed">
                  Your episode logs, triggers, and clinical notes are never sold to advertisers or data brokers.
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <Lock className="w-4 h-4 text-sky-100 mb-2.5" />
                <p className="text-sm font-semibold text-white">Protected in transit &amp; at rest</p>
                <p className="text-xs text-cyan-50/90 mt-1.5 leading-relaxed">
                  Encrypted connections, strict access controls, and optional multi-factor authentication (MFA).
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <Download className="w-4 h-4 text-amber-100 mb-2.5" />
                <p className="text-sm font-semibold text-white">Export or delete anytime</p>
                <p className="text-xs text-cyan-50/90 mt-1.5 leading-relaxed">
                  Download your dermatologist PDF report whenever you wish or request full account erasure.
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Body Layout */}
        <main className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Sticky Desktop TOC */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-8 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-3">
                On this page
              </p>
              <ul className="space-y-1.5">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="flex items-center gap-2 text-[13px] text-slate-600 hover:text-teal-700 py-1 transition-colors"
                    >
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums">{s.num}</span>
                      <span className="truncate">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Privacy Content */}
          <div className="lg:col-span-9 space-y-5">
            <Section id="overview" num="01" title="Our Privacy Promise">
              <p>
                HidroAlly is operated by <strong className="text-slate-900">Giftovate Therapeutics Ltd.</strong>{" "}
                (RC 8721638, Nigeria), in partnership with the Beyond Sweat Foundation. We collect
                only the information genuinely needed to deliver accurate sweat-risk monitoring,
                trigger analytics, dermatologist-ready reports, and supportive guidance.
              </p>
            </Section>

            <Section id="collect" num="02" title="Information We Collect">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Account & Profile
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px]">
                    <li>Name or display name, email address, and sign-in provider (email or Google).</li>
                    <li>Optional age, biological sex (used for sex-aware safety notes on reports), country, and self-reported diagnosis type.</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Health & Episode Logs
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px]">
                    <li>Flare-up entries, dry days, HDSS 1–4 ratings, affected body areas, triggers, timestamps, and optional notes.</li>
                    <li>Conversations with HidroAlly chat and generated insight summaries.</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Location & Climate Data
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px]">
                    <li>Approximate or device GPS coordinates when you enable Climate Alerts or Specialist Radar.</li>
                    <li>Daily weather snapshots stored locally on your device for Climate History.</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Device & Notifications
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px]">
                    <li>Push notification tokens so background weather alerts and smart check-ins can reach your phone.</li>
                    <li>Basic browser/device type, temperature unit preference (°C / °F), and app diagnostics for reliability.</li>
                  </ul>
                </div>
              </div>
            </Section>

            <Section id="use" num="03" title="How We Use Your Data">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Save and display your personal episode timeline, dry days, and analytics.</li>
                <li>Calculate live sweat-risk scores and send relevant weather alerts and predictive check-in nudges.</li>
                <li>Generate structured Clinical PDF Reports and HidroAlly educational responses scoped strictly to your account.</li>
                <li>Deliver transactional emails (such as welcome, verification, and password-reset emails).</li>
                <li>Keep the platform secure, prevent abuse, and fix technical bugs.</li>
                <li>Produce anonymised, aggregated statistics to improve hyperhidrosis education and research — never identifying you individually.</li>
              </ul>
            </Section>

            <Section id="location" num="04" title="Location & Climate Alerts">
              <p>
                Location permission is <strong>optional</strong>. When enabled, coordinates are sent
                securely to retrieve live weather (temperature, humidity, dew point, and UV) and
                power background climate alerts — even when the app is closed — if you opt into
                notifications.
              </p>
              <p>
                You can revoke location or notification access anytime in your browser or phone
                settings. When you sign out, your device notification token is unbound from your
                account so private account data stays protected.
              </p>
            </Section>

            <Section id="sharing" num="05" title="How We Share Data">
              <p>
                <strong>We do not sell, rent, or trade your personal or health data.</strong> We
                share data only with vetted infrastructure providers strictly required to run
                HidroAlly under confidentiality and security obligations:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Cloud database & authentication:</strong> Secure account storage, row-level access isolation, and Google Sign-In.</li>
                <li><strong>Weather & mapping services:</strong> Coordinates only (no name or health logs) to fetch live weather or nearby clinics.</li>
                <li><strong>Email & push delivery:</strong> Transactional account emails and device alert delivery.</li>
                <li><strong>AI insight generation:</strong> De-identified request context sent securely server-side to generate your private reports and chat answers.</li>
                <li><strong>Legal & safety obligations:</strong> Only where required by valid law, court order, or to prevent serious harm.</li>
              </ul>
            </Section>

            <Section id="security" num="06" title="Security & Safeguards">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>All data in transit is encrypted via HTTPS / TLS.</li>
                <li>Database row-level security (RLS) isolates each user's episodes, profile, and reports to their own authenticated account.</li>
                <li>Optional multi-factor authentication (MFA) adds an extra layer of sign-in protection.</li>
                <li>API keys and privileged backend credentials remain strictly server-side — never exposed in the client app.</li>
              </ul>
            </Section>

            <Section id="retention" num="07" title="Storage & Data Retention">
              <p>
                We keep your account and episode history for as long as your account remains active
                so you can track multi-month trends and generate dermatologist reports. Locally
                cached Climate History keeps up to 30 recent days on your device and can be cleared
                in one tap.
              </p>
              <p>
                If you request account deletion, we permanently erase or anonymise your personal
                health records within 30 days, except where minimal logs must be retained for
                security, fraud prevention, or legal compliance.
              </p>
            </Section>

            <Section id="rights" num="08" title="Your Rights & Choices">
              <p>Depending on where you live (including under the Nigeria Data Protection Act, UK/EU GDPR, and similar laws), you have the right to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Access & review</strong> the personal data we hold about you.</li>
                <li><strong>Correct</strong> inaccurate profile details or episode records.</li>
                <li><strong>Export</strong> your health summary as a portable Clinical PDF Report.</li>
                <li><strong>Delete</strong> your account and associated health data.</li>
                <li><strong>Withdraw consent</strong> for location tracking, notifications, or optional processing.</li>
              </ul>
              <p>
                To exercise any right, email{" "}
                <a href="mailto:support@hidroally.com" className="text-teal-700 font-semibold hover:underline">
                  support@hidroally.com
                </a>{" "}
                and our privacy team will respond within <strong>30 days</strong>.
              </p>
            </Section>

            <Section id="children" num="09" title="Children's Privacy">
              <p>
                HidroAlly is not directed at children under 13. If you are between 13 and 17, you
                must have parental or guardian consent before creating an account. If we learn we
                have collected data from a child under 13 without proper consent, we will promptly
                delete it.
              </p>
            </Section>

            <Section id="transfers" num="10" title="International Data Transfers">
              <p>
                Because HidroAlly serves hyperhidrosis warriors globally, your data may be processed
                on secure cloud servers outside your home country. Wherever data moves across
                borders, we use contractual and technical safeguards designed to uphold strong
                privacy protections consistent with this Policy.
              </p>
            </Section>

            <Section id="contact" num="11" title="Contact & Policy Updates">
              <p>
                We may update this Privacy Policy as HidroAlly grows. Material updates will be
                announced clearly inside the app or via email before taking effect.
              </p>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-teal-600" />
                    Giftovate Therapeutics Ltd. (RC 8721638)
                  </p>
                  <p className="text-xs text-slate-600">
                    Data Protection & Privacy Inquiries · Response within 30 days
                  </p>
                </div>
                <a
                  href="mailto:support@hidroally.com"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  support@hidroally.com
                </a>
              </div>
            </Section>
          </div>
        </main>
      </div>
    </PageTransition>
  );
}

function Section({
  id,
  num,
  title,
  children,
}: {
  id: string;
  num: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-8 rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3.5"
    >
      <div className="flex items-center gap-3">
        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums bg-teal-100 text-teal-800">
          {num}
        </span>
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      </div>
      <div className="text-[14px] text-slate-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}