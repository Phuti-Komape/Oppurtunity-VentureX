import React from 'react';
import { Cookie, ArrowLeft } from 'lucide-react';
import { Page } from '../types';

interface CookiePolicyPageProps {
  onNavigate: (page: Page) => void;
}

export const CookiePolicyPage: React.FC<CookiePolicyPageProps> = ({ onNavigate }) => {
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
            <Cookie className="w-4 h-4" />
            <span>Transparency & Telemetry</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Cookie & Tracking Policy
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Compliant with modern web standards and POPIA data protection guidelines
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. What are Cookies?</h2>
          <p>
            Cookies are small text files stored on your browser when you visit a website. They allow the platform to remember your active session, keep you logged in securely, and retain your sector preferences.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Categories of Cookies We Use</h2>
          
          <div className="space-y-3 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
              <span className="font-bold text-slate-900 dark:text-white block text-sm">1. Strictly Necessary Cookies (Essential)</span>
              <p className="text-slate-600 dark:text-zinc-400">
                Essential for authenticating your user account, securing CSRF tokens on forms, maintaining active sessions, and preventing scam activity. These cannot be disabled.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
              <span className="font-bold text-slate-900 dark:text-white block text-sm">2. Aggregated Anonymous Analytics</span>
              <p className="text-slate-600 dark:text-zinc-400">
                Measures aggregate traffic patterns (e.g. which skill roadmaps or provinces have high project demand) so our curriculum team can develop high-impact learning resources. We do not track individual identity or cross-site activities.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-xs space-y-1">
              <span className="font-bold text-slate-900 dark:text-white block text-sm">3. User Experience & Preferences</span>
              <p className="text-slate-600 dark:text-zinc-400">
                Remembers your selected sector filters, UI layout preferences, and dismissals of informational notices.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Third-Party Tracking & Privacy-by-Design</h2>
          <p>
            OVX does not sell your browsing history, deploy intrusive advertising trackers, or share data with external ad networks. All tracking complies with privacy-by-design standards.
          </p>
        </section>
      </div>
    </div>
  );
};
