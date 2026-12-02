import React from 'react';
import { ArrowLeft, RefreshCcw, CheckCircle2 } from 'lucide-react';
import { Page } from '../types';
import { BUSINESS_DETAILS } from '../data/mockData';

interface RefundPageProps {
  onNavigate: (page: Page) => void;
}

export const RefundPage: React.FC<RefundPageProps> = ({ onNavigate }) => {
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
            <RefreshCcw className="w-4 h-4" />
            <span>Consumer Rights & Billing Protection</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Refund & Cancellation Policy
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            In terms of Section 16 and Section 44 of the South African Consumer Protection Act (Act No. 68 of 2008)
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Statutory 14-Day Cooling-Off Period (OVX Plus)</h2>
          <p>
            When you subscribe to <strong className="text-amber-600 dark:text-amber-400">OVX Plus at R79.00 per month</strong>, you are entitled to a full, unconditional refund within <strong>14 calendar days</strong> of your initial transaction if you are unsatisfied with the tools, roadmaps, or services provided.
          </p>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <span>
              To claim your 14-day statutory refund on the R79 Plus membership, simply email <a href={`mailto:${BUSINESS_DETAILS.email}`} className="font-bold underline text-amber-600 dark:text-amber-400">{BUSINESS_DETAILS.email}</a> with your account email. Your R79 refund will be credited back via original payment method within 3 to 5 business days.
            </span>
          </div>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Cancellation of Subscription</h2>
          <p>
            You may cancel your monthly R79 subscription at any time without fee or penalty directly from your account settings. Once canceled, your Plus perks (verified badge, 5% fee discount, portfolio hosting) remain active until the end of your prepaid 30-day billing period.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Marketplace Project Escrow Refunds</h2>
          <p>
            OVX holds client project funds in a secure escrow structure until project milestones are delivered:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-zinc-300">
            <li><strong>Creator Non-Delivery:</strong> If a creator fails to begin work or communicate within the agreed timeframe, the client receives a 100% refund of deposited milestone funds.</li>
            <li><strong>Mutual Cancellation:</strong> If both parties agree to terminate a project before completion, any unreleased funds are returned to the client.</li>
            <li><strong>Dispute Resolution:</strong> If deliverables are contested, OVX arbitration assesses whether specifications in the written brief were satisfied.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Support & Billing Contact</h2>
          <p>
            For any billing inquiries, refund assistance, or dispute reviews:
          </p>
          <div className="text-xs space-y-1 text-slate-700 dark:text-zinc-300">
            <p><strong>Email:</strong> <a href={`mailto:${BUSINESS_DETAILS.email}`} className="text-amber-600 dark:text-amber-400 underline font-semibold">{BUSINESS_DETAILS.email}</a></p>
            <p><strong>Telephone:</strong> <a href={`tel:${BUSINESS_DETAILS.phoneTel}`} className="text-amber-600 dark:text-amber-400 underline font-semibold">{BUSINESS_DETAILS.phoneDisplay}</a></p>
            <p><strong>Office Hours:</strong> {BUSINESS_DETAILS.operatingHours}</p>
          </div>
        </section>
      </div>
    </div>
  );
};
