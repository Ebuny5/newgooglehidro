import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  Clock,
  Copy,
  Check,
  ArrowUpRight,
  ArrowRight,
  LifeBuoy,
  Bug,
  Stethoscope,
  ShieldCheck,
  HelpCircle,
  MessageSquareHeart,
  Globe2,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";

const SUPPORT_EMAIL = "support@hidroally.com";

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const TwitterXIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const SUPPORT_TOPICS = [
  {
    title: "Account & Sign-In",
    description: "Password resets, Google Sign-In, MFA setup, or profile updates.",
    subject: "Account & Sign-In Support",
    icon: LifeBuoy,
    iconBg: "bg-sky-100 text-sky-700",
  },
  {
    title: "Report a Technical Issue",
    description: "Notifications, weather accuracy, PDF exports, or display bugs.",
    subject: "Technical Issue Report",
    icon: Bug,
    iconBg: "bg-indigo-100 text-indigo-700",
  },
  {
    title: "Clinicians & Partnerships",
    description: "Dermatologists, clinics, advocacy groups, or research collaborations.",
    subject: "Clinical & Partnership Inquiry",
    icon: Stethoscope,
    iconBg: "bg-teal-100 text-teal-700",
  },
  {
    title: "Privacy & Data Requests",
    description: "Account deletion, data access, or NDPA / GDPR privacy questions.",
    subject: "Privacy & Data Request",
    icon: ShieldCheck,
    iconBg: "bg-emerald-100 text-emerald-700",
  },
];

const SOCIALS = [
  {
    name: "Facebook",
    handle: "@giftovatetherapeutics",
    href: "https://www.facebook.com/giftovatetherapeutics",
    icon: FacebookIcon,
    accent: "bg-[#1877F2]",
  },
  {
    name: "Instagram",
    handle: "@giftovatetherapeutics",
    href: "https://www.instagram.com/giftovatetherapeutics",
    icon: InstagramIcon,
    accent: "bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]",
  },
  {
    name: "LinkedIn",
    handle: "Giftovate Therapeutics",
    href: "https://www.linkedin.com/company/giftovate-therapeutics-ltd/",
    icon: LinkedInIcon,
    accent: "bg-[#0A66C2]",
  },
  {
    name: "X (Twitter)",
    handle: "@giftovatethera",
    href: "https://x.com/giftovatethera",
    icon: TwitterXIcon,
    accent: "bg-gradient-to-br from-slate-600 to-indigo-700",
  },
];

const Contact = () => {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AppLayout>
      <div className="min-h-[100dvh] w-full bg-[#F3F9FB] lg:bg-transparent text-slate-900">
        {/* Bright Blended Coastal Cyan → Teal → Blue Hero (no black) */}
        <section
          className="w-full relative overflow-hidden text-white lg:rounded-3xl"
          style={{
            background:
              "radial-gradient(60% 95% at 88% 10%, rgba(167, 243, 208, 0.34) 0%, transparent 60%), radial-gradient(50% 90% at 10% 95%, rgba(125, 211, 252, 0.32) 0%, transparent 60%), linear-gradient(128deg, #0284C7 0%, #0D9488 55%, #2563EB 100%)",
          }}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 space-y-3.5">
                <p className="text-xs font-semibold tracking-wide text-emerald-100">
                  HidroAlly Support
                  <span className="mx-2 opacity-60">·</span>
                  Giftovate Therapeutics Ltd.
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
                  We're here to help you every step of the way
                </h1>
                <p className="text-sm sm:text-base text-cyan-50/95 leading-relaxed max-w-xl">
                  Questions about your account, Climate Alerts, dermatologist reports, or living
                  with hyperhidrosis? Reach our friendly team directly by email.
                </p>
              </div>

              {/* Direct Support Email Hero Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-white/16 backdrop-blur-md border border-white/25 p-5 sm:p-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-cyan-100">Official support email</p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="text-lg sm:text-xl font-bold text-white hover:underline break-all"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("HidroAlly Support Inquiry")}`}
                      className="flex-1 min-w-[140px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      Send Email
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/18 hover:bg-white/28 border border-white/30 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 shrink-0" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-2 py-8 lg:py-10 space-y-8">
          {/* Two-column split: Support Topics + Hours & Shortcuts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Support Topics Grid */}
            <section className="lg:col-span-8 space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  How can we help?
                </h2>
                <p className="text-sm text-slate-600">
                  Choose a topic to start an email addressed straight to {SUPPORT_EMAIL}.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SUPPORT_TOPICS.map((topic) => {
                  const Icon = topic.icon;
                  return (
                    <a
                      key={topic.title}
                      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(topic.subject)}`}
                      className="group rounded-2xl bg-white border border-slate-200/80 hover:border-teal-300 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all hover:shadow-sm"
                    >
                      <div className="space-y-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${topic.iconBg}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                            {topic.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {topic.description}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 whitespace-nowrap">
                        Email this team
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Right Column: Response Time & Quick Links */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Response Time</h2>
                    <p className="text-xs text-slate-500 tabular-nums">Usually 24–48 business hours</p>
                  </div>
                </div>

                <div className="space-y-3 pt-1 border-t border-slate-100 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Business Hours</p>
                    <p className="text-slate-800 font-medium mt-0.5">
                      Monday – Friday, 9:00 AM – 5:00 PM EST
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Weekend Coverage</p>
                    <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
                      Limited support on weekends and public holidays. Urgent messages are prioritised first.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                    <Globe2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Supporting hyperhidrosis warriors worldwide</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200/70 p-5 space-y-3">
                <p className="text-sm font-bold text-slate-900">Faster self-service</p>
                <div className="space-y-2">
                  <Link
                    to="/faqs"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white hover:bg-sky-50/70 border border-slate-200/70 transition-colors min-h-[48px]"
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                      <HelpCircle className="w-4 h-4 text-sky-600" />
                      Browse Help Center (FAQ)
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link
                    to="/feedback"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white hover:bg-rose-50/70 border border-slate-200/70 transition-colors min-h-[48px]"
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                      <MessageSquareHeart className="w-4 h-4 text-rose-500" />
                      Share Product Feedback
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>

          {/* Community / Social Cards */}
          <section className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Follow Our Journey
                </h2>
                <p className="text-sm text-slate-600">
                  Product updates, hyperhidrosis education, and community stories from Giftovate Therapeutics.
                </p>
              </div>
              <Link
                to="/legal"
                className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
              >
                Company &amp; Legal Info
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {SOCIALS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200/70 hover:border-slate-300 transition-all min-h-[68px]"
                  >
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm transition-transform group-hover:scale-105 ${social.accent}`}
                    >
                      <Icon />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{social.name}</p>
                      <p className="text-xs text-slate-500 truncate">{social.handle}</p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 shrink-0" />
                  </a>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AppLayout>
  );
};

export default Contact;
