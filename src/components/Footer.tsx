import React from 'react';
import { Phone, Mail, MapPin, Sparkles } from 'lucide-react';
import { Page } from '../types';
import { BUSINESS_DETAILS } from '../data/mockData';

interface FooterProps {
  onNavigate: (page: Page, category?: string) => void;
  onOpenSubscription: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenSubscription }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#09090b] text-zinc-300 border-t border-zinc-800/80 pt-16 pb-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-zinc-800">
          {/* Brand Column with Official Logo Badge */}
          <div className="lg:col-span-2 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="OVX Home"
              className="flex items-center gap-3 text-left focus-visible:outline-amber-500 rounded-xl p-1 -ml-1"
            >
              <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow-md bg-black flex-shrink-0 flex items-center justify-center">
                <img
                  src="/logo.jpg"
                  alt="OVX (opportunityVentureX) Official Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-black text-white tracking-wider">
                    OV<span className="gold-gradient-text font-black">X</span>
                  </span>
                </div>
                <span className="text-[9.5px] block text-amber-400 font-bold tracking-wider uppercase mt-0.5">
                  opportunityVentureX
                </span>
              </div>
            </button>

            <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
              An opportunity ecosystem connecting skills, learning roadmaps, and legitimate marketplace projects. Built to help people progress from possessing a skill to building a verified business.
            </p>

            {/* Real Business Contact Details (Clickable Tel & Mailto) */}
            <div className="space-y-2.5 pt-2 text-xs text-zinc-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>{BUSINESS_DETAILS.address}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${BUSINESS_DETAILS.phoneTel}`}
                  className="text-zinc-200 hover:text-amber-400 underline font-semibold transition-colors focus-visible:outline-amber-400"
                  aria-label={`Call OVX office at ${BUSINESS_DETAILS.phoneDisplay}`}
                >
                  {BUSINESS_DETAILS.phoneDisplay}
                </a>
                <span className="text-zinc-500 text-[11px]">({BUSINESS_DETAILS.operatingHours})</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${BUSINESS_DETAILS.email}`}
                  className="text-zinc-200 hover:text-amber-400 underline font-semibold transition-colors focus-visible:outline-amber-400"
                  aria-label={`Email support at ${BUSINESS_DETAILS.email}`}
                >
                  {BUSINESS_DETAILS.email}
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Sectors */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Target Sectors
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', 'creative')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Creative & Media
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', 'digital')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Digital & Tech
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', 'education')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Education & Tutoring
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', 'local')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Local Artisans & Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', 'business')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Business Support & Admin
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform & Plus */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Platform & Growth
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('pathways')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  OVX Path Roadmaps
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSubscription}
                  className="hover:text-amber-300 transition-colors text-left font-bold text-amber-400 flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  OVX Plus - R79/mo
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('post')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Post a Project Brief
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Creator Onboarding
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Account Login
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & POPIA */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Legal & Trust
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Privacy Policy (POPIA)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('refund')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Refund & Cooling-Off Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cookies')}
                  className="hover:text-amber-400 transition-colors text-left"
                >
                  Cookie Policy & Controls
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('notfound')}
                  className="hover:text-amber-400 transition-colors text-left text-zinc-500"
                >
                  System 404 Preview
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Statutory Disclaimers */}
        <div className="py-6 border-b border-zinc-800 text-[11px] text-zinc-400 space-y-2">
          <p className="leading-relaxed">
            <strong className="text-zinc-200">Statutory Notice & Earnings Disclaimer:</strong> All guidance provided by OVX Path, including skill roadmaps and potential rate brackets, represents educational recommendations and career suggestions rather than income guarantees. Past performance of creators or hypothetical business scenarios do not guarantee future earnings. Marketplace transactions are governed by South African contract law and POPIA regulations.
          </p>
          <p className="leading-relaxed">
            <strong className="text-zinc-200">Safety & Minor Protection:</strong> Dangerous, illegal, exploitative, or age-restricted services are strictly prohibited. Minors under 18 years of age require verified adult parental consent to execute contracts or receive payment disbursements.
          </p>
        </div>

        {/* Bottom Bar: Copyright & Real Entity Registration */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div>
            © {currentYear} {BUSINESS_DETAILS.legalName} (Reg: {BUSINESS_DETAILS.registrationNumber}). All rights reserved.
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>POPIA & CPA Compliant</span>
            <span>•</span>
            <span>PCI-DSS Secured</span>
            <span>•</span>
            <span className="text-amber-400 font-bold">South Africa</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
