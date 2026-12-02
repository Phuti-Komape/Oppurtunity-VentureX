import React, { useState } from 'react';
import { PlusCircle, ArrowRight, Lock } from 'lucide-react';
import { Page, UserProfile } from '../types';
import { dbService } from '../services/supabase';
import { sanitizePlainText } from '../services/sanitizer';

interface PostPageProps {
  onNavigate: (page: Page) => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  currentUser?: UserProfile | null;
}

export const PostPage: React.FC<PostPageProps> = ({ onNavigate, onShowToast, currentUser }) => {
  const [postType, setPostType] = useState<'project' | 'service'>('project');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('creative');
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [timeline, setTimeline] = useState('2-3 weeks');
  const [isRemote, setIsRemote] = useState(true);
  const [description, setDescription] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [consent, setConsent] = useState(false);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errs: { [key: string]: string } = {};
    if (!title.trim() || title.trim().length < 10) {
      errs.title = 'Title must be descriptive (at least 10 characters).';
    }
    if (!budget || Number(budget) <= 0) {
      errs.budget = 'Please specify a realistic budget in South African Rand (ZAR).';
    }
    if (!location.trim()) {
      errs.location = 'Please indicate your city or operating region.';
    }
    if (!description.trim() || description.trim().length < 30) {
      errs.description = 'Please detail the scope of work and requirements (at least 30 characters).';
    }
    if (!consent) {
      errs.consent = 'You must confirm that this listing complies with OVX safety guidelines.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeUser = currentUser || dbService.getActiveUser();
    if (!activeUser) {
      onShowToast('error', 'Sign In Required', 'Please sign in or register before publishing a project or service.');
      onNavigate('login');
      return;
    }

    if (activeUser.isBanned || activeUser.accountStatus === 'suspended') {
      onShowToast('error', 'Account Suspended', 'Your account is suspended and cannot publish listings.');
      return;
    }

    if (!validate()) {
      onShowToast('error', 'Listing Incomplete', 'Please check the form and fix the highlighted fields.');
      return;
    }

    setIsSubmitting(true);

    try {
      const cleanTitle = sanitizePlainText(title);
      const cleanDescription = sanitizePlainText(description);
      const cleanLocation = sanitizePlainText(location);
      const cleanTimeline = sanitizePlainText(timeline) || '2-3 weeks';
      const deliverablesList = deliverables
        ? deliverables.split(',').map((d) => sanitizePlainText(d)).filter(Boolean)
        : ['Deliverable milestones agreed with client'];

      // Persistent database mutation via dbService / Supabase
      dbService.createOpportunity({
        creator_id: activeUser.id,
        title: postType === 'service' ? `[Service] ${cleanTitle}` : cleanTitle,
        description: cleanDescription,
        budget: Number(budget),
        category: category as any,
        timeline: cleanTimeline,
        status: 'active',
        created_at: new Date().toISOString(),
        clientName: activeUser.fullName,
        clientLocation: cleanLocation,
        clientVerified: Boolean(activeUser.isStudentVerified || activeUser.plusMember || activeUser.verificationStatus === 'approved'),
        currency: 'ZAR',
        paymentType: 'fixed',
        deliverables: deliverablesList,
        requiredSkills: [category, 'Communication', 'Milestone Delivery'],
        postedDate: 'Just now',
        applicantCount: 0,
        isRemote,
      });

      setIsSubmitting(false);
      onShowToast(
        'success',
        postType === 'project' ? 'Project Brief Published!' : 'Service Listing Published!',
        `"${cleanTitle}" has been published to the OVX marketplace.`
      );
      // Navigates to MarketplacePage where the new listing appears at the top
      onNavigate('marketplace');
    } catch (err: any) {
      setIsSubmitting(false);
      onShowToast('error', 'Publishing Error', err.message || 'Failed to save opportunity.');
    }
  };

  const activeUser = currentUser || dbService.getActiveUser();
  if (!activeUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 text-amber-500 mx-auto flex items-center justify-center shadow-sm">
          <Lock className="w-9 h-9 text-amber-500" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Sign In to Publish on OVX
          </h1>
          <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed max-w-md mx-auto">
            To prevent spam and scam briefs, only verified signed-in OVX members can publish project opportunities or service listings.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow transition-all"
          >
            Sign In to Continue
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-amber-500 text-slate-700 dark:text-zinc-200 font-bold text-xs transition-all"
          >
            Create Free Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white p-6 sm:p-10 border-b border-amber-500/30">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider mb-2">
            <PlusCircle className="w-3.5 h-3.5" />
            Marketplace Publication
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Publish an Opportunity or Service
          </h1>
          <p className="text-zinc-300 text-xs sm:text-sm mt-1">
            Connect directly with verified local businesses and creators across South Africa.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-10 space-y-6">
          {/* Post Type Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPostType('project')}
              className={`p-3.5 rounded-xl border text-left text-xs font-bold transition-all ${
                postType === 'project'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500'
                  : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700'
              }`}
            >
              Post a Client Project Brief
              <span className="block font-normal text-slate-500 dark:text-zinc-400 mt-0.5">I want to hire talent</span>
            </button>
            <button
              type="button"
              onClick={() => setPostType('service')}
              className={`p-3.5 rounded-xl border text-left text-xs font-bold transition-all ${
                postType === 'service'
                  ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500'
                  : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700'
              }`}
            >
              Offer a Specialized Service
              <span className="block font-normal text-slate-500 dark:text-zinc-400 mt-0.5">I am offering my skills</span>
            </button>
          </div>

          <div>
            <label htmlFor="postTitle" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
              Listing Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="postTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Modern Logo & Social Media Kit for Coffee Shop"
              className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 ${
                errors.title ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
              }`}
            />
            {errors.title && <p className="text-xs text-rose-500 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="postCat" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                Sector Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="postCat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="creative">Creative & Media</option>
                <option value="digital">Digital & Tech</option>
                <option value="education">Education & Tutoring</option>
                <option value="local">Local Artisans & Services</option>
                <option value="business">Business Support & Admin</option>
              </select>
            </div>

            <div>
              <label htmlFor="postBudget" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                Budget (ZAR) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">R</span>
                <input
                  id="postBudget"
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="3500"
                  className={`w-full pl-8 pr-4 py-2.5 rounded-xl border text-sm outline-none bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 ${
                    errors.budget ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                  }`}
                />
              </div>
              {errors.budget && <p className="text-xs text-rose-500 mt-1">{errors.budget}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="postLocation" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                City / Region <span className="text-rose-500">*</span>
              </label>
              <input
                id="postLocation"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Rosebank, Johannesburg"
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 ${
                  errors.location ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                }`}
              />
              {errors.location && <p className="text-xs text-rose-500 mt-1">{errors.location}</p>}
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={isRemote}
                  onChange={(e) => setIsRemote(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700"
                />
                <span>Remote / Online completion eligible</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="postDesc" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
              Project Brief & Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="postDesc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem, objectives, and what a successful delivery looks like..."
              className={`w-full p-4 rounded-xl border text-sm outline-none bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 ${
                errors.description ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
              }`}
            />
            {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description}</p>}
          </div>

          <div>
            <label htmlFor="postDeliverables" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
              Key Deliverables (separated by commas)
            </label>
            <input
              id="postDeliverables"
              type="text"
              value={deliverables}
              onChange={(e) => setDeliverables(e.target.value)}
              placeholder="e.g. Vector Logo, Brand Guide, 8 Social Media Templates"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Safety & Compliance Confirmation */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-0.5"
              />
              <span className="leading-snug">
                I certify that this listing does not contain dangerous, exploitative, scam-related, or age-inappropriate work, adhering to Section 8 Safety-First platform guidelines.
              </span>
            </label>
            {errors.consent && <p className="text-xs text-rose-500 mt-1">{errors.consent}</p>}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
            >
              Cancel & Return
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Publishing...' : 'Publish Listing Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
