/**
 * Insights.tsx (Care Guide)
 * Redesigned with uppercase styled Cormorant Garamond headers, deep purple hero banner,
 * light ash background for pattern reading and clinical evidence cards (side-by-side 2-column grid),
 * and dynamic log-driven personalization.
 */
import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText, HeartPulse, MessageCircle, Download, Clock, Sparkles
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useEngagement } from "@/hooks/useEngagement";
import { useEpisodes } from "@/hooks/useEpisodes";
import { TRIGGER_INDEX, type UserProfileInput } from "@/features/insights/insightEngine";
import {
  buildInsightsViewModel, plain, type UserProfileInput as AnalyticsProfile,
} from "@/features/insights/insightsAnalytics";
import { downloadClinicalReport, patientFromProfile } from "@/features/insights/clinicalReportPdf";
import { buildGuide, GUIDE_SOURCES, TELL_YOUR_DERMATOLOGIST } from "@/features/insights/treatmentGuide";
import { AREA_CARE, AREA_CARE_DEFAULT } from "@/features/insights/areaCare";
import { buildSamplePreviewEpisodes } from "@/features/insights/samplePreviewData";

const DISPLAY = "'Fraunces', Georgia, serif";
const EDITORIAL = "'Cormorant Garamond', Georgia, serif";
const BODY = "'DM Sans', system-ui, sans-serif";
const INK = "#0b3b3a";

