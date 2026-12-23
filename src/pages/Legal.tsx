import React from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Scale,
  ShieldCheck,
  FileText,
  HelpCircle,
  Mail,
  ExternalLink,
  Globe,
  HeartHandshake,
  AlertCircle,
  ArrowRight,
  MapPin,
  Hash,
} from "lucide-react";
import PageTransition from "@/components/layout/PageTransition";

const QUICK_LINKS = [
  {
    to: "/terms",
    title: "Terms of Service",
    desc: "Rules governing your use of HidroAlly",
    icon: FileText,
    color: "text-indigo-700 bg-indigo-50 border-indigo-100",
  },
  {
    to: "/privacy",
    title: "Privacy Policy",
    desc: "How we protect and handle your data",
    icon: ShieldCheck,
    color: "text-teal-700 bg-teal-50 border-teal-100",
  },
  {
    to: "/faqs",
    title: "FAQs",
    desc: "Answers to common questions",
    icon: HelpCircle,
    color: "text-sky-700 bg-sky-50 border-sky-100",
  },
  {
    to: "/contact",
    title: "Contact Us",
    desc: "Reach our support & partnerships team",
    icon: Mail,
    color: "text-violet-700 bg-violet-50 border-violet-100",
  },
];

const REGISTRATION_DETAILS = [
  { label: "Legal Entity", value: "Giftovate Therapeutics Ltd.", icon: Building2 },
  { label: "Registered Company No. (RC)", value: "RC 8721638", icon: Hash },
  { label: "Jurisdiction", value: "Federal Republic of Nigeria", icon: MapPin },
  {
    label: "Official Website",
    value: "www.giftovate.world",
    href: "https://www.giftovate.world",
    icon: Globe,
  },
  {
    label: "Support & Legal Inquiries",
    value: "support@hidroally.com",
    href: "mailto:support@hidroally.com",
    icon: Mail,
  },
];

