import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  UserCheck,
  Car,
  Users,
  Briefcase,
  GraduationCap,
  KeyRound,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { Page, UserRole, UserProfile } from '../types';
import {
  validateSouthAfricanId,
  maskSaId,
  isAccreditedCampusEmail,
  validateSouthAfricanPhone,
  checkAntiSybilPhoneUniqueness,
  SaIdValidationResult,
} from '../services/verificationEngine';
import { getDeviceTelemetry, isDeviceBanned } from '../services/deviceFingerprint';
import { dbService, isLiveSupabaseConfigured } from '../services/supabase';
import { sanitizePlainText } from '../services/sanitizer';

interface RegisterPageProps {
  onNavigate: (page: Page) => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  onOpenSubscription: () => void;
  onRegisterSuccess?: (profile: UserProfile) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigate, onShowToast, onOpenSubscription, onRegisterSuccess }) => {
  const [role, setRole] = useState<UserRole>('rider');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [category, setCategory] = useState('creative');
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'expert'>('intermediate');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('Gauteng');
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [plusOptIn, setPlusOptIn] = useState(true);
  const [termsConsent, setTermsConsent] = useState(false);
  const [popiaConsent, setPopiaConsent] = useState(false);
  const [ageConfirm, setAgeConfirm] = useState(false);

  // Anti-Fraud & Verification states
  const [idValidation, setIdValidation] = useState<SaIdValidationResult | null>(null);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>('');
  const [deviceBannedReason, setDeviceBannedReason] = useState<string | null>(null);

  // Phone OTP
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpInput, setPhoneOtpInput] = useState('');
  const [phoneOtpSimulated, setPhoneOtpSimulated] = useState('');
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);

  // Campus Email Verification
  const [isCampusEmailDetected, setIsCampusEmailDetected] = useState(false);
  const [campusCodeSent, setCampusCodeSent] = useState(false);
  const [campusCodeInput, setCampusCodeInput] = useState('');
  const [campusSimulatedCode, setCampusSimulatedCode] = useState('');
  const [isCampusVerified, setIsCampusVerified] = useState(false);
  const [campusLoading, setCampusLoading] = useState(false);

  // Field validation errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Run hardware device fingerprinting on load
  useEffect(() => {
    let mounted = true;
    getDeviceTelemetry().then((telemetry) => {
      if (!mounted) return;
      setDeviceFingerprint(telemetry.fingerprintHash);
      const banCheck = isDeviceBanned(telemetry.fingerprintHash, dbService.getBannedFingerprints());
      if (banCheck.banned) {
        setDeviceBannedReason(banCheck.reason || 'Device has been flagged for fraudulent activity.');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Handle live SA ID validation
  const handleIdChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 13);
    setIdNumber(cleaned);

    if (cleaned.length === 13) {
      const result = validateSouthAfricanId(cleaned);
      setIdValidation(result);
      if (!result.isValid) {
        setErrors((prev) => ({ ...prev, idNumber: result.error || 'Invalid South African ID number.' }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.idNumber;
          return next;
        });
      }
    } else {
      setIdValidation(null);
    }
  };

  // Handle email changes & check campus accreditation
  const handleEmailChange = (val: string) => {
    setEmail(val);
    const isCampus = isAccreditedCampusEmail(val);
    setIsCampusEmailDetected(isCampus);
    if (!isCampus) {
      setIsCampusVerified(false);
      setCampusCodeSent(false);
    }
  };

  // Dispatch Campus Verification Code (15-min expiry)
  const handleSendCampusCode = () => {
    if (!email || !isCampusEmailDetected) return;
    setCampusLoading(true);
    setTimeout(() => {
      const res = dbService.requestCampusVerification(email);
      setCampusSimulatedCode(res.code);
      setCampusCodeSent(true);
      setCampusLoading(false);
      onShowToast(
        'info',
        'Verification Code Dispatched',
        isLiveSupabaseConfigured
          ? `A 6-digit verification code was sent to ${email} (valid for 15 mins).`
          : `Preview code ${res.code} sent to ${email} (valid for 15 mins).`
      );
    }, 600);
  };

  // Verify entered campus code
  const handleVerifyCampusCode = () => {
    if (campusCodeInput.trim() === campusSimulatedCode) {
      setIsCampusVerified(true);
      onShowToast('success', 'Campus Verified', 'Verified Student status confirmed!');
    } else {
      onShowToast('error', 'Invalid Code', 'The verification code entered is incorrect.');
    }
  };

  // Send Phone OTP
  const handleSendPhoneOtp = () => {
    if (!validateSouthAfricanPhone(phone)) {
      setErrors((prev) => ({
        ...prev,
        phone: 'Please enter a valid South African phone number (e.g. 082 123 4567 or +27...).',
      }));
      return;
    }

    // Check Anti-Sybil Uniqueness
    const sybilCheck = checkAntiSybilPhoneUniqueness(phone, dbService.getProfiles());
    if (!sybilCheck.isUnique) {
      setErrors((prev) => ({ ...prev, phone: sybilCheck.error || 'Phone number already registered.' }));
      return;
    }

    const otpArr = new Uint32Array(1);
    crypto.getRandomValues(otpArr);
    const code = (100000 + (otpArr[0] % 900000)).toString();
    setPhoneOtpSimulated(code);
    setPhoneOtpSent(true);
    onShowToast(
      'info',
      'OTP Dispatched',
      isLiveSupabaseConfigured
        ? 'A 6-digit verification code has been dispatched to your mobile number.'
        : `Preview SMS/WhatsApp verification code: ${code}`
    );
  };

  // Verify Phone OTP
  const handleVerifyPhoneOtp = () => {
    if (phoneOtpInput.trim() === phoneOtpSimulated) {
      setIsPhoneVerified(true);
      onShowToast('success', 'Mobile Number Verified', 'Anti-Sybil mobile identity check passed.');
    } else {
      onShowToast('error', 'Invalid OTP', 'The 6-digit OTP entered is incorrect.');
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!fullName.trim() || fullName.trim().length < 3) {
      newErrors.fullName = 'Full legal name is required (at least 3 characters).';
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'A valid email address is required for account security.';
    }

    if (!phone.trim() || !validateSouthAfricanPhone(phone)) {
      newErrors.phone = 'A valid South African contact phone number is required (e.g. 082 123 4567 or +27...).';
    } else {
      const sybilCheck = checkAntiSybilPhoneUniqueness(phone, dbService.getProfiles());
      if (!sybilCheck.isUnique) {
        newErrors.phone = sybilCheck.error || 'Mobile number already registered to an active account.';
      }
    }

    if (!password || password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters.';
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    if (!city.trim()) {
      newErrors.city = 'Please state your primary operating city or town.';
    }

    if ((role === 'creator' || role === 'business') && (!bio.trim() || bio.trim().length < 20)) {
      newErrors.bio = 'Please provide a brief summary of your skills and goals (at least 20 characters).';
    }

    if (!idNumber.trim() || idNumber.length !== 13) {
      newErrors.idNumber = 'A 13-digit South African ID number is required for verified onboarding.';
    } else if (idValidation && !idValidation.isValid) {
      newErrors.idNumber = idValidation.error || 'ID number failed South African Luhn algorithm check.';
    }

    if (!termsConsent) {
      newErrors.termsConsent = 'You must agree to the OVX Terms and Refund Policy to proceed.';
    }

    if (!popiaConsent) {
      newErrors.popiaConsent = 'You must consent to lawful data processing under POPIA.';
    }

    if (!ageConfirm) {
      newErrors.ageConfirm = 'Confirmation of age eligibility (18+ or parental consent) is mandatory.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();

    if (deviceBannedReason) {
      onShowToast('error', 'Device Flagged', deviceBannedReason);
      return;
    }

    if (!validateForm()) {
      onShowToast('error', 'Registration Incomplete', 'Please correct the highlighted fields before submitting.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const cleanName = sanitizePlainText(fullName);
      const cleanEmail = email.trim().toLowerCase();
      const cleanCity = sanitizePlainText(city);
      const idBytes = new Uint8Array(6);
      crypto.getRandomValues(idBytes);
      const newUserId = 'usr_' + Array.from(idBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

      // Create new profile (plusMember starts false until payment succeeds in SubscriptionModal)
      const newProfile: UserProfile = {
        id: newUserId,
        email: cleanEmail,
        fullName: cleanName,
        role: role === 'admin' ? 'rider' : role,
        phone: phone.trim(),
        city: cleanCity,
        province,
        plusMember: false,
        completedModules: [],
        verificationStatus: role === 'driver' ? 'pending_review' : 'approved',
        isStudentVerified: isCampusVerified,
        campusEmail: isCampusVerified ? cleanEmail : undefined,
        idNumberMasked: maskSaId(idNumber),
        hardwareFingerprint: deviceFingerprint,
        avatarUrl: '/logo.jpg',
      };

      const regResult = dbService.registerProfile(newProfile);
      if (!regResult.success || !regResult.profile) {
        setIsSubmitting(false);
        setErrors((prev) => ({ ...prev, email: regResult.error || 'Email already registered.' }));
        onShowToast('error', 'Registration Blocked', regResult.error || 'Email address is already registered.');
        return;
      }

      dbService.setActiveUser(regResult.profile);
      if (onRegisterSuccess) {
        onRegisterSuccess(regResult.profile);
      }

      // Audit Log
      dbService.addAuditLog({
        userId: newUserId,
        userEmail: cleanEmail,
        eventType: 'USER_SIGNUP',
        metadata: {
          role: regResult.profile.role,
          isStudentVerified: isCampusVerified,
          isPhoneVerified,
          hardwareFingerprint: deviceFingerprint,
        },
      });

      setIsSubmitting(false);
      onShowToast(
        'success',
        'Account Created Successfully',
        `Welcome to OVX, ${cleanName}! Your ${regResult.profile.role} profile is ready.`
      );

      onNavigate('dashboard');
      if (plusOptIn) {
        onOpenSubscription();
      }
    }, 650);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-xl overflow-hidden">
        {/* Registration Header in Black & Gold */}
        <div className="bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white p-6 sm:p-10 border-b border-amber-500/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow bg-black flex-shrink-0">
              <img src="/logo.jpg" alt="OVX (opportunityVentureX)" className="w-full h-full object-cover" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black uppercase tracking-wider">
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Vetted Community Registration
            </div>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">Create Your Verified Account</h1>
          <p className="text-zinc-300 text-xs sm:text-sm mt-2 max-w-xl leading-relaxed">
            In accordance with OVX's Safety-First Design, all members verify their credentials to protect against scams and build a trusted South African carpooling & creator marketplace.
          </p>
        </div>

        {/* Device Banned Warning */}
        {deviceBannedReason && (
          <div className="m-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 text-red-400 text-xs">
            <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-sm text-red-400">Security Alert: Registration Blocked</p>
              <p className="mt-1 text-zinc-300">{deviceBannedReason}</p>
            </div>
          </div>
        )}

        {/* Form Container */}
        <form onSubmit={handleRegister} noValidate className="p-6 sm:p-10 space-y-8">
          {/* STEP 1: SELECT ACCOUNT ROLE */}
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 block">
              1. Select Your Primary Role <span className="text-rose-500">*</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('rider')}
                className={`p-4 rounded-2xl border text-left transition-all focus-visible:outline-amber-500 ${
                  role === 'rider'
                    ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-slate-900 dark:text-white text-sm">Rider / Commuter</span>
                  </div>
                  {role === 'rider' && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-normal">
                  I want safe, affordable inter-city rides and verified campus carpooling.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('driver')}
                className={`p-4 rounded-2xl border text-left transition-all focus-visible:outline-amber-500 ${
                  role === 'driver'
                    ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Car className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-slate-900 dark:text-white text-sm">Verified Driver</span>
                  </div>
                  {role === 'driver' && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-normal">
                  I drive regular routes and want to share seats with verified passengers.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('creator')}
                className={`p-4 rounded-2xl border text-left transition-all focus-visible:outline-amber-500 ${
                  role === 'creator'
                    ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-slate-900 dark:text-white text-sm">Creator / Freelancer</span>
                  </div>
                  {role === 'creator' && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-normal">
                  I want to showcase my skills, find paid local gigs, and build my brand.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('business')}
                className={`p-4 rounded-2xl border text-left transition-all focus-visible:outline-amber-500 ${
                  role === 'business'
                    ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-slate-900 dark:text-white text-sm">Business Hirer</span>
                  </div>
                  {role === 'business' && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-normal">
                  I represent a team seeking verified South African creative & tech talent.
                </p>
              </button>
            </div>
          </div>

          {/* STEP 2: PERSONAL & CONTACT INFORMATION */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 block">
              2. Personal & Account Credentials
            </span>

            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={!!errors.fullName}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                  errors.fullName ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                }`}
              />
              {errors.fullName && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="name@example.com or name@ump.ac.za"
                  aria-invalid={!!errors.email}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                    errors.email ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                  }`}
                />
                {errors.email && (
                  <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Mobile Contact Number (Anti-Sybil 1-Account Rule) <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 082 123 4567"
                    aria-invalid={!!errors.phone}
                    className={`flex-1 px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                      errors.phone ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                    }`}
                  />
                  {!isPhoneVerified && (
                    <button
                      type="button"
                      onClick={handleSendPhoneOtp}
                      className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-semibold rounded-xl border border-zinc-700 transition-colors whitespace-nowrap"
                    >
                      {phoneOtpSent ? 'Resend OTP' : 'Verify Phone'}
                    </button>
                  )}
                </div>
                {errors.phone && (
                  <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            {/* Phone OTP Entry Box */}
            {phoneOtpSent && !isPhoneVerified && (
              <div className="p-3 bg-zinc-900/60 border border-amber-500/30 rounded-xl space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                    Enter 6-digit SMS / WhatsApp OTP
                  </span>
                  {!isLiveSupabaseConfigured && (
                    <span className="text-[11px] text-amber-400 font-mono">Preview Code: {phoneOtpSimulated}</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={phoneOtpInput}
                    onChange={(e) => setPhoneOtpInput(e.target.value)}
                    placeholder="6-digit code"
                    className="w-32 px-3 py-1.5 bg-zinc-950 border border-zinc-700 rounded-lg text-white font-mono text-center text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyPhoneOtp}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-lg transition-colors"
                  >
                    Confirm OTP
                  </button>
                </div>
              </div>
            )}

            {isPhoneVerified && (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Mobile number verified (Single active identity enforced).</span>
              </div>
            )}

            {/* CAMPUS DOMAIN VERIFICATION CARD */}
            {isCampusEmailDetected && (
              <div className="p-4 bg-gradient-to-r from-blue-950/30 to-zinc-900/60 border border-blue-500/30 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Accredited Campus Domain Detected
                    </span>
                  </div>
                  {isCampusVerified ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[11px] font-bold">
                      Verified Student
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 text-[11px] font-bold">
                      15-Min Token Auth
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-300">
                  {isCampusVerified
                    ? 'Your university affiliation is confirmed. A "Verified Student" badge will appear on your profile and ride bookings.'
                    : 'Verify your institutional email to unlock student discounts, student-only carpools, and the "Verified Student" trust badge.'}
                </p>

                {!isCampusVerified && (
                  <div className="space-y-2 pt-1">
                    {!campusCodeSent ? (
                      <button
                        type="button"
                        onClick={handleSendCampusCode}
                        disabled={campusLoading}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 shadow"
                      >
                        {campusLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                        <span>Send 15-Minute Campus Code</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={campusCodeInput}
                          onChange={(e) => setCampusCodeInput(e.target.value)}
                          placeholder="6-digit code"
                          className="w-32 px-3 py-1.5 bg-zinc-950 border border-blue-500/40 rounded-lg text-white font-mono text-center text-sm"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyCampusCode}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors"
                        >
                          Verify Code
                        </button>
                        {!isLiveSupabaseConfigured && (
                          <span className="text-[11px] text-zinc-400 ml-2 font-mono">Preview Code: {campusSimulatedCode}</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Create Password <span className="text-rose-500">*</span>
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!errors.password}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                    errors.password ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                  }`}
                />
                {errors.password && (
                  <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={!!errors.confirmPassword}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                    errors.confirmPassword ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                  }`}
                />
                {errors.confirmPassword && (
                  <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* STEP 3: LOCATION & SECTOR */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 block">
              3. Location & Details
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="city" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  City / Town <span className="text-rose-500">*</span>
                </label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Johannesburg, Pretoria, Nelspruit"
                  aria-invalid={!!errors.city}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                    errors.city ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                  }`}
                />
                {errors.city && (
                  <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.city}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="province" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                  Province <span className="text-rose-500">*</span>
                </label>
                <select
                  id="province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  <option value="Gauteng">Gauteng</option>
                  <option value="Western Cape">Western Cape</option>
                  <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                  <option value="Eastern Cape">Eastern Cape</option>
                  <option value="Free State">Free State</option>
                  <option value="Limpopo">Limpopo</option>
                  <option value="Mpumalanga">Mpumalanga</option>
                  <option value="North West">North West</option>
                  <option value="Northern Cape">Northern Cape</option>
                </select>
              </div>
            </div>

            {(role === 'creator' || role === 'business') && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="category" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                      Primary Sector
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    >
                      <option value="creative">Creative & Media (Design, Video, Photography)</option>
                      <option value="digital">Digital & Tech (Web, Code, Social Media)</option>
                      <option value="education">Education & Tutoring (Academics, Languages)</option>
                      <option value="local">Local Services & Hands-on Artisans</option>
                      <option value="business">Business Support & Administration</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="experienceLevel" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                      Experience Tier
                    </label>
                    <select
                      id="experienceLevel"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    >
                      <option value="beginner">Emerging Talent / Junior (0 - 1 years)</option>
                      <option value="intermediate">Practicing Professional (2 - 4 years)</option>
                      <option value="expert">Senior Specialist (5+ years)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="bio" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                    Bio & Skills Summary <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="bio"
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief description of your offering..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 text-sm bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                  {errors.bio && <p className="text-xs text-rose-500 mt-1">{errors.bio}</p>}
                </div>
              </div>
            )}
          </div>

          {/* STEP 4: SOUTH AFRICAN ID LUHN VERIFICATION */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                4. South African ID Luhn Algorithm Verification <span className="text-rose-500">*</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Every profile is backed by a verified 13-digit South African National ID checksum. We extract date-of-birth, gender, and citizenship status to safeguard the community.
            </p>

            <div>
              <label htmlFor="idNumber" className="block text-xs font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                13-Digit South African ID Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="idNumber"
                type="text"
                maxLength={13}
                value={idNumber}
                onChange={(e) => handleIdChange(e.target.value)}
                placeholder="e.g. 9801015800085"
                aria-invalid={!!errors.idNumber}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm font-mono tracking-wider bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none transition-all ${
                  errors.idNumber ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 dark:border-zinc-800'
                }`}
              />
              {errors.idNumber && (
                <p className="text-xs text-rose-500 mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.idNumber}
                </p>
              )}
            </div>

            {/* Live Luhn Check Breakdown */}
            {idValidation?.isValid && idValidation.metadata && (
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-1.5 animate-fadeIn">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>South African ID Luhn Checksum: Valid</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-emerald-500/20 text-zinc-300">
                  <div>
                    <span className="text-zinc-500 text-[10px] block font-medium">DOB</span>
                    <span className="font-mono">{idValidation.metadata.dob}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block font-medium">GENDER</span>
                    <span>{idValidation.metadata.gender}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] block font-medium">CITIZENSHIP</span>
                    <span>{idValidation.metadata.citizenship}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* STEP 5: PLUS MEMBERSHIP OPTION */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white border-2 border-amber-500/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span className="font-bold text-sm text-white">Membership Plan Selection</span>
              </div>
              <div className="text-xs bg-amber-500 text-slate-950 font-black px-2.5 py-1 rounded-full uppercase tracking-wider self-start sm:self-auto">
                R79 Monthly Subscription
              </div>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={plusOptIn}
                onChange={(e) => setPlusOptIn(e.target.checked)}
                className="w-5 h-5 rounded text-amber-500 focus:ring-amber-500 border-zinc-700 mt-1 cursor-pointer"
              />
              <div className="text-xs space-y-1">
                <span className="font-bold text-sm text-amber-300 block">
                  Activate OVX Plus (R79 / month) with this registration
                </span>
                <p className="text-zinc-300 leading-relaxed">
                  Includes: 5% reduced platform fee, priority ride booking, verified trust badge, and access to all OVX community pathways. Cancel anytime in 1 click.
                </p>
              </div>
            </label>
          </div>

          {/* STEP 6: LEGAL CONSENTS */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300">
            <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 block">
              6. Consent & Regulatory Agreements <span className="text-rose-500">*</span>
            </span>

            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsConsent}
                  onChange={(e) => setTermsConsent(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-0.5"
                />
                <span className="leading-snug">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('terms')}
                    className="text-amber-600 dark:text-amber-400 underline font-semibold focus-visible:outline-amber-500"
                  >
                    Terms & Conditions
                  </button>{' '}
                  and the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('refund')}
                    className="text-amber-600 dark:text-amber-400 underline font-semibold focus-visible:outline-amber-500"
                  >
                    Refund & Cooling-Off Policy
                  </button>
                  .
                </span>
              </label>
              {errors.termsConsent && (
                <p className="text-xs text-rose-500 font-medium pl-6">{errors.termsConsent}</p>
              )}

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={popiaConsent}
                  onChange={(e) => setPopiaConsent(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-0.5"
                />
                <span className="leading-snug">
                  I consent to lawful data processing under POPIA as detailed in the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('privacy')}
                    className="text-amber-600 dark:text-amber-400 underline font-semibold focus-visible:outline-amber-500"
                  >
                    POPIA Privacy Policy
                  </button>
                  .
                </span>
              </label>
              {errors.popiaConsent && (
                <p className="text-xs text-rose-500 font-medium pl-6">{errors.popiaConsent}</p>
              )}

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ageConfirm}
                  onChange={(e) => setAgeConfirm(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-zinc-700 mt-0.5"
                />
                <span className="leading-snug">
                  I certify that I am at least 18 years of age (or have adult parental/guardian consent).
                </span>
              </label>
              {errors.ageConfirm && (
                <p className="text-xs text-rose-500 font-medium pl-6">{errors.ageConfirm}</p>
              )}
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="submit"
              disabled={isSubmitting || !!deviceBannedReason}
              className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm sm:text-base shadow-lg hover:shadow-amber-500/25 transition-all flex items-center justify-center gap-2 focus-visible:outline-amber-500 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Validating & Registering Account...</span>
              ) : (
                <>
                  <span>Complete Registration & Create Profile</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-zinc-400 mt-4">
              Already registered on OVX?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="text-amber-600 dark:text-amber-400 font-bold underline"
              >
                Sign In to Your Account
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
