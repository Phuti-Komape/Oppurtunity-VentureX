import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, Sparkles, PlusCircle, User, ChevronRight, Sun, Moon, ShieldCheck, ChevronDown, Check, LogOut } from 'lucide-react';
import { UserProfile, UserRole, Page } from '../types';
import { isLiveSupabaseConfigured } from '../services/supabase';

interface NavbarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  onOpenSubscription: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  activeUser: UserProfile | null;
  onRoleChange: (role: UserRole) => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  onOpenSubscription,
  theme,
  onToggleTheme,
  activeUser,
  onRoleChange,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement | null>(null);

  // Close menus on escape key or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setRoleMenuOpen(false);
      }
    };
    const handleMouseDown = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Preview role switcher is disabled in live Supabase production mode and never allows self-elevation to admin
  const previewRoles: UserRole[] = ['creator', 'business', 'driver', 'rider'];
  const showPreviewRoleSwitcher = Boolean(activeUser && !isLiveSupabaseConfigured);

  const navLinks = [
    { label: 'Home', page: 'home' as Page },
    { label: 'Opportunities', page: 'marketplace' as Page },
    { label: 'OVX Path', page: 'pathways' as Page },
    { label: 'Pricing', page: 'pricing' as Page },
    ...(activeUser ? [{ label: 'Dashboard', page: 'dashboard' as Page }] : []),
    ...(activeUser?.role === 'admin' ? [{ label: 'Admin', page: 'admin' as Page }] : []),
  ];

  return (
    <>
      {/* Skip to Content for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-amber-500 focus:text-slate-950 focus:font-bold focus:rounded-lg focus:shadow-xl focus:outline-none"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md border-b border-slate-200 dark:border-zinc-800/80 shadow-sm transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Clickable Brand Logo using the official uploaded logo badge */}
            <button
              type="button"
              onClick={() => {
                onNavigate('home');
                setMobileMenuOpen(false);
              }}
              aria-label="OVX Homepage"
              className="flex items-center gap-3 group focus-visible:outline-amber-500 rounded-xl p-1 -ml-1 transition-transform hover:scale-[1.02]"
            >
              <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow-md bg-black flex-shrink-0 flex items-center justify-center">
                <img
                  src="/logo.jpg"
                  alt="OVX (opportunityVentureX) Official Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-black tracking-wider text-slate-900 dark:text-white leading-none font-sans">
                    OV<span className="gold-gradient-text font-black">X</span>
                  </span>
                </div>
                <span className="text-[9.5px] font-bold text-amber-600 dark:text-amber-400 tracking-wider uppercase block mt-1">
                  opportunityVentureX
                </span>
              </div>
            </button>

            {/* Desktop Navigation Links */}
            <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-0.5 xl:gap-1.5">
              {navLinks.map((link) => {
                const isActive = currentPage === link.page;
                const isAdminLink = link.page === 'admin';
                return (
                  <button
                    key={link.page}
                    type="button"
                    onClick={() => onNavigate(link.page)}
                    className={`px-2.5 xl:px-3 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap transition-all focus-visible:outline-amber-500 flex items-center gap-1.5 ${
                      isActive
                        ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 dark:bg-amber-500/15 font-bold border-b-2 border-amber-500 rounded-b-none'
                        : isAdminLink
                        ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    {isAdminLink && <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />}
                    <span>{link.label}</span>
                  </button>
                );
              })}

              {/* R79 Plus Highlight Trigger (shown on wider desktop viewports when not already Plus) */}
              {!activeUser?.plusMember && (
                <button
                  type="button"
                  onClick={onOpenSubscription}
                  className="hidden xl:inline-flex ml-1 items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-500/20 transition-all shadow-sm whitespace-nowrap focus-visible:outline-amber-500"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>Plus @ R79/pm</span>
                </button>
              )}
            </nav>

            {/* Desktop Action CTAs + Theme Switcher */}
            <div className="hidden lg:flex items-center gap-1.5 xl:gap-2 shrink-0">
              {/* Theme Toggle Button */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-amber-400 hover:border-amber-500 transition-colors focus-visible:outline-amber-500"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
                )}
              </button>

              {/* Interactive Role Switcher Pill (Local Preview Mode Only - Admin Elevation Blocked) */}
              {showPreviewRoleSwitcher && activeUser && (
                <div className="relative" ref={roleMenuRef}>
                  <button
                    type="button"
                    onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:border-amber-500 transition-colors whitespace-nowrap focus-visible:outline-amber-500"
                    aria-label="Current Role Selector"
                    aria-expanded={roleMenuOpen}
                    title={`Current role: ${activeUser.role} ${activeUser.adminTitle ? `(${activeUser.adminTitle})` : ''}. Click to switch preview persona.`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      activeUser.role === 'admin' ? 'bg-rose-500 ring-2 ring-rose-500/30' :
                      activeUser.role === 'driver' ? 'bg-blue-500 ring-2 ring-blue-500/30' :
                      activeUser.role === 'business' ? 'bg-amber-600 ring-2 ring-amber-600/30' :
                      activeUser.role === 'creator' ? 'bg-emerald-500 ring-2 ring-emerald-500/30' : 'bg-amber-500 ring-2 ring-amber-500/30'
                    }`} />
                    <span className="capitalize font-bold text-slate-800 dark:text-zinc-200 max-w-[96px] truncate">
                      {activeUser.role === 'admin' && activeUser.adminTitle ? activeUser.adminTitle : activeUser.role}
                    </span>
                    <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>

                  {roleMenuOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-2xl py-2 z-50">
                      <div className="px-3 py-1 text-[10px] font-extrabold uppercase text-slate-400 dark:text-zinc-500 tracking-wider">
                        Switch Preview Persona
                      </div>
                      {previewRoles.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            onRoleChange(r);
                            setRoleMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors ${
                            activeUser.role === r 
                              ? 'font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10' 
                              : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${
                              r === 'driver' ? 'bg-blue-500' :
                              r === 'business' ? 'bg-amber-600' :
                              r === 'creator' ? 'bg-emerald-500' : 'bg-amber-500'
                            }`} />
                            <span className="capitalize">{r}</span>
                          </div>
                          {activeUser.role === r && <Check className="w-3.5 h-3.5 text-amber-500" />}
                        </button>
                      ))}
                      <div className="mt-1 pt-1 border-t border-slate-100 dark:border-zinc-800 px-3 py-1.5 text-[10px] text-slate-400 dark:text-zinc-500">
                        Admin access requires Sign In.
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigate('post')}
                className="px-2.5 xl:px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-amber-500 transition-all flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-amber-500"
              >
                <PlusCircle className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span>Post<span className="hidden xl:inline"> Project</span></span>
              </button>

              {activeUser ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 hover:border-amber-500 transition-colors"
                    title={`Logged in as ${activeUser.fullName}. Open Dashboard.`}
                  >
                    <img
                      src={activeUser.avatarUrl || '/logo.jpg'}
                      alt={activeUser.fullName}
                      className="w-6 h-6 rounded-full object-cover ring-1 ring-amber-500/50 shrink-0"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 max-w-[80px] truncate">
                      {activeUser.fullName.split(' ')[0]}
                    </span>
                  </button>

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      aria-label="Sign Out"
                      title="Sign Out"
                      className="px-2.5 py-2 text-xs font-bold text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl hover:bg-rose-500/10 transition-colors flex items-center gap-1 whitespace-nowrap focus-visible:outline-amber-500"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="hidden xl:inline">Sign Out</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all focus-visible:outline-amber-500"
                  >
                    Sign In
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold shadow-md hover:shadow-amber-500/25 transition-all flex items-center gap-1.5 focus-visible:outline-amber-500"
                  >
                    <User className="w-3.5 h-3.5" aria-hidden="true" />
                    Join OVX
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Actions: Theme Toggle + R79 Badge + Hamburger */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-amber-400"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenSubscription}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-500/30"
              >
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>R79 Plus</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="p-2 rounded-xl text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 focus-visible:outline-amber-500 transition-colors"
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6 text-slate-900 dark:text-white" aria-hidden="true" />
                ) : (
                  <Menu className="w-6 h-6 text-slate-900 dark:text-white" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            id="mobile-navigation-drawer"
            className="fixed inset-0 top-20 z-50 bg-slate-950/70 backdrop-blur-sm lg:hidden transition-all duration-200"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="bg-white dark:bg-[#0e0e11] border-b border-slate-200 dark:border-zinc-800 shadow-2xl p-5 space-y-4 max-h-[calc(100vh-5rem)] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1">
                {navLinks.map((link) => {
                  const isActive = currentPage === link.page;
                  return (
                    <button
                      key={link.page}
                      type="button"
                      onClick={() => {
                        onNavigate(link.page);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl text-base font-semibold transition-all ${
                        isActive
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border-l-4 border-amber-500'
                          : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ChevronRight className="w-4 h-4 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              {/* Mobile Role Switcher (Signed-in Local Preview Mode Only - Admin Elevation Blocked) */}
              {showPreviewRoleSwitcher && activeUser && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900/90 border border-slate-200 dark:border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase text-slate-500 dark:text-zinc-400 tracking-wider">
                      Preview Persona:
                    </span>
                    <span className="text-xs font-bold uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${
                        activeUser.role === 'admin' ? 'bg-rose-500' :
                        activeUser.role === 'driver' ? 'bg-blue-500' :
                        activeUser.role === 'business' ? 'bg-amber-600' :
                        activeUser.role === 'creator' ? 'bg-emerald-500' : 'bg-amber-500'
                      }`} />
                      {activeUser.role}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                    {previewRoles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          onRoleChange(r);
                          setMobileMenuOpen(false);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold capitalize transition-all text-center ${
                          activeUser.role === r
                            ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                            : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile Plus Banner in Black & Gold */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Official Membership
                  </span>
                  <span className="text-base font-extrabold text-amber-400">R79 / mo</span>
                </div>
                <p className="text-xs text-zinc-300">
                  Verified Creator badge, 5% reduced commission, & full pathway curriculum.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSubscription();
                  }}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs rounded-xl shadow transition-all"
                >
                  Upgrade to Plus - R79/mo
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('post');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 font-bold text-sm hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-amber-500" />
                  Post a Project or Skill
                </button>

                {activeUser ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('dashboard');
                        setMobileMenuOpen(false);
                      }}
                      className="py-3 px-4 rounded-xl bg-amber-500 text-slate-950 font-black text-sm text-center shadow-md flex items-center justify-center gap-1.5"
                    >
                      <User className="w-4 h-4" />
                      Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        if (onLogout) onLogout();
                      }}
                      className="py-3 px-4 rounded-xl border border-rose-500/30 text-rose-500 dark:text-rose-400 font-bold text-sm hover:bg-rose-500/10 text-center flex items-center justify-center gap-1.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('login');
                        setMobileMenuOpen(false);
                      }}
                      className="py-3 px-4 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-sm hover:bg-slate-50 dark:hover:bg-zinc-800 text-center"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('register');
                        setMobileMenuOpen(false);
                      }}
                      className="py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-sm text-center shadow-md"
                    >
                      Register
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