const Legal = () => {
  return (
    <PageTransition>
      <div className="min-h-[100dvh] w-full bg-[#F8FAFC] text-slate-900">
        {/* Full-Width Sapphire → Royal Blue → Ocean Teal Hero (no black) */}
        <header
          className="w-full relative overflow-hidden text-white"
          style={{
            background:
              "radial-gradient(55% 95% at 88% 12%, rgba(94, 234, 212, 0.28) 0%, transparent 62%), radial-gradient(50% 90% at 10% 95%, rgba(129, 140, 248, 0.30) 0%, transparent 60%), linear-gradient(128deg, #1E3A8A 0%, #2563EB 50%, #0D9488 100%)",
          }}
        >
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-12 lg:pt-14 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8 space-y-4">
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-teal-100">
                  <Scale className="w-3.5 h-3.5" />
                  <span>Corporate &amp; Regulatory Notice</span>
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  Legal Information
                </h1>
                <p className="text-sm sm:text-base text-blue-50/95 leading-relaxed max-w-2xl">
                  Official company registration, clinical partnership details, and policy directory
                  for HidroAlly — built to support hyperhidrosis warriors worldwide through trusted
                  digital health innovation.
                </p>
              </div>

              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 space-y-2 w-full lg:max-w-xs">
                  <p className="text-xs font-semibold text-white">Need formal documentation?</p>
                  <p className="text-xs text-blue-50/90 leading-relaxed">
                    Contact our team for regulatory, media, or partnership verification.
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

            {/* Key Corporate Highlights Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-9">
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <Building2 className="w-4 h-4 text-teal-200 mb-2.5" />
                <p className="text-[11px] uppercase tracking-wider font-semibold text-blue-100/80">
                  Operating Entity
                </p>
                <p className="text-sm sm:text-base font-semibold text-white mt-1">
                  Giftovate Therapeutics Ltd.
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <Hash className="w-4 h-4 text-sky-200 mb-2.5" />
                <p className="text-[11px] uppercase tracking-wider font-semibold text-blue-100/80">
                  Registered Company No.
                </p>
                <p className="text-sm sm:text-base font-semibold text-white mt-1">
                  RC 8721638 · Nigeria
                </p>
              </div>
              <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-5">
                <HeartHandshake className="w-4 h-4 text-emerald-200 mb-2.5" />
                <p className="text-[11px] uppercase tracking-wider font-semibold text-blue-100/80">
                  Impact Partner
                </p>
                <p className="text-sm sm:text-base font-semibold text-white mt-1">
                  Beyond Sweat Foundation
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Body Layout */}
        <main className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Primary Content Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Company Information Card */}
            <section className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Company Information
                  </h2>
                  <p className="text-xs text-slate-500">Ownership, stewardship &amp; mission</p>
                </div>
              </div>
              <p className="text-[14px] text-slate-600 leading-relaxed">
                HidroAlly is developed and managed by{" "}
                <strong className="text-slate-900 font-semibold">Giftovate Therapeutics Ltd.</strong>,
                in partnership with the{" "}
                <a
                  href="https://www.beyondsweat.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:text-blue-900 font-semibold no-underline inline-flex items-center gap-1 transition-colors"
                >
                  Beyond Sweat Foundation
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                , to alleviate the daily challenges of hyperhidrosis warriors through accessible,
                evidence-informed digital health innovation.
              </p>
              <a
                href="https://www.giftovate.world"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                Visit www.giftovate.world
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </section>

            {/* Official Registration Table */}
            <section className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Corporate Registration
                  </h2>
                  <p className="text-xs text-slate-500">Official statutory details</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden bg-slate-50/50">
                {REGISTRATION_DETAILS.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.label}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 px-4 py-3.5"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {row.label}
                      </span>
                      {row.href ? (
                        <a
                          href={row.href}
                          target={row.href.startsWith("http") ? "_blank" : undefined}
                          rel={row.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="text-sm font-semibold text-blue-700 hover:text-blue-900 no-underline inline-flex items-center gap-1 transition-colors"
                        >
                          {row.value}
                          {row.href.startsWith("http") && <ExternalLink className="w-3.5 h-3.5" />}
                        </a>
                      ) : (
                        <span className="text-sm font-semibold text-slate-900">{row.value}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Partnership & Advocacy */}
            <section className="rounded-2xl bg-gradient-to-br from-teal-50/80 via-cyan-50/50 to-white border border-teal-200/70 p-6 sm:p-7 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-teal-950">
                    In Partnership with Beyond Sweat Foundation
                  </h2>
                  <p className="text-xs text-teal-800/80">Community advocacy &amp; awareness</p>
                </div>
              </div>
              <p className="text-[14px] text-slate-700 leading-relaxed">
                Together with the Beyond Sweat Foundation, we advance hyperhidrosis education,
                reduce stigma, and empower patients worldwide with practical tools to prepare for
                clinical care.
              </p>
              <a
                href="https://www.beyondsweat.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
              >
                Learn more at beyondsweat.org
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </section>

            {/* Medical Notice */}
            <section className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-5 sm:p-6 flex items-start gap-3.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-amber-950">Educational Platform Notice</h3>
                <p className="text-[13px] text-amber-900/85 leading-relaxed">
                  HidroAlly is a digital health companion designed to assist symptom tracking and
                  inform discussions with licensed healthcare professionals. It is not a medical
                  device and does not provide medical diagnosis, prescriptions, or emergency care.
                </p>
              </div>
            </section>
          </div>

          {/* Sidebar Column */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Policy &amp; Help Directory
                </p>
                <h2 className="text-base font-bold text-slate-900 mt-1">Explore Resources</h2>
              </div>

              <div className="space-y-2.5">
                {QUICK_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="group flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/70 hover:border-blue-300/70 transition-all"
                    >
                      <span
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{item.desc}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-2xl p-6 text-white space-y-3 shadow-sm"
              style={{
                background: "linear-gradient(135deg, #2563EB 0%, #0D9488 100%)",
              }}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-teal-100">
                Direct Contact
              </p>
              <h3 className="text-lg font-bold leading-snug">Questions about our company or policies?</h3>
              <p className="text-xs text-blue-50/90 leading-relaxed">
                Reach our team anytime for legal notices, data requests, or institutional inquiries.
              </p>
              <a
                href="mailto:support@hidroally.com"
                className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs font-bold transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                support@hidroally.com
              </a>
            </div>
          </aside>
        </main>
      </div>
    </PageTransition>
  );
};

export default Legal;
