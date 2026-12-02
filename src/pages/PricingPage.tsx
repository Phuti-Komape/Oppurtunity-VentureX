import React from 'react';
import { CheckCircle2, Sparkles, ArrowRight, HelpCircle } from 'lucide-react';
import { Page } from '../types';

interface PricingPageProps {
  onNavigate: (page: Page) => void;
  onOpenSubscription: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onNavigate, onOpenSubscription }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Section 5: Revenue Model</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Transparent, Affordable Pricing
        </h1>
        <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
          Start for free to explore opportunities, or upgrade to <strong className="text-amber-600 dark:text-amber-400">OVX Plus for R79 per month</strong> to keep 95% of your earnings and unlock verified creator credentials.
        </p>
      </div>

      {/* 3-Tier Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
        {/* Tier 1: Free Tier */}
        <div className="rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 p-8 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-500">Free Tier</span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">Starter Explorer</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">For beginners exploring emerging skills.</p>
            </div>

            <div className="text-3xl font-black text-slate-900 dark:text-white">
              R0 <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">/ forever</span>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-zinc-300 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Basic public skill profile</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Search open marketplace opportunities</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Submit up to 3 project proposals per month</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Introductory OVX Path guides</span>
              </li>
              <li className="flex items-start gap-2 text-slate-400 dark:text-zinc-500">
                <span className="text-[11px]">Standard 12% marketplace transaction fee</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="w-full py-3 px-4 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-amber-500 text-slate-800 dark:text-zinc-200 font-bold text-xs transition-colors"
          >
            Create Free Account
          </button>
        </div>

        {/* Tier 2: OVX PLUS @ R79/MONTH (FEATURED) */}
        <div className="rounded-3xl bg-gradient-to-b from-black via-zinc-950 to-neutral-900 text-white p-8 shadow-2xl flex flex-col justify-between space-y-6 relative border-2 border-amber-500 gold-border-glow transform md:-translate-y-2">
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider shadow">
            Most Popular For Creators
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Official Membership</span>
              <h2 className="text-3xl font-black text-white mt-1">OVX Plus</h2>
              <p className="text-xs text-zinc-300 mt-1">Turn your skill into a thriving freelance business.</p>
            </div>

            <div>
              <div className="text-4xl font-black text-white flex items-baseline gap-1">
                <span className="gold-gradient-text">R79</span> <span className="text-sm font-semibold text-zinc-400">/ month</span>
              </div>
              <span className="text-[11px] text-zinc-400 block mt-0.5">Billed monthly • Cancel anytime</span>
            </div>

            <ul className="space-y-3 text-xs text-zinc-200 pt-4 border-t border-zinc-800">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span className="font-semibold text-white">5% transaction fee (save 7% on every project)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Verified Creator Trust Badge</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Unlimited project proposals & priority inbox placement</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Complete OVX Path curriculum & contract templates</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Custom portfolio URL hosting up to 25 showcase works</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Profile analytics & direct WhatsApp project alerts</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onOpenSubscription}
            className="w-full py-4 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-lg hover:shadow-amber-500/25 transition-all flex items-center justify-center gap-2"
          >
            <span>Activate Plus - R79 / Month</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Tier 3: Business Membership */}
        <div className="rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 p-8 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-500">Business Membership</span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">Small Business Tier</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">For companies hiring & managing talent.</p>
            </div>

            <div className="text-3xl font-black text-slate-900 dark:text-white">
              R349 <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">/ month</span>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-zinc-300 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Post unlimited project opportunities</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Direct search and direct outreach to verified creators</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>3 hiring manager seats</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Milestone escrow contract protection</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Priority dispute arbitration support</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="w-full py-3 px-4 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-amber-500 text-slate-800 dark:text-zinc-200 font-bold text-xs transition-colors"
          >
            Register Business Account
          </button>
        </div>
      </div>

      {/* Section 6 of Business Plan: Illustrative Scenario Disclosure */}
      <div className="bg-slate-50 dark:bg-zinc-900/60 rounded-3xl border border-slate-200 dark:border-zinc-800 p-8 sm:p-10 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-amber-500" />
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
            Section 6: Illustrative Platform Economics & Transparency
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
          "If 100,000 users eventually paid an average of R79 per month, subscription revenue would be R7.9 million per month, or approximately R94.8 million per year before expenses. Marketplace commissions and business subscriptions could provide additional revenue. <strong>These are hypothetical scenarios, not predictions or guaranteed income.</strong>"
        </p>
        <div className="pt-2 text-xs text-slate-500 dark:text-zinc-500 border-t border-slate-200 dark:border-zinc-800">
          OVX operates strictly under the South African Consumer Protection Act (CPA) and POPIA regulations.
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="max-w-3xl mx-auto space-y-6">
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white text-center">
          Frequently Asked Questions
        </h3>

        <div className="space-y-3">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 text-sm">
            <h4 className="font-bold text-slate-900 dark:text-white mb-1">How does the R79 monthly subscription work?</h4>
            <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              Your card or bank account is debited R79 once every 30 days. There is no long-term contract, and you can cancel anytime with a single click from your account dashboard.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 text-sm">
            <h4 className="font-bold text-slate-900 dark:text-white mb-1">What is your refund policy?</h4>
            <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              In accordance with South Africa's Consumer Protection Act (CPA), we offer an unconditional 14-day statutory cooling-off refund on your initial R79 Plus subscription if you are not satisfied with the platform tools.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 text-sm">
            <h4 className="font-bold text-slate-900 dark:text-white mb-1">Which payment methods are accepted?</h4>
            <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              We accept South African debit and credit cards (Visa & Mastercard) as well as Ozow Instant EFT supporting Capitec, FNB, Standard Bank, Nedbank, Absa, and TymeBank.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
