import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Page, UserProfile } from '../types';
import { dbService, supabase, isLiveSupabaseConfigured } from '../services/supabase';

interface LoginPageProps {
  onNavigate: (page: Page) => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  activeUser?: UserProfile | null;
  onLogin?: (profile: UserProfile) => void;
  onLogout?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ 
  onNavigate, 
  onShowToast, 
  activeUser, 
  onLogin,
  onLogout 
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const executeSignIn = (targetProfile: UserProfile) => {
    if (targetProfile.isBanned || targetProfile.accountStatus === 'suspended') {
      setError('Account Suspended: This account has been suspended due to a security policy violation. Contact compliance@ovx.co.za for review.');
      return;
    }

    dbService.setActiveUser(targetProfile);
    if (onLogin) {
      onLogin(targetProfile);
    } else {
      const roleTag = targetProfile.role === 'admin'
        ? `${targetProfile.adminTitle || 'Administrator'}`
        : targetProfile.role.toUpperCase();
      onShowToast('success', 'Signed In Successfully', `Welcome back, ${targetProfile.fullName}! (${roleTag})`);
    }
    onNavigate(targetProfile.role === 'admin' ? 'admin' : 'dashboard');
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your registered email address first to receive a password reset link.');
      return;
    }
    setError('');
    if (isLiveSupabaseConfigured) {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/`,
      });
      if (resetError) {
        onShowToast('error', 'Reset Request Failed', resetError.message);
        return;
      }
    }
    onShowToast('info', 'Password Reset Dispatched', `If an account exists for ${cleanEmail}, recovery instructions have been sent.`);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your registered email address and password.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    // STRICT 2-ADMIN POLICY: Check if user is attempting to claim admin
    const attemptsAdmin = cleanEmail.includes('admin') || cleanEmail.includes('komape') || cleanEmail.includes('ramulai');
    const isPhuti = cleanEmail === 'phuti.komape@ovx.co.za' || cleanEmail === 'phuti@ovx.co.za';
    const isMpho = cleanEmail === 'mpho.ramulai@ovx.co.za' || cleanEmail === 'mpho.ceo@ovx.co.za';

    if (attemptsAdmin && !isPhuti && !isMpho) {
      setError('Unauthorized Admin Access: Administration privileges are strictly restricted to Phuti Komape (Lead Developer) and Mpho Ramulai (OVX CEO). Their logins are theirs only.');
      return;
    }

    setIsSubmitting(true);

    // LIVE SUPABASE AUTH MODE: Enforce real password verification against Supabase Auth
    if (isLiveSupabaseConfigured) {
      try {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (authError || !data.user) {
          setIsSubmitting(false);
          setError(authError?.message || 'Invalid email address or password.');
          return;
        }
        const profiles = dbService.getProfiles();
        const existing = profiles.find((p) => p.id === data.user.id || p.email.toLowerCase() === cleanEmail);
        const signedInProfile: UserProfile = existing || {
          id: data.user.id,
          email: data.user.email || cleanEmail,
          fullName: data.user.user_metadata?.full_name || 'Verified Member',
          role: (data.user.app_metadata?.role as UserProfile['role']) || 'creator',
          plusMember: false,
        };
        setIsSubmitting(false);
        executeSignIn(signedInProfile);
        return;
      } catch (err: any) {
        setIsSubmitting(false);
        setError(err.message || 'Authentication failed. Please try again.');
        return;
      }
    }

    // LOCAL PREVIEW FALLBACK MODE
    setTimeout(() => {
      setIsSubmitting(false);
      const profiles = dbService.getProfiles();

      let matched: UserProfile | undefined;

      if (isPhuti) {
        matched = profiles.find((p) => p.email.toLowerCase() === 'phuti.komape@ovx.co.za' || p.id === 'usr-admin-phuti');
      } else if (isMpho) {
        matched = profiles.find((p) => p.email.toLowerCase() === 'mpho.ramulai@ovx.co.za' || p.id === 'usr-admin-mpho');
      } else {
        matched = profiles.find((p) => p.email.toLowerCase() === cleanEmail);
      }

      if (!matched) {
        setError('No registered account found for that email address. Please register a new account or choose a preview persona below.');
        return;
      }

      executeSignIn(matched);
    }, 450);
  };

  const handleAdminLogin = (adminKey: 'phuti' | 'mpho') => {
    const profiles = dbService.getProfiles();
    const targetEmail = adminKey === 'phuti' ? 'phuti.komape@ovx.co.za' : 'mpho.ramulai@ovx.co.za';
    const targetId = adminKey === 'phuti' ? 'usr-admin-phuti' : 'usr-admin-mpho';
    const adminUser = profiles.find((p) => p.email.toLowerCase() === targetEmail || p.id === targetId) || {
      id: targetId,
      email: targetEmail,
      fullName: adminKey === 'phuti' ? 'Phuti Komape' : 'Mpho Ramulai',
      adminTitle: adminKey === 'phuti' ? 'Lead Developer' : 'OVX CEO',
      role: 'admin' as const,
      plusMember: true,
      phone: adminKey === 'phuti' ? '+27 11 555 0198' : '+27 11 555 0199',
    };
    executeSignIn(adminUser);
  };

  const handleOneClickDemo = (role: 'creator' | 'business' | 'driver') => {
    const profiles = dbService.getProfiles();
    const demoUser = profiles.find((p) => p.role === role) || {
      id: `usr-${role}-demo`,
      email: `${role}@ovx.co.za`,
      fullName: role === 'business' ? 'Kagiso Moroka' : role === 'driver' ? 'Mpho Khumalo' : 'Thabo Ndlovu',
      role,
      plusMember: true,
    };
    executeSignIn(demoUser);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-20">
      <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-xl overflow-hidden">
        {/* Header with Logo */}
        <div className="bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white p-6 sm:p-8 text-center space-y-3 border-b border-amber-500/30">
          <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow-lg mx-auto bg-black p-0.5">
            <img src="/logo.jpg" alt="OVX (opportunityVentureX) Logo" className="w-full h-full object-cover rounded-full" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">Sign In to OVX</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Access your verified profile, project proposals, and escrow payouts.
            </p>
          </div>
        </div>

        {/* Active Session Notice if already signed in */}
        {activeUser && (
          <div className="m-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-slate-900 dark:text-white">Active Session Detected:</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-300">
              You are currently logged in as <strong className="text-amber-600 dark:text-amber-400">{activeUser.fullName}</strong> ({activeUser.role.toUpperCase()}).
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(activeUser.role === 'admin' ? 'admin' : 'dashboard')}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-colors flex items-center gap-1.5"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-rose-500 hover:text-rose-500 font-bold text-xs transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="p-6 sm:p-8 space-y-5">
          {error && (
            <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold text-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="loginEmail" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
              Registered Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              id="loginEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.co.za"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="loginPassword" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200">
                Password <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-medium"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="loginPassword"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500 disabled:opacity-50"
          >
            <span>{isSubmitting ? 'Authenticating...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Persona Logins Section (Local Preview Mode Only - Hidden in Production Supabase) */}
          {!isLiveSupabaseConfigured && (
            <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 space-y-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block text-center mb-2">
                  Standard Preview Personas
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleOneClickDemo('creator')}
                    className="p-2 text-xs font-bold bg-slate-50 dark:bg-zinc-900 hover:bg-amber-500/10 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Creator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOneClickDemo('business')}
                    className="p-2 text-xs font-bold bg-slate-50 dark:bg-zinc-900 hover:bg-amber-500/10 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-600" />
                    <span>Hirer Client</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOneClickDemo('driver')}
                    className="p-2 text-xs font-bold bg-slate-50 dark:bg-zinc-900 hover:bg-amber-500/10 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    <span>Driver</span>
                  </button>
                </div>
              </div>

              {/* Exclusive Executive and Tech Admin Access (Local Preview Only) */}
              <div className="pt-2 border-t border-dashed border-slate-200 dark:border-zinc-800/80">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Authorized OVX Admins Only (Strict 2 Max)
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">Protected RBAC</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAdminLogin('phuti')}
                    className="p-2.5 text-left bg-gradient-to-br from-amber-500/10 via-zinc-900/60 to-zinc-900 border border-amber-500/30 hover:border-amber-500 rounded-xl transition-all group"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      <span className="text-xs font-black text-slate-900 dark:text-white group-hover:text-amber-400 transition-colors">
                        Phuti Komape
                      </span>
                    </div>
                    <span className="text-[10px] block font-semibold text-amber-600 dark:text-amber-400/90 uppercase tracking-wider">
                      Lead Developer
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono block truncate">
                      phuti.komape@ovx.co.za
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAdminLogin('mpho')}
                    className="p-2.5 text-left bg-gradient-to-br from-amber-500/10 via-zinc-900/60 to-zinc-900 border border-amber-500/30 hover:border-amber-500 rounded-xl transition-all group"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      <span className="text-xs font-black text-slate-900 dark:text-white group-hover:text-amber-400 transition-colors">
                        Mpho Ramulai
                      </span>
                    </div>
                    <span className="text-[10px] block font-semibold text-amber-600 dark:text-amber-400/90 uppercase tracking-wider">
                      OVX CEO
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono block truncate">
                      mpho.ramulai@ovx.co.za
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="text-center text-xs text-slate-600 dark:text-zinc-400 pt-2">
            Don't have an account yet?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="text-amber-600 dark:text-amber-400 font-bold underline"
            >
              Register for Free
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
