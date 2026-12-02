import React from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { Page } from '../types';
import { BUSINESS_DETAILS } from '../data/mockData';

interface PrivacyPageProps {
  onNavigate: (page: Page) => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onNavigate }) => {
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
            <Lock className="w-4 h-4" />
            <span>POPIA Compliance Notice</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Privacy Policy (POPIA & GDPR)
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Compliant with South Africa's Protection of Personal Information Act 4 of 2013
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Commitment to Privacy & Responsible Party</h2>
          <p>
            <strong>{BUSINESS_DETAILS.legalName}</strong> is committed to protecting your right to privacy. We process personal information in strict adherence to the 8 Condition Principles of the Protection of Personal Information Act (POPIA).
          </p>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
            <p><strong>Designated Information Officer:</strong> POPIA Compliance Officer</p>
            <p><strong>Direct Email:</strong> <a href={`mailto:${BUSINESS_DETAILS.popiaOfficer}`} className="text-amber-600 dark:text-amber-400 underline">{BUSINESS_DETAILS.popiaOfficer}</a></p>
            <p><strong>Physical Address:</strong> {BUSINESS_DETAILS.address}</p>
            <p><strong>Telephone:</strong> <a href={`tel:${BUSINESS_DETAILS.phoneTel}`} className="text-amber-600 dark:text-amber-400 underline">{BUSINESS_DETAILS.phoneDisplay}</a></p>
          </div>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Principle of Data Minimization (Only Necessary Data)</h2>
          <p>
            We collect only personal information that is strictly adequate, relevant, and not excessive for the purpose of operating the skills marketplace and safety verification:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
            <li><strong>Account Identity:</strong> Full legal name, contact email address, mobile phone number.</li>
            <li><strong>Safety & Fraud Prevention:</strong> National Identity Number or Passport Number, required under Section 8 Safety-First platform design to prevent fraudulent job postings, unauthorized minor financial contracts, and scams.</li>
            <li><strong>Professional Data:</strong> Declared skill categories, portfolio links, and ratings from completed projects.</li>
            <li><strong>Financial Data:</strong> South African bank account details (for milestone payouts) and PCI-DSS encrypted payment tokens for the R79/month Plus subscription. We never store raw credit card numbers on our servers.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Purpose of Processing</h2>
          <p>
            Your information is processed solely for:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
            <li>Enabling clients and creators to discover, contract, and complete legitimate projects.</li>
            <li>Processing subscription billing for OVX Plus (R79/month) and milestone escrow payouts.</li>
            <li>Preventing scams, duplicate accounts, and unauthorized age-restricted activity.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Your Statutory Rights</h2>
          <p>
            Under Section 23 and 24 of POPIA, you have the right to request access to your personal information, request correction of inaccurate data, or request the deletion of your account. You may exercise these rights at any time by contacting our Information Officer.
          </p>
        </section>
      </div>
    </div>
  );
};
