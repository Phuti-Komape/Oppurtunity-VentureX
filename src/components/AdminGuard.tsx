import React, { useEffect, useState } from 'react';
import { ShieldAlert, ArrowLeft, Lock, RefreshCw } from 'lucide-react';
import { UserProfile, Page } from '../types';
import { logAuditEvent } from '../services/auditLogger';
import { verifyServerAdminAuthorization } from '../services/supabase';

interface AdminGuardProps {
  activeUser: UserProfile | null;
  onNavigate: (page: Page) => void;
  children: React.ReactNode;
}

/**
 * Route guard component enforcing server-side Role-Based Access Control (RBAC).
 * Eliminates client-side localStorage spoofing by verifying cryptographic JWT claims and server state.
 * Only the 2 designated administrators (Phuti Komape & Mpho Ramulai) may access protected administrative views.
 */
export const AdminGuard: React.FC<AdminGuardProps> = ({ activeUser, onNavigate, children }) => {
  const [verifying, setVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function checkServerAuthorization() {
      setVerifying(true);
      setVerificationError(null);

      const result = await verifyServerAdminAuthorization(activeUser);

      if (!isMounted) return;

      if (result.isAuthorized) {
        setIsAuthorized(true);
        setVerifying(false);
      } else {
        setIsAuthorized(false);
        setVerificationError(result.error || 'Unauthorized administrator access attempt');
        setVerifying(false);

        // Security Audit Log: Record unauthorized access attempt
        logAuditEvent('ACCESS_DENIED', {
          attemptedRoute: '/admin',
          userId: activeUser?.id || 'anonymous',
          userEmail: activeUser?.email || 'unauthenticated',
          userRole: activeUser?.role || 'none',
          reason: 'SERVER_RBAC_AUTHORIZATION_FAILED',
          details: result.error,
          timestamp: new Date().toISOString(),
        });
      }
    }

    checkServerAuthorization();

    return () => {
      isMounted = false;
    };
  }, [activeUser]);

  // Loading state while performing server cryptographic verification
  if (verifying) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 mx-auto flex items-center justify-center shadow">
          <RefreshCw className="w-7 h-7 text-amber-500 animate-spin" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Verifying Cryptographic Credentials</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Validating server-side JWT claims and administrator identity with authority...
          </p>
        </div>
      </div>
    );
  }

  // Access Denied state
  if (!isAuthorized) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/10 border-2 border-rose-500/30 text-rose-500 mx-auto flex items-center justify-center font-black text-3xl shadow-sm">
          <Lock className="w-9 h-9 text-rose-500" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Server-Side RBAC Enforcement</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Administrative Access Denied
          </h1>
          <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed max-w-lg mx-auto">
            Administration privileges are strictly restricted to the 2 authorized platform administrators: <strong className="text-amber-500">Phuti Komape (Lead Developer)</strong> and <strong className="text-amber-500">Mpho Ramulai (OVX CEO)</strong>. Client-side state overrides are rejected by server cryptographic verification.
          </p>
          {verificationError && (
            <p className="text-xs text-rose-400 font-mono pt-1">
              Verification check: {verificationError}
            </p>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto">
          <span>This security event has been cryptographically recorded in the system audit logs in compliance with POPIA and ISO/IEC 27001 standards.</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Home</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow transition-all flex items-center justify-center gap-2"
          >
            <span>Sign In as Admin</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
