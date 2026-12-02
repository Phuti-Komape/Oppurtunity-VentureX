import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  Briefcase, 
  Users, 
  ArrowRight, 
  X
} from 'lucide-react';
import { Page, Opportunity, UserProfile } from '../types';
import { MOCK_CREATORS, CATEGORIES_DATA } from '../data/mockData';
import { dbService } from '../services/supabase';
import { sanitizePlainText } from '../services/sanitizer';

interface MarketplacePageProps {
  onNavigate: (page: Page) => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  onOpenSubscription: () => void;
  initialCategory?: string;
  currentUser?: UserProfile | null;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({
  onNavigate,
  onShowToast,
  onOpenSubscription,
  initialCategory,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'opportunities' | 'creators'>('opportunities');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState('');

  // Persistent opportunities state sourced from dbService / Supabase
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => dbService.getOpportunities());

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Synchronize marketplace feed when new opportunities are published
  useEffect(() => {
    setOpportunities(dbService.getOpportunities());

    const handleNewOpportunity = () => {
      setOpportunities(dbService.getOpportunities());
    };

    window.addEventListener('ovx_opportunity_created', handleNewOpportunity);
    return () => {
      window.removeEventListener('ovx_opportunity_created', handleNewOpportunity);
    };
  }, []);
  
  // Proposal modal state
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [proposalBid, setProposalBid] = useState('');
  const [proposalPitch, setProposalPitch] = useState('');
  const [proposalSubmitting, setProposalSubmitting] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const [submittedOppIds, setSubmittedOppIds] = useState<string[]>([]);

  // Load user's already-submitted proposals so Applied badges stay synchronized
  useEffect(() => {
    const active = currentUser || dbService.getActiveUser();
    if (active) {
      const existing = dbService.getProposals(undefined, active.id);
      setSubmittedOppIds(existing.map((p) => p.opportunity_id));
    } else {
      setSubmittedOppIds([]);
    }
  }, [currentUser?.id, opportunities.length]);

  // Close proposal modal on Escape key
  useEffect(() => {
    if (!selectedOpp) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedOpp(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedOpp]);

  // Filter persistent opportunities
  const filteredOpportunities = opportunities.filter((opp) => {
    const matchesCat = selectedCategory === 'all' || opp.category === selectedCategory;
    const matchesQuery = 
      opp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opp.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (opp.requiredSkills && opp.requiredSkills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())));
    return matchesCat && matchesQuery;
  });

  // Filter creators
  const filteredCreators = MOCK_CREATORS.filter((c) => {
    const matchesCat = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesQuery = 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.roleTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesQuery;
  });

  const handleOpenProposal = (opp: Opportunity) => {
    const activeUser = currentUser || dbService.getActiveUser();
    if (!activeUser) {
      onShowToast('info', 'Sign In Required', 'Please sign in to submit a verified proposal to this client.');
      onNavigate('login');
      return;
    }
    if (activeUser.isBanned || activeUser.accountStatus === 'suspended') {
      onShowToast('error', 'Account Suspended', 'Suspended accounts cannot submit marketplace proposals.');
      return;
    }
    setSelectedOpp(opp);
    setProposalBid(opp.budget.toString());
    setProposalPitch('');
    setProposalError('');
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpp) return;

    const activeUser = currentUser || dbService.getActiveUser();
    if (!activeUser) {
      setProposalError('You must be signed in to submit a proposal.');
      return;
    }

    const cleanPitch = sanitizePlainText(proposalPitch);
    if (!proposalBid || Number(proposalBid) <= 0) {
      setProposalError('Please enter a valid proposal quote in ZAR.');
      return;
    }
    if (!cleanPitch || cleanPitch.length < 25) {
      setProposalError('Please provide a brief proposal introduction describing your approach (at least 25 characters).');
      return;
    }

    setProposalSubmitting(true);
    setProposalError('');