const Panel = ({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => (
  <section className={`rounded-[28px] bg-white/90 backdrop-blur-md border border-white shadow-[0_8px_30px_rgba(15,118,110,.08)] p-6 sm:p-8 ${className}`} style={style}>
    {children}
  </section>
);

const Eyebrow = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
  <p className="text-xs font-semibold tracking-wider uppercase text-center" style={{ color: light ? "rgba(255,255,255,.85)" : "#0f766e", fontFamily: BODY }}>{children}</p>
);

const declaredFrom = (d?: string | null): UserProfileInput["declaredType"] =>
  /primary/i.test(d || "") ? "primary" : /secondary/i.test(d || "") ? "secondary" : "unsure";

const BOOK_CSS = `
@keyframes leafTurn {
  0% { transform: rotateY(0deg); opacity: 1; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
  50% { opacity: 0.85; box-shadow: -25px 12px 35px rgba(0,0,0,0.22); }
  100% { transform: rotateY(-180deg); opacity: 1; box-shadow: -5px 0 20px rgba(0,0,0,0.15); }
}
.book-perspective { perspective: 2600px; transform-style: preserve-3d; }
.hardcover-shell {
  background: linear-gradient(135deg, #4A2208 0%, #7C3A10 50%, #5C2D0C 100%);
  padding: 16px sm:22px;
  border-radius: 28px;
  box-shadow: 0 35px 70px rgba(45, 20, 4, 0.48);
  border: 1.5px solid rgba(252, 211, 77, 0.55);
}
.stacked-pages {
  box-shadow: -3px 3px 0px #E5D5BC, -6px 6px 0px #D8C3A0, -9px 9px 0px #C7AB7C, -12px 12px 0px #B8A279;
}
.page-turning-effect {
  transform-origin: left center;
  animation: leafTurn 0.85s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
  backface-visibility: hidden;
}
.book-text-body {
  font-size: 15px;
  line-height: 1.65;
  color: #1E293B;
  font-family: 'DM Sans', system-ui, sans-serif;
}
@media (min-width: 640px) {
  .book-text-body {
    font-size: 16px;
  }
}
`;

function MedicalTextbook({ guide }: { guide: any }) {
  const [isOpen, setIsOpen] = useState(false);
  const [page, setPage] = useState(0); // 0 to 4
  const [animating, setAnimating] = useState(false);

  const changePage = (nextPage: number) => {
    if (nextPage === page || animating) return;
    setAnimating(true);
    setTimeout(() => {
      setPage(nextPage);
      setAnimating(false);
    }, 850);
  };

  const tabs = ["Palms", "Face", "Feet & Soles", "Chest", "Checklist"];

  return (
    <div className="book-perspective w-full max-w-4xl mx-auto my-8" style={{ fontFamily: BODY }}>
      <style>{BOOK_CSS}</style>
      
      {!isOpen ? (
        <div 
          onClick={() => setIsOpen(true)}
          className="relative rounded-2xl overflow-hidden shadow-[0_30px_60px_rgba(45,20,4,0.4)] cursor-pointer transition-transform hover:scale-[1.01] max-w-md mx-auto border border-amber-900/30 group"
        >
          <img 
            src="/assets/aistudio/Gemini_Generated_Image_zgfltszgfltszgfl_ba42352c.jpeg" 
            alt="Treatment Discussion Playbook Cover" 
            className="w-full h-auto object-cover rounded-2xl shadow-2xl"
          />
          <div className="absolute inset-x-0 bottom-6 flex justify-center pointer-events-none">
            <span className="px-5 py-2.5 rounded-full bg-amber-500 text-amber-950 font-bold text-sm shadow-xl animate-bounce border border-amber-300">
              📖 Tap Cover to Open Guide
            </span>
          </div>
        </div>
      ) : (
        <div className="hardcover-shell relative">
          <div className="relative rounded-2xl bg-[#FFFDF8] border border-[#E7DEC8] shadow-2xl overflow-hidden stacked-pages">
            
            <div className="bg-[#FAF6EE] border-b border-[#E7DEC8] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-900 text-amber-100 flex items-center justify-center font-bold text-base shadow-sm">📖</span>
                <div>
                  <h4 className="font-bold text-[#0F172A] text-base" style={{ fontFamily: DISPLAY, fontSize: 20 }}>Treatment Discussion Playbook</h4>
                  <p className="text-xs text-gray-600 font-medium">Chapter {page + 1} of 5 · Hardcover Edition</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {tabs.map((tab, idx) => (
                  <button
                    key={tab}
                    onClick={() => changePage(idx)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      page === idx
                        ? "bg-amber-900 text-amber-50 shadow-md scale-105"
                        : "bg-[#F3EFE6] text-gray-700 hover:bg-[#EBE4D5]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 ml-2 shadow-sm"
                >
                  Close Book
                </button>
              </div>
            </div>

            <div className={`p-6 sm:p-10 min-h-[460px] ${animating ? "page-turning-effect" : ""}`}>
              {page === 0 && (
                <div className="space-y-5">
                  <div className="border-b border-amber-200/80 pb-4">
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-800">Zone 1 · Palms & Hands</span>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1" style={{ fontFamily: DISPLAY, fontSize: 32 }}>Palmar Hyperhidrosis Options</h3>
                    <p className="text-base text-gray-700 mt-1 book-text-body">Review these clinical treatment tiers with your dermatologist during your consultation.</p>
                  </div>
                  <div className="space-y-4">
                    {guide.areas.find((a: any) => /palm/i.test(a.cluster) || /hand/i.test(a.cluster))?.options.map((o: any, i: number) => (
                      <div key={o.name} className="p-5 rounded-2xl bg-[#FDFBF7] border border-[#EFE7D2] shadow-sm">
                        <div className="flex items-start gap-4">
                          <span className="w-7 h-7 rounded-full bg-amber-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">{i + 1}</span>
                          <div className="flex-1">
                            <p className="font-bold text-[#0F172A] text-lg">{o.name}</p>
                            <p className="book-text-body mt-1 text-[#1E293B]">{plain(o.plain)}</p>
                            <p className="text-[14px] font-bold text-[#92400E] mt-2 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60 inline-block">
                              Ask your doctor: {o.ask}
                            </p>
                          </div>
                        </div>
                      </div>
                    )) || <p className="book-text-body text-gray-700">Standard palmar protocols apply. Discuss prescription antiperspirants, iontophoresis, and botulinum toxin with your specialist.</p>}
                  </div>
                </div>
              )}

              {page === 1 && (
                <div className="space-y-5">
                  <div className="border-b border-amber-200/80 pb-4">
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-800">Zone 2 · Face & Cranial</span>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1" style={{ fontFamily: DISPLAY, fontSize: 32 }}>Facial & Cranial Protocols</h3>
                    <p className="text-base text-gray-700 mt-1 book-text-body">Specialized considerations for facial sweating and sensitive skin zones.</p>
                  </div>
                  <div className="space-y-4">
                    {guide.areas.find((a: any) => /face/i.test(a.cluster))?.options.map((o: any, i: number) => (
                      <div key={o.name} className="p-5 rounded-2xl bg-[#FDFBF7] border border-[#EFE7D2] shadow-sm">
                        <div className="flex items-start gap-4">
                          <span className="w-7 h-7 rounded-full bg-amber-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">{i + 1}</span>
                          <div className="flex-1">
                            <p className="font-bold text-[#0F172A] text-lg">{o.name}</p>
                            <p className="book-text-body mt-1 text-[#1E293B]">{plain(o.plain)}</p>
                            <p className="text-[14px] font-bold text-[#92400E] mt-2 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60 inline-block">
                              Ask your doctor: {o.ask}
                            </p>
                          </div>
                        </div>
                      </div>
                    )) || <p className="book-text-body text-gray-700">Discuss topical glycopyrrolate wipes or systemic options suitable for facial hyperhidrosis.</p>}
                  </div>
                </div>
              )}

              {page === 2 && (
                <div className="space-y-5">
                  <div className="border-b border-amber-200/80 pb-4">
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-800">Zone 3 · Feet & Soles</span>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1" style={{ fontFamily: DISPLAY, fontSize: 32 }}>Plantar (Feet) Management</h3>
                    <p className="text-base text-gray-700 mt-1 book-text-body">Protocols for soles, footwear compatibility, and iontophoresis success.</p>
                  </div>
                  <div className="space-y-4">
                    {guide.areas.find((a: any) => /feet/i.test(a.cluster) || /sole/i.test(a.cluster))?.options.map((o: any, i: number) => (
                      <div key={o.name} className="p-5 rounded-2xl bg-[#FDFBF7] border border-[#EFE7D2] shadow-sm">
                        <div className="flex items-start gap-4">
                          <span className="w-7 h-7 rounded-full bg-amber-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">{i + 1}</span>
                          <div className="flex-1">
                            <p className="font-bold text-[#0F172A] text-lg">{o.name}</p>
                            <p className="book-text-body mt-1 text-[#1E293B]">{plain(o.plain)}</p>
                            <p className="text-[14px] font-bold text-[#92400E] mt-2 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60 inline-block">
                              Ask your doctor: {o.ask}
                            </p>
                          </div>
                        </div>
                      </div>
                    )) || <p className="book-text-body text-gray-700">Plantar hyperhidrosis often responds well to high-strength aluminum chloride or specialized foot iontophoresis trays.</p>}
                  </div>
                </div>
              )}

              {page === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-amber-200/80 pb-4">
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-800">Zone 4 · Chest & Trunk</span>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1" style={{ fontFamily: DISPLAY, fontSize: 32 }}>Truncal & Chest Care</h3>
                    <p className="text-base text-gray-700 mt-1 book-text-body">Underlying cause checks and specialized topical care protocols.</p>
                  </div>
                  <div className="space-y-4">
                    {guide.areas.find((a: any) => /chest/i.test(a.cluster) || /trunk/i.test(a.cluster))?.options.map((o: any, i: number) => (
                      <div key={o.name} className="p-5 rounded-2xl bg-[#FDFBF7] border border-[#EFE7D2] shadow-sm">
                        <div className="flex items-start gap-4">
                          <span className="w-7 h-7 rounded-full bg-amber-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm">{i + 1}</span>
                          <div className="flex-1">
                            <p className="font-bold text-[#0F172A] text-lg">{o.name}</p>
                            <p className="book-text-body mt-1 text-[#1E293B]">{plain(o.plain)}</p>
                            <p className="text-[14px] font-bold text-[#92400E] mt-2 italic bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60 inline-block">
                              Ask your doctor: {o.ask}
                            </p>
                          </div>
                        </div>
                      </div>
                    )) || <p className="book-text-body text-gray-700">Ensure any secondary causes of truncal sweating are evaluated by your physician.</p>}
                  </div>
                </div>
              )}

              {page === 4 && (
                <div className="space-y-5">
                  <div className="border-b border-amber-200/80 pb-4">
                    <span className="text-xs uppercase tracking-wider font-bold text-amber-800">Pre-Visit Checklist</span>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1" style={{ fontFamily: DISPLAY, fontSize: 32 }}>Tell Your Dermatologist</h3>
                    <p className="text-base text-gray-700 mt-1 book-text-body">Crucial medical history and safety checklist for your dermatologist visit.</p>
                  </div>
                  <div className="space-y-4">
                    <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 shadow-sm">
                      <ul className="space-y-3 pl-5 list-disc book-text-body text-[#1E293B] font-medium">
                        {TELL_YOUR_DERMATOLOGIST.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-xs text-gray-500 italic mt-6">{GUIDE_SOURCES}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#FAF6EE] border-t border-[#E7DEC8] px-6 sm:px-10 py-5 flex items-center justify-between">
              <button
                onClick={() => changePage(Math.max(0, page - 1))}
                disabled={page === 0 || animating}
                className="px-6 py-3 rounded-2xl bg-white border border-[#E7DEC8] text-gray-900 text-[15px] font-semibold disabled:opacity-40 shadow-sm hover:bg-gray-50 transition-all active:scale-95"
              >
                ← Previous Page
              </button>
              <span className="text-xs font-bold text-gray-700 uppercase tracking-widest hidden sm:inline">
                {tabs[page]} · Page {page + 1} of 5
              </span>
              <button
                onClick={() => changePage(Math.min(4, page + 1))}
                disabled={page === 4 || animating}
                className="px-6 py-3 rounded-2xl bg-amber-900 text-amber-50 text-[15px] font-semibold disabled:opacity-40 shadow-md hover:bg-amber-800 transition-all active:scale-95"
              >
                Next Page →
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

// ── Bespoke 3D-Style Emblems ──
const HeartPrismEmblem = () => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 drop-shadow-md">
    <defs>
      <linearGradient id="heartFramePink" x1="10" y1="5" x2="54" y2="59" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F472B6" />
        <stop offset="50%" stopColor="#DB2777" />
        <stop offset="100%" stopColor="#9D174D" />
      </linearGradient>
      <linearGradient id="goldBezel" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="glassInnerPink" x1="20" y1="16" x2="44" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#9F1239" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id="prismGold" x1="26" y1="22" x2="38" y2="42" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    <path d="M32 54C32 54 54 39 54 25C54 16.5 47.5 10 39 10C33.5 10 28.5 13 32 18C35.5 13 30.5 10 25 10C16.5 10 10 16.5 10 25C10 39 32 54 32 54Z" fill="url(#heartFramePink)" stroke="#881337" strokeWidth="2" />
    <path d="M32 48C32 48 48 36 48 24C48 18 43 14 37 14C33.5 14 30.5 16 32 20C33.5 16 30.5 14 27 14C21 14 16 18 16 24C16 36 32 48 32 48Z" fill="url(#glassInnerPink)" stroke="url(#goldBezel)" strokeWidth="2.5" />
    <polygon points="32,20 40,38 24,38" fill="url(#prismGold)" opacity="0.95" />
    <polygon points="32,20 40,38 32,34" fill="#FFFFFF" opacity="0.4" />
    <circle cx="23" cy="28" r="1.5" fill="#FEF08A" />
    <circle cx="41" cy="29" r="1.2" fill="#FEF08A" />
  </svg>
);

const SparkleEmblem = () => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 drop-shadow-md">
    <defs>
      <linearGradient id="sparkleRim" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="50%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#5B21B6" />
      </linearGradient>
      <linearGradient id="sparkleCore" x1="20" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DDD6FE" />
        <stop offset="100%" stopColor="#C4B5FD" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="26" fill="url(#sparkleRim)" stroke="#EDE9FE" strokeWidth="2" />
    <circle cx="32" cy="32" r="20" fill="url(#sparkleCore)" stroke="#6D28D9" strokeWidth="1.5" />
    <path d="M32 20V44M20 32H44M24 24L40 40M40 24L24 40" stroke="#5B21B6" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const TriggerDialEmblem = () => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 drop-shadow-md">
    <defs>
      <linearGradient id="dialRimDeepPink" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="50%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#881337" />
      </linearGradient>
      <linearGradient id="dialFace" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF1F2" />
        <stop offset="100%" stopColor="#FFE4E6" />
      </linearGradient>
      <linearGradient id="wavePink" x1="16" y1="32" x2="48" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E11D48" />
        <stop offset="50%" stopColor="#BE185D" />
        <stop offset="100%" stopColor="#9D174D" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="26" fill="url(#dialRimDeepPink)" stroke="#FDA4AF" strokeWidth="2" />
    <circle cx="32" cy="32" r="21" fill="url(#dialFace)" stroke="#F43F5E" strokeWidth="1.5" />
    <circle cx="32" cy="32" r="14" stroke="#FDA4AF" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
    <path d="M16 32H24L28 20L36 44L40 28L44 32H48" stroke="url(#wavePink)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="36" cy="44" r="2.5" fill="#BE185D" />
  </svg>
);

const HydroShieldEmblem = () => (
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 drop-shadow-md">
    <defs>
      <linearGradient id="shieldRim" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
      <linearGradient id="shieldBody" x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#BAE6FD" />
      </linearGradient>
      <linearGradient id="dropGrad" x1="32" y1="20" x2="32" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7DD3FC" />
        <stop offset="50%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <path d="M32 8L52 16V30C52 43 43 52 32 58C21 52 12 43 12 30V16L32 8Z" fill="url(#shieldRim)" stroke="#E0F2FE" strokeWidth="2" />
    <path d="M32 12L48 18.5V30C48 40.5 40 48.5 32 53.5C24 48.5 16 40.5 16 30V18.5L32 12Z" fill="url(#shieldBody)" />
    <path d="M32 20C32 20 24 31 24 37C24 41.4 27.6 45 32 45C36.4 45 40 41.4 40 37C40 31 32 20 32 20Z" fill="url(#dropGrad)" />
    <path d="M29 34C29 34 30 32 32 31.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);


const Insights = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { trackAction } = useEngagement();
  const { episodes: rawEpisodes, loading: episodesLoading } = useEpisodes();
  const [profile, setProfile] = useState<UserProfileInput>({});
  const [profileRow, setProfileRow] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [samplePreview, setSamplePreview] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1"
  );

  const rows = useMemo(() => {
    if (rawEpisodes && rawEpisodes.length > 0) return rawEpisodes;
    if (!user && samplePreview) return buildSamplePreviewEpisodes() as any;
    return [];
  }, [rawEpisodes, user, samplePreview]);

  useEffect(() => { trackAction("care_guide_views"); }, [trackAction]);

  useEffect(() => {
    (async () => {
      if (!user) { setLoading(false); return; }
      try {
        const q = (supabase as any).from("profiles").select("*");
        const { data } = await q.eq("user_id", user.id).maybeSingle();
        const p = data || (await (supabase as any).from("profiles").select("*").eq("id", user.id).maybeSingle()).data;
        if (p) { setProfile({ declaredType: declaredFrom(p.diagnosis_type ?? p.diagnosis ?? p.hyperhidrosis_type) }); setProfileRow(p); }
      } catch { /* optional */ }
      setLoading(false);
    })();
  }, [user]);

  const vm = useMemo(() => buildInsightsViewModel(rows, profile as AnalyticsProfile), [rows, profile]);
  const guide = useMemo(() => buildGuide({ areas: vm.areas, grade: vm.typical, lean: vm.pattern.lean }), [vm]);

  const shell = (children: React.ReactNode) => (
    <AppLayout>
      <div className="relative isolate w-full min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto" style={{ fontFamily: BODY, color: "#1E293B", backgroundColor: "#F3F6FA" }}>
        
        {/* Top Page Title Header (Styled Editorial UPPERCASE "CLINICAL CARE GUIDE" in Cormorant Garamond, no duplicates) */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] uppercase" style={{ fontFamily: EDITORIAL, fontSize: 38 }}>
            CLINICAL CARE GUIDE
          </h1>
          <p className="text-[15px] sm:text-[16px] mt-2 max-w-2xl mx-auto font-medium text-[#334155]" style={{ fontFamily: BODY }}>
            Personalized clinical pattern reading and daily care guidance based on your logs.
          </p>
        </div>

        <div className="space-y-6">{children}</div>
      </div>
    </AppLayout>
  );

  if (loading || episodesLoading) return shell(<div className="py-20 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-purple-100 animate-pulse" /></div>);
  
  if (rows.length === 0) return shell(
    <div className="text-center py-16 space-y-4 bg-white/80 rounded-[32px] p-8 shadow-sm">
      <div className="text-5xl">🌸</div>
      <h2 className="text-2xl font-bold" style={{ fontFamily: EDITORIAL, fontSize: 32 }}>Your Care Guide is Waiting</h2>
      <p className="text-base max-w-md mx-auto" style={{ color: "#3f6f6c" }}>
        Log your first episode or dry day to unlock personalized clinical insights, trigger management protocols, and doctor discussion guides.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        <button onClick={() => navigate("/log-episode")} className="px-6 py-3.5 rounded-2xl text-white font-semibold shadow-md" style={{ background: "#581C87" }}>
          Log first episode
        </button>
        {!user && (
          <button onClick={() => setSamplePreview(true)} className="px-6 py-3.5 rounded-2xl font-semibold border border-purple-200 bg-white text-purple-900 shadow-sm">
            Preview sample care guide
          </button>
        )}
      </div>
    </div>
  );

  const topTrigger = vm.triggers.find(t => t.id !== "no_clear_trigger");
  const topArea = vm.areas[0];
  const areaCare = topArea ? (AREA_CARE[topArea.key] ?? AREA_CARE_DEFAULT) : null;

  return shell(
    <>
      {/* Section A: Clinical Care Brief Hero Banner (Deep Purple Gradient: #2E1065 to #581C87 to #3B0764) */}
      <div className="rounded-[32px] p-6 sm:p-8 text-white shadow-xl relative overflow-hidden text-center" style={{ background: "linear-gradient(135deg, #2E1065 0%, #581C87 55%, #3B0764 100%)", border: "1.5px solid rgba(252, 211, 77, 0.45)" }}>
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
        <Eyebrow light>CLINICAL CARE BRIEF</Eyebrow>
        
        {/* Styled UPPERCASE Editorial Serif Header Typography inside Hero Banner */}
        <div className="mt-2 mb-3">
          <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-white uppercase" style={{ fontFamily: EDITORIAL, fontSize: 36 }}>
            CLINICAL CARE GUIDE
          </h2>
        </div>

        <p className="text-sm sm:text-base text-purple-100/90 mt-2 max-w-xl mx-auto" style={{ fontFamily: BODY }}>
          {vm.hero.sub}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-white/15">
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
            <div className="text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: EDITORIAL, fontSize: 32 }}>{vm.n}</div>
            <div className="text-xs text-purple-200 uppercase tracking-wider mt-1 font-medium">Total Episodes</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
            <div className="text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: EDITORIAL, fontSize: 32 }}>
              {vm.typical ? `HDSS ${vm.typical}` : "N/A"}
            </div>
            <div className="text-xs text-purple-200 uppercase tracking-wider mt-1 font-medium">Typical Severity</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
            <div className="text-2xl sm:text-3xl font-bold text-white truncate px-2" style={{ fontFamily: EDITORIAL, fontSize: 32 }}>
              {topTrigger ? topTrigger.label : "General"}
            </div>
            <div className="text-xs text-purple-200 uppercase tracking-wider mt-1 font-medium">Primary Trigger</div>
          </div>
        </div>
      </div>

      {/* Sections B1 & B2: HidroAlly Pattern Reading & Clinical Evidence as Two Balanced Cards side-by-side with Light Ash background */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: HidroAlly Pattern Reading Summary */}
        <Panel style={{ background: "#F8F9FA", border: "1.5px solid #E2E8F0" }}>
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-4">
            <HeartPrismEmblem />
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Eyebrow>HIDROALLY PATTERN READING</Eyebrow>
                {vm.pattern.confidence !== "none" && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-pink-100 font-bold text-pink-800">
                    {vm.pattern.confidence} confidence
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold mt-1 text-[#0F172A]" style={{ fontFamily: EDITORIAL, fontSize: 28 }}>
                {vm.pattern.title}
              </h3>
              <p className="text-[15px] sm:text-[16px] leading-relaxed mt-2 text-[#1E293B]">
                {vm.pattern.body}
              </p>
            </div>
          </div>
        </Panel>

        {/* Card 2: Clinical Evidence & Support */}
        <Panel style={{ background: "#F8F9FA", border: "1.5px solid #E2E8F0" }}>
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-4">
            <SparkleEmblem />
            <div>
              <Eyebrow>CLINICAL EVIDENCE & SUPPORT</Eyebrow>
              <h3 className="text-xl sm:text-2xl font-bold mt-1 text-[#0F172A]" style={{ fontFamily: EDITORIAL, fontSize: 28 }}>
                Logged Focal Patterns
              </h3>
              {[...vm.pattern.support, ...vm.pattern.flags].length > 0 ? (
                <ul className="list-disc pl-5 mt-3 space-y-1.5 text-[15px] sm:text-[16px] text-[#1E293B] text-left">
                  {[...vm.pattern.support, ...vm.pattern.flags].map(x => (
                    <li key={x}>{plain(x)}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[15px] sm:text-[16px] leading-relaxed mt-2 text-[#1E293B]">
                  Continue logging episodes and dry days to enrich your personal pattern evidence breakdown.
                </p>
              )}
              <p className="text-xs text-gray-500 mt-3 italic">
                Generated for educational tracking. Not a formal medical diagnosis.
              </p>
            </div>
          </div>
        </Panel>

      </div>

      {/* Section C: Tailored Daily Care & Prevention Protocol (2-column grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Managing [Top Trigger] with Light Pink Background & Deep Pink Icon */}
        <Panel style={{ background: "linear-gradient(145deg, #FFF0F5 0%, #FFE4E6 100%)", border: "1.5px solid #FBCFE8" }}>
          <div className="text-center sm:text-left">
            <div className="flex justify-center sm:justify-start mb-3">
              <TriggerDialEmblem />
            </div>
            <h3 className="text-xl font-bold text-[#0F172A] whitespace-normal break-words uppercase tracking-wide" style={{ fontFamily: EDITORIAL, fontSize: 30 }}>
              {topTrigger ? `MANAGING ${topTrigger.label.toUpperCase()}` : "TRIGGER PREVENTION"}
            </h3>
            <p className="text-sm text-pink-900/80 mt-0.5 font-bold">
              {topTrigger ? "Your #1 recorded trigger factor" : "General trigger guidance"}
            </p>
            <div className="mt-4 space-y-3 text-[15px] sm:text-[16px] text-[#1E293B]">
              {topTrigger && TRIGGER_INDEX[topTrigger.id] ? (
                <>
                  <div className="p-4 rounded-2xl bg-white/90 border border-pink-200 shadow-sm">
                    <p className="font-bold text-pink-950 mb-1">What happens:</p>
                    <p className="leading-relaxed">{plain(TRIGGER_INDEX[topTrigger.id].why)}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/90 shadow-sm border border-pink-100">
                    <p className="font-bold text-[#0F172A] mb-1">Pre-emptive steps to try:</p>
                    <ul className="space-y-1.5 pl-4 list-disc text-[#1E293B]">
                      {TRIGGER_INDEX[topTrigger.id].relief.slice(0, 2).map((r, i) => (
                        <li key={i} className="leading-relaxed">{plain(r)}</li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p>Log more episodes with specific triggers to unlock tailored pre-emptive care advice.</p>
              )}
            </div>
          </div>
        </Panel>

        {/* Card 2: Caring for Primary Zone */}
        <Panel style={{ background: "#F0FDF4", border: "1px solid #BBF7D0" }}>
          <div className="text-center sm:text-left">
            <div className="flex justify-center sm:justify-start mb-3">
              <HydroShieldEmblem />
            </div>
            <h3 className="text-xl font-bold text-[#0F172A] whitespace-normal break-words uppercase tracking-wide" style={{ fontFamily: EDITORIAL, fontSize: 30 }}>
              {topArea ? `CARING FOR ${topArea.label.toUpperCase()}` : "ZONE CARE PROTOCOLS"}
            </h3>
            <p className="text-sm text-emerald-800/80 mt-0.5 font-bold">
              {topArea ? "Primary affected body area" : "General skin barrier care"}
            </p>
            <div className="mt-4 space-y-3 text-[15px] sm:text-[16px] text-[#1E293B]">
              {areaCare ? (
                <>
                  <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/60 shadow-sm">
                    <p className="font-bold text-emerald-950 mb-1">Daily Care Routine:</p>
                    <ul className="space-y-1.5 pl-4 list-disc text-emerald-950">
                      {areaCare.care.slice(0, 2).map((c, i) => (
                        <li key={i} className="leading-relaxed">{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-white shadow-sm border border-emerald-100">
                    <p className="font-bold text-[#0F172A] mb-1">Before it strikes:</p>
                    <ul className="space-y-1.5 pl-4 list-disc text-[#1E293B]">
                      {areaCare.prevent.slice(0, 2).map((p, i) => (
                        <li key={i} className="leading-relaxed">{p}</li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p>Log body areas during episodes to receive tailored zone care protocols.</p>
              )}
            </div>
          </div>
        </Panel>

      </div>

      {/* Section D: Golden-Brown Textbook with User's Exact Cover Image & 850ms 3D Page Turn */}
      <MedicalTextbook guide={guide} />

      {/* Section E: Clinical Export & Assistant Action Banners */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => {
            try {
              downloadClinicalReport({ rows, patient: patientFromProfile(profileRow, user), profile });
              toast({ title: "Report downloaded", description: "Share this clinical export with your dermatologist." });
            } catch (err: any) {
              toast({ title: "Could not create report", description: err?.message || "Please try again.", variant: "destructive" });
            }
          }}
          className="rounded-[28px] p-5 flex items-center gap-4 text-left text-white shadow-lg transition-transform active:scale-[.99]"
          style={{ background: "linear-gradient(135deg,#0F172A,#334155)" }}
        >
          <FileText className="h-7 w-7 shrink-0 text-amber-300" />
          <div className="flex-1">
            <p className="font-bold text-lg" style={{ fontFamily: EDITORIAL, fontSize: 20 }}>Doctor Report PDF</p>
            <p className="text-sm text-slate-200 opacity-90" style={{ fontFamily: BODY }}>Export your structured clinical history for your next visit.</p>
          </div>
          <Download className="h-5 w-5 shrink-0 text-amber-300" />
        </button>

        <button
          onClick={() => navigate("/hidro-ally")}
          className="rounded-[28px] p-5 flex items-center gap-4 text-left shadow-lg transition-transform active:scale-[.99]"
          style={{ background: "linear-gradient(135deg,#FEF3C7,#FDE68A)", color: INK }}
        >
          <Sparkles className="h-7 w-7 shrink-0 text-amber-800" />
          <div className="flex-1">
            <p className="font-bold text-lg" style={{ fontFamily: EDITORIAL, fontSize: 20 }}>Talk with HidroAlly</p>
            <p className="text-sm text-amber-900/80" style={{ fontFamily: BODY }}>Ask questions about your patterns, daily triggers, and care routines.</p>
          </div>
          <MessageCircle className="h-5 w-5 shrink-0 text-amber-800" />
        </button>
      </div>

      <p className="text-xs text-center text-gray-500 px-4 pt-2 pb-6">
        <Clock className="inline h-3 w-3 mr-1" />
        Care Guide insights are AI-generated from your personal logs for educational support only. Always consult a qualified healthcare professional.
      </p>
    </>
  );
};

export default Insights;
