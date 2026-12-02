import React from 'react';
import { Home, Briefcase } from 'lucide-react';
import { Page } from '../types';

interface NotFoundPageProps {
  onNavigate: (page: Page) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24 text-center space-y-8">
      <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border-2 border-amber-500/40 text-amber-500 mx-auto flex items-center justify-center font-black text-3xl shadow-sm">
        404
      </div>

      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Page or Opportunity Not Found
        </h1>
        <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed max-w-md mx-auto">
          The link you followed may have expired, or the project listing has already been awarded and archived.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow transition-all flex items-center gap-2"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="px-6 py-3 rounded-xl bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-bold text-xs border border-slate-300 dark:border-zinc-800 transition-all flex items-center gap-2"
        >
          <Briefcase className="w-4 h-4 text-amber-500" />
          <span>Browse Open Projects</span>
        </button>
      </div>

      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-xs space-y-2 max-w-md mx-auto">
        <span className="font-bold text-slate-700 dark:text-zinc-300 block">Popular Destinations:</span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('pathways')}
            className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
          >
            OVX Path
          </button>
          <span className="text-slate-400 dark:text-zinc-600">•</span>
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
          >
            OVX Plus (R79/mo)
          </button>
          <span className="text-slate-400 dark:text-zinc-600">•</span>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="text-amber-600 dark:text-amber-400 hover:underline font-semibold"
          >
            Join as Creator
          </button>
        </div>
      </div>
    </div>
  );
};
