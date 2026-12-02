import React, { useState, useEffect } from 'react';
import { Page, ToastMessage, UserProfile, UserRole } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/Toast';
import { CookieBanner } from './components/CookieBanner';
import { SubscriptionModal } from './components/SubscriptionModal';
import { AdminGuard } from './components/AdminGuard';
import { dbService, isLiveSupabaseConfigured } from './services/supabase';
import { logAuditEvent } from './services/auditLogger';
import { AuthProvider } from './contexts/AuthContext';


// Pages
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { PathwaysPage } from './pages/PathwaysPage';
import { PricingPage } from './pages/PricingPage';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { PostPage } from './pages/PostPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { RefundPage } from './pages/RefundPage';
import { CookiePolicyPage } from './pages/CookiePolicyPage';
import { NotFoundPage } from './pages/NotFoundPage';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(() => dbService.getActiveUser());
  const [marketplaceCategory, setMarketplaceCategory] = useState<string>('all');

  const handleLogin = (user: UserProfile) => {
    dbService.setActiveUser(user);
    setActiveUser(user);
    logAuditEvent('LOGIN', {
      action: 'USER_LOGIN',
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    showToast(
      'success',
      `Welcome, ${user.fullName.split(' ')[0]}!`,
      `Signed in as ${user.role.toUpperCase()}`
    );
  };

  const handleLogout = () => {
    dbService.clearActiveUser();
    setActiveUser(null);
    navigateTo('home');
    showToast('info', 'Signed Out', 'You have been safely signed out of OVX.');
  };

  // Role switching helper strictly for non-admin local preview personas (disabled in live Supabase mode)
  const handleRoleChange = (newRole: UserRole) => {
    if (isLiveSupabaseConfigured) {
      showToast('error', 'Action Blocked', 'Role switching is disabled in production mode.');
      return;
    }

    if (newRole === 'admin') {
      logAuditEvent('ACCESS_DENIED', {
        action: 'ROLE_SWITCHER_ADMIN_ESCALATION_BLOCKED',
        userId: activeUser?.id || 'anonymous',
        email: activeUser?.email || 'unauthenticated',
      });
      showToast(
        'error',
        'Admin Authentication Required',
        'Please sign in through the Login page with authorized administrator credentials.'
      );
      return;
    }

    const profiles = dbService.getProfiles();
    const foundUser = profiles.find((p) => p.role === newRole);
    const targetUser: UserProfile = foundUser || {
      id: `usr-${newRole}-${Date.now().toString(36)}`,
      role: newRole,
      fullName:
        newRole === 'driver'
          ? 'Tebogo Dlamini (Driver)'
          : newRole === 'business'
          ? 'Kagiso Business Partner'
          : newRole === 'creator'
          ? 'Thabo Ndlovu (Creator)'
          : 'Lerato Motsepe (Rider)',
      email:
        newRole === 'driver'
          ? 'driver.tebogo@ovx.co.za'
          : `${newRole}@ovx.co.za`,
      phone: '+27 82 000 0000',
      city: newRole === 'creator' ? 'Rosebank' : 'Johannesburg',
      province: 'Gauteng',
      idNumberMasked: newRole === 'creator' ? '980101••••085' : '920514••••084',
      completedModules: newRole === 'creator' ? ['mod-1', 'mod-2', 'mod-3'] : [],
      subscriptionRenewsAt: '2026-10-16T00:00:00Z',
      plusMember: newRole === 'creator' || newRole === 'business',
      isBanned: false,
      accountStatus: 'active',
      isStudentVerified: true,
    };

    dbService.setActiveUser(targetUser);
    setActiveUser(targetUser);
    logAuditEvent('LOGIN', {
      action: 'ROLE_SWITCH',
      switchedTo: newRole,
      userId: targetUser.id,
      email: targetUser.email,
    });
    showToast(
      'info',
      `Switched Persona to ${newRole.toUpperCase()}`,
      `Active account: ${targetUser.fullName} (${targetUser.email})`
    );
  };

  // Theme state: dark (default, matching the logo) or light
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('ovx_theme') || localStorage.getItem('liftlink_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'dark'; // Match the sleek black & gold logo
  });

  useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('ovx_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Show dynamic toast notification
  const showToast = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navigateTo = (page: Page, category?: string) => {
    if (category) {
      setMarketplaceCategory(category);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dynamic document title and meta description updates
  useEffect(() => {
    const titles: Record<Page, string> = {
      home: 'OVX | Turn Potential into Opportunity | opportunityVentureX',
      marketplace: 'Explore Opportunities & Verified Talent | OVX',
      pathways: 'OVX PATH | Guided Learning & Development Roadmaps',
      pricing: 'OVX Plus | R79/Month Membership & Pricing',
      register: 'Register as Creator or Business Client | OVX',
      login: 'Sign In | OVX Marketplace',
      post: 'Publish a Project or Offer a Service | OVX',
      dashboard: 'Creator & Business Dashboard | OVX',
      admin: 'Admin Security & Operations Center | OVX',
      terms: 'Terms & Conditions of Service | OVX',
      privacy: 'Privacy Policy (POPIA Compliant) | OVX',
      refund: 'Refund & Cancellation Policy (CPA) | OVX',
      cookies: 'Cookie & Tracking Policy | OVX',
      notfound: '404 - Opportunity Not Found | OVX',
    };

    const descriptions: Record<Page, string> = {
      home: 'OVX (opportunityVentureX) connects skills, structured learning pathways, and verified marketplace opportunities for creative, digital, education, and local service providers. Join the pilot or unlock OVX Plus for R79/month.',
      marketplace: 'Discover open client briefs and verified creative, digital, and technical specialists across South Africa.',
      pathways: 'Explore step-by-step career development roadmaps, proposal templates, and client negotiation guides on OVX Path.',
      pricing: 'Compare the Free Explorer plan with OVX Plus at R79/month: 5% transaction commission, verified badge, and full roadmap access.',
      register: 'Join the vetted OVX community. Register as a creator or small business hiring partner under South African POPIA standards.',
      login: 'Sign in to access your verified profile, project proposals, and escrow payouts.',
      post: 'Submit a new client project brief or list your professional service offering.',
      dashboard: 'Manage your active projects, milestone escrow funds, and OVX Plus membership benefits.',
      admin: 'OVX enterprise administrative console: audit logs, RBAC access control, direct company payouts, and PCI-DSS token management.',
      terms: 'Read the official platform terms, safety requirements, and dispute arbitration rules for OVX Technologies.',
      privacy: 'Review our Protection of Personal Information Act (POPIA) compliance policy and data protection safeguards.',
      refund: 'Understand our statutory 14-day cooling-off period under the Consumer Protection Act and escrow refund terms.',
      cookies: 'Learn about our minimal cookie usage and privacy-by-design standards.',
      notfound: 'The requested page or opportunity listing could not be found.',
    };

    document.title = titles[currentPage] || 'OVX (opportunityVentureX)';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', descriptions[currentPage] || descriptions.home);
    }
  }, [currentPage]);

  return (
    <AuthProvider onNavigate={navigateTo}>
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 overflow-x-hidden antialiased selection:bg-amber-500 selection:text-slate-950 transition-colors duration-200">
        {/* Accessible Navbar with Theme Switcher, Official Logo, and RBAC Role Switcher */}
        <Navbar
          currentPage={currentPage}
          onNavigate={navigateTo}
          onOpenSubscription={() => setIsSubscriptionOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          activeUser={activeUser}
          onRoleChange={handleRoleChange}
          onLogout={handleLogout}
        />

        {/* Main Content Area with Landmark */}
        <main id="main-content" className="flex-1 focus:outline-none" tabIndex={-1}>
          {currentPage === 'home' && (
            <HomePage
              onNavigate={navigateTo}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
            />
          )}
          {currentPage === 'marketplace' && (
            <MarketplacePage
              onNavigate={navigateTo}
              onShowToast={showToast}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
              initialCategory={marketplaceCategory}
              currentUser={activeUser}
            />
          )}
          {currentPage === 'pathways' && (
            <PathwaysPage
              onNavigate={navigateTo}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
              onShowToast={showToast}
              currentUser={activeUser}
              onUserUpdated={(updatedUser) => setActiveUser(updatedUser)}
            />
          )}
          {currentPage === 'pricing' && (
            <PricingPage
              onNavigate={navigateTo}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
            />
          )}
          {currentPage === 'register' && (
            <RegisterPage
              onNavigate={navigateTo}
              onShowToast={showToast}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
              onRegisterSuccess={handleLogin}
            />
          )}
          {currentPage === 'login' && (
            <LoginPage
              onNavigate={navigateTo}
              onShowToast={showToast}
              activeUser={activeUser}
              onLogin={handleLogin}
              onLogout={handleLogout}
            />
          )}
          {currentPage === 'post' && (
            <PostPage
              onNavigate={navigateTo}
              onShowToast={showToast}
              currentUser={activeUser}
            />
          )}
          {currentPage === 'dashboard' && (
            <DashboardPage
              onNavigate={navigateTo}
              onOpenSubscription={() => setIsSubscriptionOpen(true)}
              onShowToast={showToast}
              currentUser={activeUser}
            />
          )}
          {currentPage === 'admin' && (
            <AdminGuard activeUser={activeUser} onNavigate={navigateTo}>
              <AdminDashboardPage onShowToast={showToast} activeUser={activeUser} />
            </AdminGuard>
          )}
          {currentPage === 'terms' && <TermsPage onNavigate={navigateTo} />}
          {currentPage === 'privacy' && <PrivacyPage onNavigate={navigateTo} />}
          {currentPage === 'refund' && <RefundPage onNavigate={navigateTo} />}
          {currentPage === 'cookies' && <CookiePolicyPage onNavigate={navigateTo} />}
          {currentPage === 'notfound' && <NotFoundPage onNavigate={navigateTo} />}
        </main>

        {/* Accessible Footer with Real Business Details & Tel/Mailto */}
        <Footer
          onNavigate={navigateTo}
          onOpenSubscription={() => setIsSubscriptionOpen(true)}
        />

        {/* R79 Monthly Subscription Modal in Black & Gold */}
        <SubscriptionModal
          isOpen={isSubscriptionOpen}
          onClose={() => setIsSubscriptionOpen(false)}
          currentUser={activeUser}
          subscriptionTier={activeUser?.plusMember ? 'plus' : 'explorer'}
          isSubscriptionActive={Boolean(activeUser?.plusMember)}
          onCancelSubscription={() => {
            if (!activeUser) return;
            const updated = dbService.cancelSubscription(activeUser.id) || {
              ...activeUser,
              plusMember: false,
              subscriptionRenewsAt: undefined,
            };
            dbService.setActiveUser(updated);
            setActiveUser(updated);
            logAuditEvent('PROFILE_UPDATE', {
              action: 'SUBSCRIPTION_CANCELLED',
              userId: activeUser.id,
              userEmail: activeUser.email,
            });
            showToast(
              'info',
              'OVX Plus Cancelled',
              'Your account has reverted to the Free Starter Explorer plan. No further monthly charges will occur.'
            );
          }}
          onSuccess={() => {
            const nextRenewal = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            const wasAlreadyPlus = Boolean(activeUser?.plusMember);
            if (activeUser) {
              const updatedUser: UserProfile =
                dbService.updateProfile(activeUser.id, {
                  plusMember: true,
                  subscriptionRenewsAt: nextRenewal,
                }) || { ...activeUser, plusMember: true, subscriptionRenewsAt: nextRenewal };
              dbService.setActiveUser(updatedUser);
              setActiveUser(updatedUser);
            }
            const settlement = dbService.getCorporateSettlementConfig();
            logAuditEvent('SUBSCRIPTION_CREATED', {
              plan: 'OVX_PLUS_R79',
              amount: 79.0,
              currency: 'ZAR',
              paymentMethod: 'PAYSTACK_TOKENIZED',
              settlementBank: `${settlement.bankName} ${settlement.accountNumberMasked}`,
              userId: activeUser?.id || 'guest',
              userEmail: activeUser?.email || 'guest@ovx.co.za',
            });
            showToast(
              'success',
              wasAlreadyPlus ? 'Billing Details Updated!' : 'OVX Plus Activated!',
              wasAlreadyPlus
                ? 'Your payment method has been securely tokenized and updated.'
                : 'Your R79/month subscription is active. Verified Creator badge & 5% fee unlocked.'
            );
          }}
        />

        {/* POPIA / Web Standards Cookie Banner */}
        <CookieBanner onNavigate={navigateTo} />

        {/* Toast Notification Stream */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </AuthProvider>
  );
};

