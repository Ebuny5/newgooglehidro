import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  FileText,
  ShieldCheck,
  AlertTriangle,
  Scale,
  Mail,
  Building2,
} from "lucide-react";
import PageTransition from "@/components/layout/PageTransition";

const EFFECTIVE_DATE = "December 20, 2026";

const SECTIONS = [
  { id: "acceptance", num: "01", title: "Acceptance of Terms" },
  { id: "service", num: "02", title: "What HidroAlly Provides" },
  { id: "medical", num: "03", title: "Medical Disclaimer" },
  { id: "eligibility", num: "04", title: "Accounts & Eligibility" },
  { id: "acceptable", num: "05", title: "Acceptable Use" },
  { id: "health-features", num: "06", title: "AI Insights, Climate & Wearables" },
  { id: "data-ip", num: "07", title: "Your Data & Intellectual Property" },
  { id: "availability", num: "08", title: "Availability & Changes" },
  { id: "liability", num: "09", title: "Limitation of Liability" },
  { id: "termination", num: "10", title: "Account Termination" },
  { id: "governing", num: "11", title: "Governing Law & Contact" },
];

export default function Terms() {
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="min-h-[100dvh] w-full bg-[#F8FAFC] text-slate-900">
        {/* Full-Width Royal Indigo → Amethyst → Blue Hero (no black) */}
        <header
          className="w-full relative overflow-hidden text-white"
          style={{
            background:
              "radial-gradient(55% 95% at 88% 8%, rgba(125, 211, 252, 0.32) 0%, transparent 62%), radial-gradient(50% 90% at 8% 95%, rgba(232, 121, 249, 0.24) 0%, transparent 60%), linear-gradient(128deg, #3730A3 0%, #6D28D9 48%, #2563EB 100%)",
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
                <span className="px-3.5 py-1.5 rounded-lg bg-white text-indigo-800 text-xs font-semibold shadow-sm whitespace-nowrap shrink-0">
                  Terms
                </span>
                <Link
                  to="/privacy"
                  className="px-3.5 py-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Privacy
                </Link>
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
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-100">
                  <FileText className="w-3.5 h-3.5" />
                  <span>HidroAlly Legal Hub</span>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <span>Giftovate Therapeutics Ltd.</span>
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  Terms of Service
                </h1>
                <p className="text-sm sm:text-base text-indigo-50/95 leading-relaxed max-w-2xl">
                  Clear, plain-language terms governing your use of HidroAlly, developed by{" "}
                  <strong className="text-white font-semibold">Giftovate Therapeutics Ltd.</strong>{" "}
                  (RC 8721638) to support people living with hyperhidrosis.
                </p>
                <p className="text-xs text-indigo-100/85">
                  Effective Date: <span className="text-white font-medium">{EFFECTIVE_DATE}</span>
                  <span className="mx-2 opacity-60">·</span>
                  Applies worldwide across web and mobile apps
                </p>
              </div>

              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 space-y-2 w-full lg:max-w-xs">
                  <p className="text-xs font-semibold text-white">Questions about these terms?</p>
                  <p className="text-xs text-indigo-50/90 leading-relaxed">
                    Reach our legal and support team directly anytime.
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

            {/* At-a-glance summary strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-9">
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <AlertTriangle className="w-4 h-4 text-amber-200 mb-2.5" />
                <p className="text-sm font-semibold text-white">Not a medical device</p>
                <p className="text-xs text-indigo-50/90 mt-1.5 leading-relaxed">
                  HidroAlly supports symptom tracking and doctor discussions — never diagnosis or prescriptions.
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <ShieldCheck className="w-4 h-4 text-emerald-200 mb-2.5" />
                <p className="text-sm font-semibold text-white">You own your logs</p>
                <p className="text-xs text-indigo-50/90 mt-1.5 leading-relaxed">
                  Export your clinical report anytime or request permanent deletion of your account and data.
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <Scale className="w-4 h-4 text-sky-200 mb-2.5" />
                <p className="text-sm font-semibold text-white">Fair &amp; transparent</p>
                <p className="text-xs text-indigo-50/90 mt-1.5 leading-relaxed">
                  No hidden traps. We update you clearly before making material changes to these terms.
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
                      className="flex items-center gap-2 text-[13px] text-slate-600 hover:text-violet-700 py-1 transition-colors"
                    >
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums">{s.num}</span>
                      <span className="truncate">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Terms Content */}
          <div className="lg:col-span-9 space-y-5">
            <Section id="acceptance" num="01" title="Acceptance of Terms">
              <p>
                By creating an account, downloading, or using HidroAlly (available at{" "}
                <strong className="text-slate-900">hidroally.com</strong> and via our mobile
                applications), you agree to these Terms of Service and our{" "}
                <Link to="/privacy" className="text-violet-700 font-medium hover:underline">
                  Privacy Policy
                </Link>
                . These Terms form a legally binding agreement between you and{" "}
                <strong className="text-slate-900">Giftovate Therapeutics Ltd.</strong> (RC
                8721638, Nigeria), operator of HidroAlly in partnership with the Beyond Sweat
                Foundation.
              </p>
              <p>
                If you do not agree with any part of these Terms, please discontinue use of the
                Service.
              </p>
            </Section>

            <Section id="service" num="02" title="What HidroAlly Provides">
              <p>
                HidroAlly is a digital health companion designed to help people living with
                hyperhidrosis understand triggers, prepare for dermatologist visits, and monitor
                daily environmental conditions. Features include:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Flare-up and dry-day logging using the Hyperhidrosis Disease Severity Scale (HDSS 1–4).</li>
                <li>Live Climate Alerts and daily Climate History based on optional location access.</li>
                <li>Smart, pattern-based check-in and weather forecast notifications.</li>
                <li>Personalised analytics, pattern summaries, and downloadable Clinical PDF Reports.</li>
                <li>Educational chat support via HidroAlly and dermatologist discovery via Specialist Radar.</li>
                <li>Optional wearable preview / simulated EDA hub readings for demonstration purposes.</li>
              </ul>
            </Section>

            <Section id="medical" num="03" title="Important Medical Disclaimer" accent="amber">
              <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-4 text-amber-950 space-y-2">
                <p className="font-semibold text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Educational & tracking support only — not medical advice
                </p>
                <p className="text-[13px] leading-relaxed">
                  HidroAlly is <strong>not</strong> a medical device and does not diagnose, treat,
                  cure, or prevent any disease. Severity summaries, AI chat responses, treatment
                  discussion guides, and Clinical PDF Reports are strictly for informational
                  purposes and to help facilitate conversations with a qualified dermatologist or
                  healthcare provider.
                </p>
              </div>
              <p>
                Never disregard or delay professional medical advice because of something you read
                in HidroAlly. If you experience severe heat illness, sudden unexplained night
                sweats, fever, chest pain, fainting, or another medical emergency, seek urgent
                medical care immediately.
              </p>
            </Section>

            <Section id="eligibility" num="04" title="Accounts & Eligibility">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>You must be at least <strong>13 years old</strong> to use HidroAlly (or older if required by your country's laws). Users aged 13–17 must have permission from a parent or legal guardian.</li>
                <li>You agree to provide accurate account details when signing up via email/password or Google Sign-In.</li>
                <li>You are responsible for safeguarding your login credentials and enabling multi-factor authentication (MFA) where available.</li>
                <li>Please notify us promptly at <a href="mailto:support@hidroally.com" className="text-indigo-700 font-medium hover:underline">support@hidroally.com</a> if you suspect unauthorised access.</li>
              </ul>
            </Section>

            <Section id="acceptable" num="05" title="Acceptable Use">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-teal-50/70 border border-teal-200/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-800 mb-2">
                    You may
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px] text-slate-700">
                    <li>Track your own episodes, triggers, and dry days.</li>
                    <li>Share exported PDF reports with your clinician.</li>
                    <li>Export or request deletion of your personal records.</li>
                    <li>Send feedback to help improve HidroAlly.</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-rose-50/70 border border-rose-200/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-2">
                    You may not
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[13px] text-slate-700">
                    <li>Give medical advice or impersonate a clinician on the platform.</li>
                    <li>Probe, disrupt, scrape, or attempt to access other users' data.</li>
                    <li>Upload unlawful, harmful, or malicious content.</li>
                    <li>Reverse engineer, resell, or redistribute our software.</li>
                  </ul>
                </div>
              </div>
            </Section>

            <Section id="health-features" num="06" title="AI Insights, Climate & Simulated Readings">
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Weather & Climate Alerts:</strong> Risk scores combine temperature, humidity, dew point, and UV data from third-party weather services. Weather can change quickly; always rely on your physical comfort and local advisories.</li>
                <li><strong>AI-Assisted Responses:</strong> HidroAlly chat and episode insights use automated language models grounded in educational references. Responses may occasionally be incomplete or inaccurate and should be verified with a doctor.</li>
                <li><strong>Wearable Hub Simulations:</strong> Any simulated electrodermal activity (EDA) or heart-rate readings are clearly labelled as simulated and are excluded from real climate-alert severity calculations.</li>
                <li><strong>Specialist Radar:</strong> Third-party clinic listings are provided for convenience. Giftovate Therapeutics Ltd. does not endorse or warrant third-party medical practitioners.</li>
              </ul>
            </Section>

            <Section id="data-ip" num="07" title="Your Data & Intellectual Property">
              <p>
                You retain full ownership of the health logs, notes, and profile details you enter
                into HidroAlly. You grant us a limited licence to store, process, and display that
                data solely to operate and improve the Service as detailed in our{" "}
                <Link to="/privacy" className="text-violet-700 font-medium hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
              <p>
                All HidroAlly branding, software, designs, report layouts, graphics, and original
                educational content belong to Giftovate Therapeutics Ltd. and its partners, and are
                protected by applicable intellectual property laws.
              </p>
            </Section>

            <Section id="availability" num="08" title="Service Availability & Changes">
              <p>
                We work hard to keep HidroAlly reliable, fast, and available worldwide. However,
                temporary downtime may occur due to maintenance, network issues, or third-party
                service outages (such as weather, push notification, or authentication providers).
              </p>
              <p>
                We may refine, update, or discontinue features over time. If we make material
                changes to these Terms, we will notify you in-app or by email before they take
                effect. Continued use after the effective date indicates your acceptance.
              </p>
            </Section>

            <Section id="liability" num="09" title="Limitation of Liability">
              <p>
                To the maximum extent permitted by applicable law, HidroAlly is provided "as is"
                and "as available." Giftovate Therapeutics Ltd., its directors, partners, and
                affiliates shall not be liable for any indirect, incidental, special, or
                consequential damages — including medical decisions, missed notifications, or
                reliance on automated insights or weather readings — arising from your use of the
                Service.
              </p>
            </Section>

            <Section id="termination" num="10" title="Account Termination">
              <p>
                You may stop using HidroAlly and request deletion of your account at any time. We
                may suspend or close accounts that breach these Terms, pose security risks, or
                misuse the platform. Upon termination, data handling follows the retention and
                deletion commitments set out in our Privacy Policy.
              </p>
            </Section>

            <Section id="governing" num="11" title="Governing Law & Contact">
              <p>
                These Terms are governed by the laws of the Federal Republic of Nigeria, without
                limiting any mandatory consumer-protection rights that apply in your country of
                residence.
              </p>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-violet-600" />
                    Giftovate Therapeutics Ltd. (RC 8721638)
                  </p>
                  <p className="text-xs text-slate-600">
                    Official operator of HidroAlly · In partnership with Beyond Sweat Foundation
                  </p>
                </div>
                <a
                  href="mailto:support@hidroally.com"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors shrink-0 whitespace-nowrap"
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
  accent = "purple",
  children,
}: {
  id: string;
  num: string;
  title: string;
  accent?: "purple" | "amber";
  children: React.ReactNode;
}) {
  const badgeClass =
    accent === "amber"
      ? "bg-amber-100 text-amber-800"
      : "bg-violet-100 text-violet-800";

  return (
    <section
      id={id}
      className="scroll-mt-8 rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3.5"
    >
      <div className="flex items-center gap-3">
        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${badgeClass}`}>
          {num}
        </span>
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      </div>
      <div className="text-[14px] text-slate-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}