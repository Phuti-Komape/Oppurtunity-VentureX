import React from 'react';
import { ArrowLeft, Scale } from 'lucide-react';
import { Page } from '../types';
import { BUSINESS_DETAILS } from '../data/mockData';

interface TermsPageProps {
  onNavigate: (page: Page) => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Return to Home
      </button>

      <div className="bg-white dark:bg-[#121215] text-slate-800 dark:text-zinc-200 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-xl p-6 sm:p-12 space-y-8">
        <div className="border-b border-slate-100 dark:border-zinc-800 pb-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Scale className="w-4 h-4" />
            <span>Legal Agreement</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Terms & Conditions of Service
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Last Updated: 16 September 2026 • Governed by the Laws of the Republic of South Africa
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Introduction & Company Particulars</h2>
          <p>
            These Terms and Conditions constitute a legally binding agreement between you and <strong>{BUSINESS_DETAILS.legalName}</strong> (Registration Number: {BUSINESS_DETAILS.registrationNumber}), situated at {BUSINESS_DETAILS.address}. By accessing or using the OVX platform, mobile interfaces, or related services, you agree to be bound by these terms.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Safety-First Architecture & Prohibited Conduct (Section 8)</h2>
          <p>
            In strict compliance with our core product requirements, safety is paramount. The following activities are strictly prohibited:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
            <li>Dangerous, illegal, illicit, fraudulent, or scam-related listings or proposals.</li>
            <li>Offering services that violate professional licensing standards (e.g. unlicensed high-voltage electrical or medical advice).</li>
            <li>Harassment, discrimination, or exploitative labor practices.</li>
            <li>Participation by minors under 18 years of age without explicit, verified adult guardian co-signing for contracts and financial transactions.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Educational Nature of OVX Path (Section 4 & 6 Disclaimers)</h2>
          <p>
            OVX provides career roadmap suggestions, proposal guides, and educational materials known as "OVX Path". <strong>All recommendations are presented as suggestions rather than guarantees.</strong> OVX does not promise, predict, or guarantee any specific income, client acquisition rate, or financial return. Any economic scenarios depicted on the platform are purely illustrative.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. OVX Plus Subscription (R79 / Month)</h2>
          <p>
            Creators may opt to subscribe to <strong className="text-amber-600 dark:text-amber-400">OVX Plus for R79.00 per month</strong>. Subscription fees are billed on a recurring 30-day cycle via South African debit/credit card or Ozow Instant EFT.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
            <li>Subscribers may cancel at any time via account settings prior to their next renewal date.</li>
            <li>First-time subscribers are entitled to a 14-day statutory cooling-off refund in accordance with the Consumer Protection Act (CPA) and our Refund Policy.</li>
            <li>Plus perks include reduced 5% marketplace transaction commission (standard non-Plus rate is 12%), verified creator trust badge, and custom portfolio hosting.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">5. Marketplace Escrow & Payments</h2>
          <p>
            All marketplace transactions between clients and creators are facilitated using escrow milestone payments. Clients deposit project funds prior to milestone kickoff. Creators receive disbursements into their verified South African bank accounts upon client sign-off or resolution of mediation.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">6. Dispute Resolution & Contact</h2>
          <p>
            In the event of a deliverable dispute, our mediation team will review the initial written brief, messages, and uploaded files. For legal notices, contact our compliance officer at <a href={`mailto:${BUSINESS_DETAILS.complianceOfficer}`} className="text-amber-600 dark:text-amber-400 underline font-semibold">{BUSINESS_DETAILS.complianceOfficer}</a> or telephone <a href={`tel:${BUSINESS_DETAILS.phoneTel}`} className="text-amber-600 dark:text-amber-400 underline font-semibold">{BUSINESS_DETAILS.phoneDisplay}</a>.
          </p>
        </section>
      </div>
    </div>
  );
};
