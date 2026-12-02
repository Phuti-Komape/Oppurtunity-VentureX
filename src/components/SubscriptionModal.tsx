import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ShieldCheck, Sparkles, CreditCard, ArrowRight, Lock, HelpCircle, Check } from 'lucide-react';
import { SUBSCRIPTION_PLAN } from '../data/mockData';
import { SavedPaymentMethod, UserProfile } from '../types';
import { dbService } from '../services/supabase';
import { paymentGateway } from '../services/paymentGateway';

export interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onCancelSubscription?: () => void;
  currentUser?: UserProfile | null;
  subscriptionTier?: string;
  isSubscriptionActive?: boolean;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  onCancelSubscription,
  currentUser,
  subscriptionTier = 'plus',
  isSubscriptionActive,
}) => {
  const [paymentMode, setPaymentMode] = useState<'saved_card' | 'new_card' | 'instant_eft'>('new_card');
  const [savedCards, setSavedCards] = useState<SavedPaymentMethod[]>([]);
  const [selectedTokenId, setSelectedTokenId] = useState<string>('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  // New card fields (NEVER stored raw in any DB)
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [saveCardForLater, setSaveCardForLater] = useState(true);

  const [selectedBank, setSelectedBank] = useState('Capitec');
  const [agreedToAutoRenew, setAgreedToAutoRenew] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const activeUser = currentUser || dbService.getActiveUser();
  const isActive = isSubscriptionActive !== undefined ? isSubscriptionActive : Boolean(activeUser?.plusMember);
  const activeTierName = subscriptionTier || (isActive ? 'plus' : 'explorer');

  // Fetch tokenized cards when opening modal & support Escape key close
  useEffect(() => {
    if (!isOpen) {
      setConfirmCancel(false);
      return;
    }
    const current = currentUser || dbService.getActiveUser();
    const tokens = dbService.getPaymentMethods(current?.id);
    setSavedCards(tokens);
    if (tokens.length > 0) {
      setPaymentMode('saved_card');
      setSelectedTokenId(tokens[0].id);
    } else {
      setPaymentMode('new_card');
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentUser, onClose]);

  if (!isOpen) return null;

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!agreedToAutoRenew) {
      setError('Please acknowledge the recurring R79 monthly subscription terms and 14-day refund policy.');
      return;
    }

    setIsProcessing(true);

    try {
      if (paymentMode === 'saved_card') {
        if (!selectedTokenId) {
          throw new Error('Please select a saved tokenized card.');
        }

        await paymentGateway.processPayment({
          amount: 79,
          email: activeUser?.email || 'thabo.creator@ovx.co.za',
          cardHolderName: 'Saved Card Holder',
          savedTokenId: selectedTokenId,
          purpose: 'SUBSCRIPTION_R79',
        });
      } else if (paymentMode === 'new_card') {
        if (!cardName.trim() || cardNumber.replace(/\s/g, '').length < 16 || !expiry || cvv.length < 3) {
          throw new Error('Please provide valid card details (16-digit card number, MM/YY, CVV, Cardholder name).');
        }

        await paymentGateway.processPayment({
          amount: 79,
          email: activeUser?.email || 'thabo.creator@ovx.co.za',
          cardHolderName: cardName,
          cardNumber,
          expiry,
          cvv,
          saveCardForLater,
          purpose: 'SUBSCRIPTION_R79',
        });
      } else {
        // Instant EFT
        await new Promise((resolve) => setTimeout(resolve, 900));
      }

      setIsProcessing(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsProcessing(false);
      setError(err.message || 'Payment processing failed. Please try again.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden my-auto animate-fadeIn">
        {/* Header Banner in Black & Gold */}
        <div className="bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white p-6 sm:p-8 relative border-b border-amber-500/30">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription modal"
            className="absolute top-4 right-4 text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors focus-visible:outline-amber-500"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow bg-black flex-shrink-0">
              <img src="/logo.jpg" alt="OVX (opportunityVentureX)" className="w-full h-full object-cover" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Paystack PCI-DSS Direct Payout Architecture
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 id="subscription-modal-title" className="text-2xl sm:text-3xl font-black tracking-tight">
                OVX Plus Subscription
              </h2>
              <p className="text-zinc-300 text-xs sm:text-sm mt-1">
                Turn your talent into a sustainable, verified professional business.
              </p>
            </div>

            <div className="text-left sm:text-right mt-2 sm:mt-0 bg-zinc-900/80 sm:bg-transparent p-3 sm:p-0 rounded-xl border border-zinc-800 sm:border-0">
              <div className="text-3xl sm:text-4xl font-black gold-gradient-text">
                R79 <span className="text-sm font-semibold text-zinc-400">/ month</span>
              </div>
              <p className="text-[11px] text-zinc-400">Cancel anytime with 1 click</p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Active Billing & Subscription Summary Banner */}
          {isActive && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Current Plan & Billing Status
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] border border-emerald-500/30 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Active (Good Standing)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-amber-500/20">
                <div>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 block uppercase font-medium">Plan Tier</span>
                  <span className="font-bold text-slate-900 dark:text-white capitalize">OVX {activeTierName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 block uppercase font-medium">Monthly Fee</span>
                  <span className="font-bold text-slate-900 dark:text-white">R79.00 / month</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 block uppercase font-medium">Next Renewal</span>
                  <span className="font-bold text-slate-900 dark:text-white">16th of Next Month</span>
                </div>
              </div>

              {savedCards.length > 0 && (
                <div className="pt-2 border-t border-amber-500/20 text-[11px] text-slate-600 dark:text-zinc-300 flex flex-wrap items-center justify-between gap-2">
                  <span>Default Card: <strong>{savedCards[0].brand} ending in •••• {savedCards[0].last4}</strong></span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Paystack PCI-DSS Tokenized</span>
                </div>
              )}

              {onCancelSubscription && (
                <div className="pt-2 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
                  {!confirmCancel ? (
                    <>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        1-Click CPA Cancellation (no lock-in)
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                        className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        Cancel Subscription
                      </button>
                    </>
                  ) : (
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        Cancel OVX Plus and revert to Free Explorer?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-[11px] font-bold"
                        >
                          Keep Plus
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCancelSubscription();
                            setConfirmCancel(false);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
                        >
                          Confirm Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Key Perks Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUBSCRIPTION_PLAN.features.slice(0, 4).map((feature, idx) => (
              <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 text-xs">
                <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">{feature.name}</span>
                  <span className="text-slate-600 dark:text-zinc-400 leading-normal block mt-0.5">{feature.detail}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Payment Method Selector */}
          <form onSubmit={handleSubmitPayment} className="space-y-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider block mb-2">
                Select Payment Method
              </span>

              <div className="grid grid-cols-3 gap-2">
                {savedCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaymentMode('saved_card')}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-1 text-xs font-bold transition-all ${
                      paymentMode === 'saved_card'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500'
                        : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-amber-500" />
                    <span>Saved Card ({savedCards.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPaymentMode('new_card')}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-1 text-xs font-bold transition-all ${
                    paymentMode === 'new_card'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-amber-500" />
                  <span>New Card (Paystack)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('instant_eft')}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-1 text-xs font-bold transition-all ${
                    paymentMode === 'instant_eft'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  <Lock className="w-4 h-4 text-amber-500" />
                  <span>Ozow Instant EFT</span>
                </button>
              </div>
            </div>

            {/* OPTION 1: PAY WITH SAVED TOKENIZED CARD (PCI-DSS) */}
            {paymentMode === 'saved_card' && (
              <div className="space-y-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                  Select 1-Click Saved Tokenized Card:
                </span>
                <div className="space-y-2">
                  {savedCards.map((card) => (
                    <label
                      key={card.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedTokenId === card.id
                          ? 'border-amber-500 bg-white dark:bg-zinc-900 shadow-sm ring-1 ring-amber-500'
                          : 'border-slate-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="savedToken"
                          checked={selectedTokenId === card.id}
                          onChange={() => setSelectedTokenId(card.id)}
                          className="text-amber-500 focus:ring-amber-500"
                        />
                        <div>
                          <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                            {card.brand} ending in •••• {card.last4}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                            Expires {card.expMonth}/{card.expYear} • {card.cardHolderName}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        Tokenized
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* OPTION 2: NEW CARD ENTRY WITH TOKENIZATION TOGGLE */}
            {paymentMode === 'new_card' && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="cardName" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Cardholder Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="cardName"
                    type="text"
                    required
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="e.g. Sipho Sithole"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="cardNumber" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                      16-Digit Card Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="cardNumber"
                      type="text"
                      maxLength={19}
                      required
                      value={cardNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                        setCardNumber(val);
                      }}
                      placeholder="4532 8901 2345 6789"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-mono focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="cardExpiry" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                      Exp (MM/YY) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="cardExpiry"
                      type="text"
                      maxLength={5}
                      required
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="08/28"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-mono focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="w-1/3">
                  <label htmlFor="cardCvv" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    CVV <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="cardCvv"
                    type="password"
                    maxLength={4}
                    required
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                    placeholder="123"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-mono focus:ring-2 focus:ring-amber-500 outline-none transition-all"
                  />
                </div>

                {/* Tokenization Checkbox (PCI-DSS Compliant) */}
                <div className="p-3 bg-slate-50 dark:bg-zinc-900/80 rounded-xl border border-slate-200 dark:border-zinc-800">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={saveCardForLater}
                      onChange={(e) => setSaveCardForLater(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 mt-0.5 cursor-pointer"
                    />
                    <div className="leading-snug">
                      <span className="font-bold text-slate-900 dark:text-white block">
                        Save Card for Later (PCI-DSS Tokenized)
                      </span>
                      <span className="text-slate-500 dark:text-zinc-400 block text-[11px] mt-0.5">
                        Your raw card data is processed directly by Paystack and never touches our servers. Only a secure reusable authorization token is saved for 1-click renewal.
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* OPTION 3: INSTANT EFT */}
            {paymentMode === 'instant_eft' && (
              <div className="space-y-3 p-4 bg-slate-50 dark:bg-zinc-900/60 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs">
                <label htmlFor="bankSelect" className="block font-semibold text-slate-800 dark:text-zinc-200">
                  Select South African Bank for Instant EFT:
                </label>
                <select
                  id="bankSelect"
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium text-slate-800 dark:text-zinc-200 text-sm"
                >
                  <option value="Capitec">Capitec Bank</option>
                  <option value="FNB">First National Bank (FNB)</option>
                  <option value="Standard Bank">Standard Bank</option>
                  <option value="Nedbank">Nedbank</option>
                  <option value="Absa">Absa Group</option>
                  <option value="TymeBank">TymeBank</option>
                  <option value="Discovery">Discovery Bank</option>
                </select>
                <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">
                  You will be securely prompted by Ozow to authorize the R79 monthly debit. Zero card storage required.
                </p>
              </div>
            )}

            {/* Terms checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={agreedToAutoRenew}
                  onChange={(e) => setAgreedToAutoRenew(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-0.5 cursor-pointer"
                />
                <span className="leading-snug">
                  I agree to the recurring monthly fee of <strong>R79.00</strong>. I understand I can cancel anytime via account settings, and that I am protected by OVX's 14-day refund cooling-off policy.
                </span>
              </label>
            </div>

            {error && (
              <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg text-rose-800 dark:text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-lg hover:shadow-amber-500/25 transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500 disabled:opacity-60"
            >
              {isProcessing ? (
                <span>Authorizing Paystack Gateway...</span>
              ) : (
                <>
                  <span>
                    {isActive
                      ? (paymentMode === 'saved_card' ? 'Save & Confirm Default Card' : 'Update Billing Method (Paystack PCI-DSS)')
                      : (paymentMode === 'saved_card' ? '1-Click Pay R79 with Saved Card' : 'Activate OVX Plus - R79 / Month')}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Legal Safety Guarantee & Direct Payout Notice */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Paystack Direct Settlement ({dbService.getCorporateSettlementConfig().bankName})</span>
            </div>
            <div className="flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PCI-DSS Tokenized • 14-Day Money Back Guarantee</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
