import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  Sparkles, 
  Clock, 
  Award, 
  BookOpen, 
  HelpCircle
} from 'lucide-react';
import { Page, LearningPathway, UserProfile } from '../types';
import { MOCK_PATHWAYS } from '../data/mockData';
import { dbService } from '../services/supabase';

interface PathwaysPageProps {
  onNavigate: (page: Page) => void;
  onOpenSubscription: () => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  currentUser?: UserProfile | null;
  onUserUpdated?: (user: UserProfile) => void;
}

export const PathwaysPage: React.FC<PathwaysPageProps> = ({
  onOpenSubscription,
  onShowToast,
  currentUser,
  onUserUpdated,
}) => {
  const [selectedPathway, setSelectedPathway] = useState<LearningPathway>(MOCK_PATHWAYS[0]);
  const [completedModules, setCompletedModules] = useState<string[]>(() => currentUser?.completedModules || []);

  useEffect(() => {
    setCompletedModules(currentUser?.completedModules || []);
  }, [currentUser?.id, currentUser?.completedModules]);

  const toggleStep = (stepNumber: number, stepKey: string) => {
    const modKey = `mod-${stepNumber}`;
    const isCurrentlyDone = completedModules.includes(stepKey) || completedModules.includes(modKey);

    let nextModules: string[];
    if (isCurrentlyDone) {
      nextModules = completedModules.filter((m) => m !== stepKey && m !== modKey);
    } else {
      nextModules = Array.from(new Set([...completedModules, modKey]));
    }

    setCompletedModules(nextModules);

    const active = currentUser || dbService.getActiveUser();
    if (active) {
      const updated = dbService.updateCompletedModules(active.id, nextModules);
      if (updated && onUserUpdated) {
        onUserUpdated(updated);
      }
    }

    if (!isCurrentlyDone) {
      onShowToast('success', 'Step Completed!', 'Progress saved to your verified learning profile and dashboard.');
    } else {
      onShowToast('info', 'Progress Updated', 'Module marked as incomplete.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-12">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Compass className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
          <span>Section 4: OVX PATH</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Turn Skills into Sustainable Income
        </h1>
        <p className="text-slate-600 dark:text-zinc-400 text-sm sm:text-base leading-relaxed">
          Follow structured, self-paced roadmaps to learn how to present your skills, build a verified spec portfolio, price your work, and win legitimate paid client work.
        </p>
      </div>

      {/* Statutory Regulatory Disclaimer (Section 4 & 6) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs flex items-start gap-3">
        <HelpCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <span className="font-bold block text-amber-600 dark:text-amber-400">Important Educational Disclaimer:</span>
          <p className="leading-relaxed">
            In accordance with Section 4 and Section 6 of the OVX Business Plan, all learning roadmaps, rate benchmarks, and skill development recommendations are presented as <strong>suggestions rather than guarantees</strong>. Project earnings depend strictly on individual execution, portfolio quality, and client agreements.
          </p>
        </div>
      </div>

      {/* Pathway Switcher Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {MOCK_PATHWAYS.map((pathway) => {
          const isSelected = selectedPathway.id === pathway.id;
          return (
            <button
              key={pathway.id}
              type="button"
              onClick={() => setSelectedPathway(pathway)}
              className={`p-5 rounded-2xl border text-left transition-all focus-visible:outline-amber-500 ${
                isSelected
                  ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500 shadow-md'
                  : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#121215] hover:border-slate-300 dark:hover:border-zinc-700'
              }`}
            >
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-1">
                {pathway.category} Sector
              </span>
              <h2 className="font-extrabold text-slate-900 dark:text-white text-base leading-snug mb-2">
                {pathway.title}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{pathway.duration}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Pathway Deep Dive */}
      <div className="bg-white dark:bg-[#121215] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-lg p-6 sm:p-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold mb-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Target Role: {selectedPathway.targetRole}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {selectedPathway.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-300 mt-2 max-w-2xl leading-relaxed">
              {selectedPathway.overview}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900 text-white text-xs max-w-sm space-y-2 flex-shrink-0 border border-zinc-800">
            <span className="font-bold text-amber-400 block uppercase tracking-wider">
              Market Rate Guidance (Illustrative)
            </span>
            <p className="text-zinc-300 leading-relaxed">
              {selectedPathway.potentialEarningsGuidance}
            </p>
          </div>
        </div>

        {/* Step-by-Step Milestones */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Curriculum Modules & Milestone Tasks
          </h3>

          <div className="space-y-4">
            {selectedPathway.steps.map((step) => {
              const stepKey = `${selectedPathway.id}-step-${step.stepNumber}`;
              const modKey = `mod-${step.stepNumber}`;
              const isDone = completedModules.includes(stepKey) || completedModules.includes(modKey);

              return (
                <div
                  key={step.stepNumber}
                  className={`p-5 rounded-2xl border transition-all ${
                    isDone
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-slate-50 dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                        isDone ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-900 dark:bg-zinc-800 text-white'
                      }`}>
                        {step.stepNumber}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-slate-900 dark:text-white text-base">
                            {step.title}
                          </h4>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                            <Award className="w-3 h-3" />
                            {step.badgeAwarded}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                          {step.description}
                        </p>
                        <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs mt-2">
                          <strong className="text-amber-600 dark:text-amber-400">Action Item: </strong>
                          <span className="text-slate-700 dark:text-zinc-300">{step.actionItem}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 flex-shrink-0 pt-2 sm:pt-0">
                      <span className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {step.timeEstimate}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleStep(step.stepNumber, stepKey)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          isDone
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30'
                            : 'bg-zinc-900 dark:bg-zinc-800 hover:bg-amber-500 hover:text-slate-950 text-white'
                        }`}
                      >
                        {isDone ? 'Mark as Incomplete' : 'Mark as Completed'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upgrade Callout for Plus */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white border border-amber-500/40 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Full Curriculum Included in OVX Plus</span>
            </div>
            <h3 className="text-xl font-bold text-white">
              Unlock All Pathway Guides, Templates & Contracts for R79/Month
            </h3>
            <p className="text-xs text-zinc-300 max-w-xl">
              Plus members get access to video reviews from senior designers, downloadable proposal pitch templates, and South African freelance contract templates.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSubscription}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs shadow-md transition-all whitespace-nowrap"
          >
            Join Plus for R79/mo
          </button>
        </div>
      </div>
    </div>
  );
};
