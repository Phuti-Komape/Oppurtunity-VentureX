import React, { useState, useEffect } from 'react';
import { ShieldCheck, Settings, X, Check } from 'lucide-react';
import { CookiePreferences, Page } from '../types';

interface CookieBannerProps {
  onNavigate: (page: Page) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ onNavigate }) => {
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true,
    analytics: true,
    preferences: true,
    answered: false,
  });
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('ovx_cookie_consent') || localStorage.getItem('liftlink_cookie_consent');
      if (stored) {
        const parsed = JSON.parse(stored);
        setPreferences(parsed);
      } else {
        const timer = setTimeout(() => setIsVisible(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      setIsVisible(true);
    }
  }, []);

  const savePreferences = (prefs: CookiePreferences) => {
    setPreferences(prefs);
    setIsVisible(false);
    setShowPreferencesModal(false);
    try {
      localStorage.setItem('ovx_cookie_consent', JSON.stringify(prefs));
    } catch {
      // storage unavailable fallback
    }
  };

  const handleAcceptAll = () => {
    savePreferences({
      essential: true,
      analytics: true,
      preferences: true,
      answered: true,
    });
  };

  const handleEssentialOnly = () => {
    savePreferences({
      essential: true,
      analytics: false,
      preferences: false,
      answered: true,
    });
  };

  if (!isVisible && !showPreferencesModal) return null;

  return (
    <>
      {isVisible && !showPreferencesModal && (
        <div
          role="region"
          aria-label="Cookie consent banner"
          className="fixed bottom-0 inset-x-0 z-40 bg-[#09090b]/95 text-zinc-100 backdrop-blur-md border-t border-zinc-800 p-4 sm:p-5 shadow-2xl transition-all"
        >
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-bold text-white">We prioritize your privacy under POPIA & modern web standards</p>
                <p className="text-zinc-300 mt-1 leading-relaxed text-xs">
                  OVX uses strictly necessary cookies to keep you signed in, alongside anonymous telemetry to refine skill pathways and prevent marketplace scams. We never sell personal data.
                </p>
                <div className="mt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('cookies')}
                    className="text-amber-400 hover:text-amber-300 underline font-medium text-xs focus-visible:outline-amber-400"
                  >
                    Read our full Cookie Policy
                  </button>
                  <span className="text-zinc-500 mx-2">•</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('privacy')}
                    className="text-amber-400 hover:text-amber-300 underline font-medium text-xs focus-visible:outline-amber-400"
                  >
                    POPIA Privacy Notice
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end flex-shrink-0">
              <button
                type="button"
                onClick={() => setShowPreferencesModal(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 transition-colors flex items-center gap-1.5 focus-visible:outline-amber-400"
              >
                <Settings className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Customize
              </button>
              <button
                type="button"
                onClick={handleEssentialOnly}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-200 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 transition-colors focus-visible:outline-amber-400"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 shadow-md transition-colors focus-visible:outline-amber-400"
              >
                Accept All Cookies
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreferencesModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-zinc-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <h2 id="cookie-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  Cookie & Privacy Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPreferencesModal(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white focus-visible:outline-amber-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-900 dark:text-white">Strictly Necessary Cookies</span>
                  <span className="text-xs bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 px-2 py-0.5 rounded font-medium">Always Active</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Required for user authentication, session security, fraud prevention, and form state retention. These cannot be disabled.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800">
                <label className="flex items-start justify-between cursor-pointer">
                  <div className="pr-3">
                    <span className="font-semibold text-slate-900 dark:text-white block">Performance & Anonymous Analytics</span>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 block mt-0.5">
                      Helps us measure which skills and pathways are in highest demand across South Africa to curate relevant training materials.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.analytics}
                    onChange={(e) => setPreferences({ ...preferences, analytics: e.target.checked })}
                    className="w-5 h-5 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-1 cursor-pointer"
                  />
                </label>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800">
                <label className="flex items-start justify-between cursor-pointer">
                  <div className="pr-3">
                    <span className="font-semibold text-slate-900 dark:text-white block">Experience & Preference Cookies</span>
                    <span className="text-xs text-slate-600 dark:text-zinc-400 block mt-0.5">
                      Remembers your preferred sector view, filter preferences, and saved search parameters.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.preferences}
                    onChange={(e) => setPreferences({ ...preferences, preferences: e.target.checked })}
                    className="w-5 h-5 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-1 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => savePreferences({ ...preferences, answered: true })}
                className="px-4 py-2 text-xs font-black rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 transition-colors flex items-center gap-1.5 focus-visible:outline-amber-500"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                Save My Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