    // Persist proposal to database layer with duplicate submission protection
    const result = dbService.createProposal({
      opportunity_id: selectedOpp.id,
      opportunity_title: selectedOpp.title,
      freelancer_id: activeUser.id,
      freelancer_name: activeUser.fullName,
      bid_amount: Number(proposalBid),
      pitch_notes: cleanPitch,
      status: 'submitted',
    });

    if (!result.success) {
      setProposalSubmitting(false);
      setProposalError(
        result.message || 'You have already submitted a proposal for this opportunity. Duplicate submissions are prevented.'
      );
      return;
    }

    setProposalSubmitting(false);
    // Refresh opportunities state and submitted IDs immediately
    setOpportunities(dbService.getOpportunities());
    setSubmittedOppIds((prev) => Array.from(new Set([...prev, selectedOpp.id])));
    onShowToast(
      'success',
      'Proposal Submitted Successfully',
      `Your bid of R${proposalBid} for "${selectedOpp?.title}" has been transmitted to ${selectedOpp?.clientName}.`
    );
    setSelectedOpp(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header & Controls */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              Marketplace Opportunities & Talent
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1">
              Browse legitimate client projects or find verified South African creators and artisans.
            </p>
          </div>

          {/* Tab switcher */}
          <div className="inline-flex p-1 bg-slate-100 dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('opportunities')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'opportunities'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                Client Projects ({filteredOpportunities.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('creators')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'creators'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Verified Talent ({filteredCreators.length})
              </span>
            </button>
          </div>
        </div>

        {/* Search Bar & Category Filter Bar */}
        <div className="flex flex-col lg:flex-row gap-3 pt-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keywords, required skills (e.g. Figma, React, Math, Xero)..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                  : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
              }`}
            >
              All Sectors
            </button>
            {CATEGORIES_DATA.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* R79 Monthly Subscription Callout Banner in Black & Gold */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white border-2 border-amber-500/40 gold-border-glow flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <span className="font-bold text-sm text-white block">
              Want to keep 95% of your earnings on these projects?
            </span>
            <span className="text-zinc-300">
              OVX Plus members pay only a 5% transaction commission (down from 12%) for only R79 / month.
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSubscription}
          className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow transition-all whitespace-nowrap"
        >
          Join Plus for R79/mo
        </button>
      </div>

      {/* TAB 1: OPPORTUNITIES LIST */}
      {activeTab === 'opportunities' && (
        <div className="space-y-4">
          {filteredOpportunities.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#121215] rounded-3xl border border-slate-200 dark:border-zinc-800 space-y-3">
              <p className="text-slate-600 dark:text-zinc-400 font-medium text-base">No open projects match your current filters.</p>
              <button
                type="button"
                onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                className="text-amber-600 dark:text-amber-400 underline text-xs font-bold"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="p-6 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800/80 hover:border-amber-500/50 shadow-sm hover:shadow transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-bold border border-amber-500/30 uppercase tracking-wide">
                        {opp.category}
                      </span>
                      {opp.isRemote && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[11px] font-medium">
                          Remote Friendly
                        </span>
                      )}
                      <span className="text-xs text-slate-400 dark:text-zinc-500">Posted {opp.postedDate}</span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                      {opp.title}
                    </h2>

                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">{opp.clientName}</span>
                      {opp.clientVerified && (
                        <span className="inline-flex items-center text-amber-600 dark:text-amber-400 text-[11px] gap-0.5 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified Client
                        </span>
                      )}
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {opp.clientLocation}
                      </span>
                    </div>
                  </div>

                  <div className="sm:text-right bg-slate-50 dark:bg-zinc-900/60 sm:bg-transparent p-3 sm:p-0 rounded-xl flex-shrink-0">
                    <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                      R{opp.budget.toLocaleString()}
                    </div>
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      {opp.paymentType === 'fixed' ? 'Fixed Scope Budget' : 'Per Hour'}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  {opp.description}
                </p>

                {/* Deliverables Checklist */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-100 dark:border-zinc-800 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 block">
                    Expected Deliverables:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-zinc-300">
                    {opp.deliverables.map((del, dIdx) => (
                      <div key={dIdx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                        <span>{del}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <div className="flex flex-wrap gap-1.5">
                    {opp.requiredSkills.map((skill, sIdx) => (
                      <span key={sIdx} className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                      {opp.applicantCount} {opp.applicantCount === 1 ? 'proposal' : 'proposals'}
                    </span>
                    {submittedOppIds.includes(opp.id) ? (
                      <span className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Proposal Submitted</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenProposal(opp)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow transition-all flex items-center justify-center gap-1.5 focus-visible:outline-amber-500"
                      >
                        <span>Submit Proposal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: VERIFIED TALENT LIST */}
      {activeTab === 'creators' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCreators.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-white dark:bg-[#121215] rounded-3xl border border-slate-200 dark:border-zinc-800 space-y-3">
              <p className="text-slate-600 dark:text-zinc-400 font-medium text-base">No creators match your current search.</p>
              <button
                type="button"
                onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                className="text-amber-600 dark:text-amber-400 underline text-xs font-bold"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredCreators.map((creator) => (
              <div
                key={creator.id}
                className="p-6 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800/80 hover:border-amber-500/50 shadow-sm hover:shadow transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-amber-500/40 text-amber-400 font-black flex items-center justify-center text-sm shadow">
                        {creator.avatarInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-900 dark:text-white text-base">{creator.name}</span>
                          {creator.verified && (
                            <span title="Identity & Skills Verified">
                              <ShieldCheck className="w-4 h-4 text-amber-500" aria-label="Identity & Skills Verified" />
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 dark:text-zinc-400">{creator.city}, {creator.province}</span>
                      </div>
                    </div>

                    {creator.plusMember && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black border border-amber-500/30">
                        PLUS
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 mb-4">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block">{creator.roleTitle}</span>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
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
                  <button
                    type="button"
                    onClick={() => {
                      const activeUser = currentUser || dbService.getActiveUser();
                      if (!activeUser) {
                        onShowToast('info', 'Sign In Required', 'Please sign in to hire a verified OVX creator.');
                        onNavigate('login');
                        return;
                      }
                      onShowToast(
                        'info',
                        `Start Brief for ${creator.name}`,
                        `Create a scoped project brief to invite ${creator.name} (${creator.roleTitle}) via escrow.`
                      );
                      onNavigate('post');
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-800 hover:bg-amber-500 hover:text-slate-950 text-white font-bold transition-colors"
                  >
                    Hire R{creator.hourlyRate}/hr
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* PROPOSAL SUBMISSION MODAL */}
      {selectedOpp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proposal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
        >
          <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-zinc-800 animate-fadeIn max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">Submit Official Bid</span>
                <h2 id="proposal-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedOpp.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProposal} className="py-4 space-y-4 text-sm">
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/60 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs flex items-center justify-between">
                <span className="text-slate-600 dark:text-zinc-400">Client's Indicated Budget:</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">R{selectedOpp.budget.toLocaleString()}</span>
              </div>

              <div>
                <label htmlFor="proposalBid" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Your Proposed Project Fee (ZAR) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">R</span>
                  <input
                    id="proposalBid"
                    type="number"
                    required
                    value={proposalBid}
                    onChange={(e) => setProposalBid(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proposalPitch" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Proposal Pitch & Delivery Plan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="proposalPitch"
                  rows={4}
                  required
                  value={proposalPitch}
                  onChange={(e) => setProposalPitch(e.target.value)}
                  placeholder="Explain how your background and skills will successfully deliver the required deliverables..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              {proposalError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg text-rose-800 dark:text-rose-300 text-xs font-medium">
                  {proposalError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setSelectedOpp(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={proposalSubmitting}
                  className="px-5 py-2.5 text-xs font-black rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow transition-all disabled:opacity-50"
                >
                  {proposalSubmitting ? 'Submitting Proposal...' : 'Transmit Proposal to Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
