import React from 'react';
import { 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  GraduationCap, 
  Briefcase, 
  CheckCircle2, 
  Palette, 
  Code2, 
  Wrench, 
  FileCheck, 
  Lock, 
  Compass
} from 'lucide-react';
import { Page } from '../types';
import { CATEGORIES_DATA, MOCK_CREATORS } from '../data/mockData';
import { CrowdCanvas } from '../components/CrowdCanvas';

interface HomePageProps {
  onNavigate: (page: Page, category?: string) => void;
  onOpenSubscription: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenSubscription }) => {
  return (
    <div className="space-y-20 sm:space-y-28 pb-20">
      {/* 1. HERO SECTION WITH INTEGRATED CROWD CANVAS BACKGROUND ANIMATION */}
      <section className="relative overflow-hidden pt-8 sm:pt-14 pb-16 sm:pb-24 flex flex-col justify-center items-center">
        {/* Full-Bleed Blended Crowd Canvas Animation covering the hero section */}
        <div 
          aria-hidden="true" 
          className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden select-none"
        >
          {/* Subtle gold radial glow behind the talent crowd */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-500/12 via-amber-500/5 to-transparent blur-3xl" />

          {/* Crowd Canvas - Full bleed across the hero, blended into page background */}
          <CrowdCanvas
            src="https://cdn.21st.dev/assets/localized/abdb8990a7bef8c2f5af3e45f0a3c969c4b0603fba8be92e81347de4ea4e1ed7.png"
            rows={15}
            cols={7}
            className="absolute bottom-0 inset-x-0 w-full h-[65%] sm:h-[75%] md:h-[80%] mix-blend-multiply dark:mix-blend-screen dark:invert opacity-45 dark:opacity-35 transition-opacity pointer-events-none"
          />

          {/* Top Gradient Fade: smoothly blends from navbar */}
          <div className="absolute inset-x-0 top-0 h-36 sm:h-48 bg-gradient-to-b from-slate-50 dark:from-[#09090b] via-slate-50/85 dark:via-[#09090b]/85 to-transparent pointer-events-none" />

          {/* Bottom Gradient Fade: seamlessly transitions into Section 2 (Five Dedicated Sectors) */}
          <div className="absolute inset-x-0 bottom-0 h-40 sm:h-56 bg-gradient-to-t from-slate-50 dark:from-[#09090b] via-slate-50/90 dark:via-[#09090b]/90 to-transparent pointer-events-none" />

          {/* Side Vignette Fades */}
          <div className="absolute inset-y-0 left-0 w-16 sm:w-32 bg-gradient-to-r from-slate-50 dark:from-[#09090b] to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-16 sm:w-32 bg-gradient-to-l from-slate-50 dark:from-[#09090b] to-transparent pointer-events-none" />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Official OVX Brand Logo Showcase */}
            <div className="flex flex-col items-center justify-center pt-2">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="OVX (opportunityVentureX) Official Emblem"
                className="relative group cursor-pointer focus-visible:outline-amber-500 rounded-full"
                title="OVX (opportunityVentureX)"
              >
                {/* Ambient gold glow behind the emblem */}
                <div 
                  aria-hidden="true" 
                  className="absolute -inset-3 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 rounded-full blur-2xl opacity-60 group-hover:opacity-90 transition-all duration-500 animate-pulse"
                />
                <div className="relative w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-full overflow-hidden p-1.5 bg-[#09090b] border-2 border-amber-500/90 shadow-[0_0_40px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-105 group-hover:shadow-[0_0_55px_rgba(245,158,11,0.6)]">
                  <img
                    src="/ovx-logo.jpg"
                    alt="OVX - opportunityVentureX Official Logo"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold tracking-wide uppercase shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>South Africa Pilot Cohort Open</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.12]">
              Turning Potential into <span className="gold-gradient-text underline decoration-amber-500/40 decoration-wavy decoration-2">Opportunity</span>.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
              OVX (opportunityVentureX) is a trusted ecosystem connecting emerging South African talents with structured learning roadmaps, verified portfolios, and legitimate paid projects from local small businesses.
            </p>

            {/* Hero CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm sm:text-base shadow-lg hover:shadow-amber-500/25 transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500"
              >
                <span>Join OVX Free</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-bold text-sm sm:text-base border border-slate-300 dark:border-zinc-700 shadow-sm transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500"
              >
                <Briefcase className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Explore Open Projects</span>
              </button>
            </div>

            {/* Quick trust metrics */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-slate-600 dark:text-zinc-400 font-medium">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Verified South African IDs</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Safe Escrow Milestone Payouts</span>
              </div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Structured OVX Path</span>
              </div>
            </div>

            {/* Live Verified Talent Stream Ambient Badge */}
            <div className="pt-2 flex items-center justify-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/5 dark:bg-zinc-900/80 border border-amber-500/25 text-slate-700 dark:text-zinc-300 text-xs font-semibold backdrop-blur-md shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-slate-600 dark:text-zinc-400">Live Verified Talent Stream:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">South African Creators & Clients Onboarding</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE 5 TARGET MARKETS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
            Five Dedicated Sectors
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Built for legitimate skills across core industries
          </h2>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            From creative freelancers to local artisans, find work tailored to your verified expertise.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CATEGORIES_DATA.map((cat) => {
            const IconComponent = 
              cat.id === 'creative' ? Palette :
              cat.id === 'digital' ? Code2 :
              cat.id === 'education' ? GraduationCap :
              cat.id === 'local' ? Wrench : Briefcase;

            return (
              <div
                key={cat.id}
                className="p-6 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800/80 hover:border-amber-500/50 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
                    <IconComponent className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{cat.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-4">{cat.description}</p>
                  
                  <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-zinc-800/80 mb-6">
                    <span className="text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">Common Roles</span>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.exampleRoles.map((role, rIdx) => (
                        <span key={rIdx} className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 rounded-md text-xs font-medium">
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', cat.id)}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-50 dark:bg-zinc-800/60 hover:bg-amber-500/10 dark:hover:bg-amber-500/10 text-slate-900 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 font-bold text-xs border border-slate-200 dark:border-zinc-700/60 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Browse {cat.name} Opportunities</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. OVX PATH CONCEPT */}
      <section className="bg-gradient-to-b from-[#0e0e12] to-[#08080a] text-white py-16 sm:py-24 rounded-3xl mx-4 sm:mx-6 lg:mx-8 px-6 sm:px-12 border border-zinc-800 shadow-2xl">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              Career Navigation Engine
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              OVX PATH: From Novice to Verified Business
            </h2>
            <p className="text-zinc-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Traditional marketplaces only drop you onto a job board. OVX Path recommends step-by-step development pathways based on your skills, interests, and goals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">1</div>
              <h3 className="font-bold text-white text-base">Profile Assessment</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Declare your existing abilities, interests, and available weekly hours without pressure.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">2</div>
              <h3 className="font-bold text-white text-base">Guided Roadmaps</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Receive suggestions on pricing structures, proposal templates, and client communication.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">3</div>
              <h3 className="font-bold text-white text-base">Spec Portfolio</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Complete realistic sample projects to prove what you can do before bidding on live gigs.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center font-black text-sm shadow">4</div>
              <h3 className="font-bold text-white text-base">Paid Pilot Projects</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Deliver verified work for small businesses, earn authentic reviews, and scale your client base.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400 text-center max-w-2xl mx-auto">
            <strong className="text-zinc-200">Regulatory & Transparency Notice:</strong> OVX Path recommendations represent educational suggestions and business development guidance rather than income guarantees.
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => onNavigate('pathways')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-md transition-all inline-flex items-center gap-2"
            >
              <span>Explore Interactive Roadmaps</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. R79 MONTHLY SUBSCRIPTION FEATURE SECTION IN BLACK & GOLD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white p-8 sm:p-12 shadow-2xl relative overflow-hidden border-2 border-amber-500/50 gold-border-glow">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Featured Creator Membership
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Unlock OVX Plus for just <span className="gold-gradient-text">R79 / month</span>
              </h2>
              <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
                Maximize your freelance earnings with lower transaction fees, verified creator status, custom portfolio hosting, and comprehensive OVX Path roadmaps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="flex items-center gap-2 bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>5% commission fee (vs 12% standard)</span>
                </div>
                <div className="flex items-center gap-2 bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Verified Creator Badge on search</span>
                </div>
                <div className="flex items-center gap-2 bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Unlimited proposal submissions</span>
                </div>
                <div className="flex items-center gap-2 bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Custom portfolio showcase (25 works)</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#121215] text-slate-900 dark:text-white p-6 sm:p-8 rounded-2xl shadow-xl space-y-4 border border-amber-500/40">
              <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
                <span className="font-extrabold text-lg">OVX Plus</span>
                <span className="text-3xl font-black text-amber-600 dark:text-amber-400">
                  R79 <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">/ month</span>
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Simple monthly billing. Cancel anytime with a single click. Covered by our 14-day statutory refund policy.
              </p>

              <button
                type="button"
                onClick={onOpenSubscription}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500"
              >
                <span>Subscribe for R79 / Month</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-zinc-400 pt-1">
                <span>✓ Card or Instant EFT</span>
                <span>✓ No lock-in contract</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SAFETY-FIRST DESIGN ARCHITECTURE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800/80 shadow-sm space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              Section 8 Requirement
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Safety-First Design & Verified Trust
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              Scam prevention, verified credentials, and secure payment handling are built into the foundation of OVX.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <FileCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Identity & Skill Verification</h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Creators and clients verify their South African identity document or CIPC company registration, reducing fraudulent job posts and non-payment risks.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Milestone Escrow Protection</h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Clients fund milestones before work begins. Funds are held safely and only released when agreed project deliverables are satisfied.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Minor Protection & Safety Standards</h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Exploitative, dangerous, or illegal activities are strictly prohibited. Users under 18 require parental co-signing for financial disbursements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. VERIFIED PILOT COHORT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Pilot Phase 1 Cohort
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
              Verified Creators in the Initial Pilot
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1">
              Real creators building authentic client track records across South Africa.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 flex items-center gap-1 self-start sm:self-auto"
          >
            <span>View All Active Talent</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {MOCK_CREATORS.slice(0, 3).map((creator) => (
            <div
              key={creator.id}
              className="p-6 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-amber-500/40 text-amber-400 font-black flex items-center justify-center text-sm shadow-sm">
                      {creator.avatarInitials}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{creator.name}</span>
                        {creator.verified && (
                          <span title="Identity Verified">
                            <ShieldCheck className="w-4 h-4 text-amber-500" aria-label="Identity Verified" />
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 block">{creator.city}, {creator.province}</span>
                    </div>
                  </div>

                  {creator.plusMember && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black border border-amber-500/30">
                      PLUS
                    </span>
                  )}
                </div>

                <div className="mb-3">
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{creator.roleTitle}</span>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1 line-clamp-3 leading-relaxed">
                    {creator.bio}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {creator.skills.map((s, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded text-[11px]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                <div className="text-slate-600 dark:text-zinc-400">
                  <span className="font-bold text-slate-900 dark:text-white">{creator.completedProjects}</span> projects completed
                </div>
                <div className="font-extrabold text-amber-600 dark:text-amber-400">
                  R{creator.hourlyRate}/hr
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-amber-500/10 dark:bg-zinc-900/80 border border-amber-500/30 p-8 sm:p-12 text-center space-y-6">
          <div className="max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Ready to turn your skills into legitimate opportunities?
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-300">
              Join the OVX pilot today. Set up your verified profile in under 3 minutes or post a project to find affordable talent.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-md transition-all"
            >
              Register as a Creator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('post')}
              className="px-6 py-3.5 rounded-xl bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-bold text-sm border border-slate-300 dark:border-zinc-700 transition-all"
            >
              Post a Business Project
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
