// ============================================================================
// OVX SECURE AUTHENTICATION CONTEXT & RBAC ENFORCEMENT
// 1. Persistent Session Management (LocalStorage / Auto Refresh Tokens)
// 2. Dual-Role Integrity (auth.users.app_metadata & public.profiles)
// 3. Strict RBAC Routing: Non-admins blocked from /admin
// 4. Instant Threat Lockout: Banned / Suspended account detection
// ============================================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole, Page } from '../types';
import {
  supabase,
  dbService,
  isLiveSupabaseConfigured,
  isAuthorizedAdmin,
  verifyServerAdminAuthorization,
} from '../services/supabase';
import { logAuditEvent } from '../services/auditLogger';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isVerifiedAdmin: boolean;
  isDriver: boolean;
  isBanned: boolean;
  login: (profile: UserProfile) => void;
  logout: () => Promise<void>;
  updateRole: (newRole: UserRole) => void;
  banAccount: (reason: string) => void;
  checkRouteAccess: (targetPage: Page) => boolean;
  verifyAdminAccess: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode; onNavigate?: (page: Page) => void }> = ({
  children,
  onNavigate,
}) => {
  const [user, setUser] = useState<UserProfile | null>(() => dbService.getActiveUser());
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);

  // Validate server-side cryptographic credentials whenever active user session changes
  useEffect(() => {
    let isMounted = true;

    async function evaluateAdminAuthorization() {
      if (!user || user.role !== 'admin') {
        if (isMounted) setIsVerifiedAdmin(false);
        return;
      }

      const check = await verifyServerAdminAuthorization(user);
      if (isMounted) {
        setIsVerifiedAdmin(check.isAuthorized);
      }
    }

    evaluateAdminAuthorization();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Listen to Supabase Auth state changes if live credentials are active
  useEffect(() => {
    if (!isLiveSupabaseConfigured) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        // Enforce dual-role synchronization from app_metadata and profiles
        const metaRole = (session.user.app_metadata?.role as UserRole) || 'rider';
        const profiles = dbService.getProfiles();
        let profile = profiles.find((p) => p.id === session.user.id);

        if (!profile) {
          profile = {
            id: session.user.id,
            email: session.user.email || 'user@ovx.co.za',
            fullName: session.user.user_metadata?.full_name || 'Verified User',
            role: metaRole,
            plusMember: false,
          };
        }

        setUser(profile);
        dbService.setActiveUser(profile);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setIsVerifiedAdmin(false);
        dbService.clearActiveUser();
      }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const login = (newProfile: UserProfile) => {
    setUser(newProfile);
    dbService.setActiveUser(newProfile);
    logAuditEvent('LOGIN', {
      userId: newProfile.id,
      userEmail: newProfile.email,
      role: newProfile.role,
      action: 'USER_LOGIN_SUCCESS',
    });
  };

  const logout = async () => {
    try {
      if (isLiveSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch {
      // ignore
    }

    if (user) {
      logAuditEvent('LOGOUT', {
        userId: user.id,
        userEmail: user.email,
        action: 'USER_LOGOUT',
      });
    }

    dbService.clearActiveUser();
    setUser(null);
    setIsVerifiedAdmin(false);

    if (onNavigate) {
      onNavigate('home');
    }
  };

  const updateRole = (newRole: UserRole) => {
    if (!user) return;
    const updated = dbService.updateProfileRole(user.id, newRole);
    if (updated) {
      setUser(updated);
      dbService.setActiveUser(updated);
      logAuditEvent('ROLE_UPDATED', {
        userId: user.id,
        userEmail: user.email,
        newRole,
      });
    }
  };

  const banAccount = (reason: string) => {
    if (!user) return;
    dbService.banUser(user.id, reason);
    const updated = { ...user, isBanned: true, accountStatus: 'suspended' as const };
    setUser(updated);
    dbService.setActiveUser(updated);
  };

  const verifyAdminAccess = async (): Promise<boolean> => {
    const result = await verifyServerAdminAuthorization(user);
    setIsVerifiedAdmin(result.isAuthorized);
    return result.isAuthorized;
  };

  const checkRouteAccess = (targetPage: Page): boolean => {
    if (targetPage === 'admin') {
      const isAuthorizedLocally = Boolean(user?.role === 'admin' && isAuthorizedAdmin(user));
      if (!isAuthorizedLocally && !isVerifiedAdmin) {
        logAuditEvent('ACCESS_DENIED', {
          attemptedRoute: '/admin',
          userId: user?.id,
          userEmail: user?.email,
          role: user?.role,
          reason: 'RBAC_SECURITY_VIOLATION_NOT_AUTHORIZED_ADMIN',
        });
        return false;
      }
    }
    return true;
  };

  const isAuthenticated = Boolean(user && user.id);
  const role = user?.role || 'rider';
  const isAdmin = Boolean(isVerifiedAdmin || (user?.role === 'admin' && isAuthorizedAdmin(user)));
  const isDriver = user?.role === 'driver';
  const isBanned = Boolean(user?.isBanned || user?.accountStatus === 'suspended');

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isAdmin,
        isVerifiedAdmin,
        isDriver,
        isBanned,
        login,
        logout,
        updateRole,
        banAccount,
        checkRouteAccess,
        verifyAdminAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
