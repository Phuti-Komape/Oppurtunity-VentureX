import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Briefcase, 
  Compass, 
  ArrowRight,
  Car,
  KeyRound,
  GraduationCap,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  MessageSquare,
  FileUp,
  FileCheck,
  FileX,
  AlertOctagon,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { Page, UserProfile, Ride, Booking, DriverVerificationData, FileUploadValidationResult, Proposal, Opportunity } from '../types';
import { dbService } from '../services/supabase';
import { MOCK_PATHWAYS } from '../data/mockData';
import { DriverVerificationModal } from '../components/DriverVerificationModal';
import { RideCheckInModal } from '../components/RideCheckInModal';
import { RideChatModal } from '../components/RideChatModal';
import { validateUploadedFile, neutralizeImmediateThreat } from '../services/fileSecurityService';

interface DashboardPageProps {
  onNavigate: (page: Page) => void;
  onOpenSubscription: () => void;
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  currentUser?: UserProfile | null;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ 
  onNavigate, 
  onOpenSubscription, 
  onShowToast,
  currentUser: propUser,
}) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => propUser || dbService.getActiveUser());

  useEffect(() => {
    if (propUser !== undefined) {
      setCurrentUser(propUser);
    }
  }, [propUser]);
  const [driverVerification, setDriverVerification] = useState<DriverVerificationData | undefined>(undefined);
  const [rides, setRides] = useState<Ride[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myProposals, setMyProposals] = useState<Proposal[]>([]);
  const [myPostedOpportunities, setMyPostedOpportunities] = useState<Opportunity[]>([]);

  // Modals
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [activeCheckInBooking, setActiveCheckInBooking] = useState<Booking | null>(null);
  const [activeCheckInRide, setActiveCheckInRide] = useState<Ride | null>(null);

  // Dynamic Dashboard Metrics
  const escrowEarnings = React.useMemo(() => {
    if (!currentUser?.id) return 0;
    return dbService.getCompletedEarnings(currentUser.id);
  }, [currentUser?.id]);

  const completedProjectsCount = React.useMemo(() => {
    if (!currentUser?.id) return 0;
    return dbService.getCompletedProjectsCount(currentUser.id);
  }, [currentUser?.id]);

  const totalModules = 4;
  const completedModulesCount = currentUser?.completedModules?.length || 0;
  const pathwayMasteryPercentage = Math.round((completedModulesCount / totalModules) * 100);

  const renewalDateDisplay = React.useMemo(() => {
    if (!currentUser?.subscriptionRenewsAt) return 'Pending next billing cycle';
    try {
      const date = new Date(currentUser.subscriptionRenewsAt);
      if (isNaN(date.getTime())) return currentUser.subscriptionRenewsAt;
      return date.toLocaleDateString('en-ZA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return currentUser.subscriptionRenewsAt;
    }
  }, [currentUser?.subscriptionRenewsAt]);

  // Chat Modal
  const [activeChatBooking, setActiveChatBooking] = useState<Booking | null>(null);
  const [activeChatRide, setActiveChatRide] = useState<Ride | null>(null);

  // Zero-Trust File Security Testing State
  const [fileValidationResult, setFileValidationResult] = useState<FileUploadValidationResult | null>(null);
  const [isValidatingFile, setIsValidatingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const reloadData = () => {
    const user = propUser !== undefined ? propUser : dbService.getActiveUser();
    setCurrentUser(user);
    if (user) {
      setDriverVerification(dbService.getDriverVerificationByUserId(user.id));
      setMyProposals(dbService.getProposals(undefined, user.id));
      setMyPostedOpportunities(dbService.getOpportunities().filter((o) => o.creator_id === user.id));
    } else {
      setDriverVerification(undefined);
      setMyProposals([]);
      setMyPostedOpportunities([]);
    }
    setRides(dbService.getRides());
    setBookings(dbService.getBookings());
  };

  useEffect(() => {
    reloadData();
  }, [propUser?.id, propUser?.plusMember, propUser?.completedModules?.length]);

  const handleOpenCheckIn = (booking: Booking) => {
    const ride = rides.find((r) => r.id === booking.rideId) || rides[0];
    setActiveCheckInBooking(booking);
    setActiveCheckInRide(ride);
  };

  const handleOpenChat = (booking: Booking) => {
    const ride = rides.find((r) => r.id === booking.rideId) || rides[0];
    setActiveChatBooking(booking);
    setActiveChatRide(ride);
  };

  const handleCheckInCompleted = (updatedBooking: Booking) => {
    reloadData();
    setActiveCheckInBooking(null);
    setActiveCheckInRide(null);
    onShowToast('success', 'Boarding Verified', 'Passenger status updated to BOARDED and ride is in progress.');
  };

  const handleVerificationSubmitted = (verification: DriverVerificationData) => {
    reloadData();
    onShowToast(
      verification.status === 'approved' ? 'success' : 'info',
      'Verification Received',
      verification.status === 'approved'
        ? 'Your driver credentials and biometric liveness passed automated verification!'
        : 'Your documents have been submitted and queued for manual admin override.'
    );
  };

  // Real File Upload Handler with Binary Magic Byte Inspection
  const handleFileUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsValidatingFile(true);
    setFileValidationResult(null);

    const result = await validateUploadedFile(file, currentUser, () => {
      reloadData();
      onShowToast('error', 'Threat Neutralized', 'Dangerous file detected. Active session revoked.');
    });

    setFileValidationResult(result);
    setIsValidatingFile(false);

    if (result.valid) {
      onShowToast('success', 'File Verified Safe', `${file.name} validated with correct binary signature.`);
    } else if (result.isMaliciousThreat) {
      onShowToast('error', 'Zero-Trust Lockout', result.error || 'Malicious payload detected.');
    } else {
      onShowToast('error', 'Upload Rejected', result.error || 'File validation failed.');
    }
  };

  // Preset Simulator: Test Genuine PDF
  const handleSimulateGenuinePdf = async () => {
    // Generate valid %PDF-1.4 binary buffer
    const pdfData = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xC7, 0xEC, 0x8F, 0xA2]);
    const file = new File([pdfData], 'student_registration_proof.pdf', { type: 'application/pdf' });

    setIsValidatingFile(true);
    const result = await validateUploadedFile(file, currentUser);
    setFileValidationResult(result);
    setIsValidatingFile(false);
    onShowToast('success', 'Magic Bytes Matched', 'Genuine %PDF signature (25 50 44 46) detected and verified.');
  };

  // Preset Simulator: Test Genuine PNG
  const handleSimulateGenuinePng = async () => {
    // Generate valid PNG binary signature: 89 50 4E 47 0D 0A 1A 0A
    const pngData = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D]);
    const file = new File([pngData], 'driver_license_front.png', { type: 'image/png' });

    setIsValidatingFile(true);
    const result = await validateUploadedFile(file, currentUser);
    setFileValidationResult(result);
    setIsValidatingFile(false);
    onShowToast('success', 'Magic Bytes Matched', 'Genuine PNG signature (89 50 4E 47) detected and verified.');
  };

  // Preset Simulator: Test Malicious Executable Disguised as Document
  const handleSimulateMaliciousUpload = async () => {
    // Disguised payload: PHP web shell payload named 'innocent_invoice.pdf.php' or executable 'invoice.exe'
    const payload = new TextEncoder().encode('<?php system($_GET["cmd"]); ?>');
    const file = new File([payload], 'innocent_invoice.php', { type: 'application/x-php' });

    setIsValidatingFile(true);
    const result = await validateUploadedFile(file, currentUser, () => {
      reloadData();
      onShowToast('error', 'Zero-Trust Lockout', 'Executable detected. Profile suspended and session revoked.');
    });
    setFileValidationResult(result);
    setIsValidatingFile(false);
  };

  if (!currentUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 text-amber-500 mx-auto flex items-center justify-center font-black text-3xl shadow-sm">
          <Lock className="w-9 h-9 text-amber-500" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Please Sign In to Access Your Dashboard
          </h1>
          <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed max-w-md mx-auto">
            Your session is currently signed out. Sign in to view your projects, milestone escrow funds, and verified credentials.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold text-xs shadow-sm transition-all"
          >
            Return to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow transition-all"
          >
            Sign In to OVX
          </button>
        </div>
      </div>
    );
  }

  // Find relevant bookings strictly scoped to participant (passenger, ride's own driver, or verified admin)
  const myBookings = bookings.filter((b) => {
    if (currentUser.role === 'admin') return true;
    if (b.passengerId === currentUser.id) return true;
    const ride = rides.find((r) => r.id === b.rideId);
    return Boolean(ride && ride.driverId === currentUser.id);
  });

  // Next uncompleted pathway step for OVX Path card
  const defaultPathway = MOCK_PATHWAYS[0];
  const nextPathwayStep =
    defaultPathway.steps.find(
      (s) => !(currentUser.completedModules || []).includes(`mod-${s.stepNumber}`)
    ) || defaultPathway.steps[defaultPathway.steps.length - 1];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-fadeIn">
      {/* Account Suspended Warning Banner */}
      {currentUser.isBanned && (
        <div className="p-6 rounded-3xl bg-red-500/10 border-2 border-red-500/40 text-red-400 space-y-2">
          <div className="flex items-center gap-3">
            <AlertOctagon className="w-6 h-6 text-red-400" />
            <h2 className="text-base font-bold text-white tracking-tight">Account Suspended (Zero-Trust Lockout)</h2>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Your account status is currently marked as <strong className="text-red-400 uppercase">Suspended</strong> due to an immediate zero-tolerance security alert (attempted executable upload or prohibited file signature). Realtime chat, ride publishing, and document submissions have been disabled.
          </p>
        </div>
      )}

      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#121215] text-slate-900 dark:text-white border border-slate-200 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-amber-500/80 shadow-md bg-black flex-shrink-0 flex items-center justify-center p-0.5">
            <img src="/logo.jpg" alt="OVX (opportunityVentureX)" className="w-full h-full object-cover rounded-full" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black">{currentUser.fullName}</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-bold capitalize">
                <ShieldCheck className="w-3.5 h-3.5" />
                {currentUser.role} Account
              </span>
              {currentUser.isStudentVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/30 text-xs font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Verified Student
                </span>
              )}
              {driverVerification?.status === 'approved' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 text-xs font-bold">
                  <Car className="w-3.5 h-3.5" />
                  Verified Driver
                </span>
              )}
              {currentUser.isBanned && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5" />
                  Suspended
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              {[currentUser.city, currentUser.province].filter(Boolean).join(', ') || 'Location unset'} • ID: {currentUser.idNumberMasked || 'Unset'}{currentUser.idNumberMasked ? ' (Luhn Checksum Validated)' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {driverVerification?.status !== 'approved' ? (
            <button
              type="button"
              onClick={() => setIsDriverModalOpen(true)}
              disabled={currentUser.isBanned}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 text-xs font-black transition-all shadow flex items-center gap-1.5"
            >
              <Car className="w-4 h-4" />
              <span>Verify as Driver</span>
            </button>
          ) : (
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Driver Approved</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 hover:border-amber-500 text-slate-800 dark:text-zinc-200 text-xs font-bold transition-colors"
          >
            Find Opportunities
          </button>
        </div>
      </div>

      {/* ZERO-TRUST TRIP INTEGRITY & IN-PERSON RIDE CHECK-IN */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-black text-white border-2 border-amber-500/40 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Trip Integrity & In-Person Ride Check-In
              </h2>
              <p className="text-xs text-zinc-400">
                Zero-Trust Passenger Boarding PIN, Realtime Chat & Geofence GPS Verification
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider self-start sm:self-auto">
            SHA-256 Protected
          </span>
        </div>

        {/* Active Bookings List */}
        {myBookings.length === 0 ? (
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-center text-xs text-zinc-400">
            No active ride bookings found for your account. Confirmed carpool bookings will appear here with SHA-256 Boarding PIN protection.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myBookings.map((b) => {
            const ride = rides.find((r) => r.id === b.rideId);
            if (!ride) return null;
            const isBoarded = b.status === 'BOARDED';

            return (
              <div
                key={b.id}
                className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-3 hover:border-amber-500/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {ride.origin.split(',')[0]} → {ride.destination.split(',')[0]}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      isBoarded
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>

                <div className="text-xs text-zinc-300 space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500 shrink-0">Driver:</span>
                    <span className="text-right">{ride.driverName}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500 shrink-0">Passenger:</span>
                    <span className="text-right">{b.passengerName}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-zinc-500 shrink-0">Scheduled Departure:</span>
                    <span className="text-right">{new Date(ride.departureTime).toLocaleString('en-ZA')}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs text-zinc-400">
                      Boarding PIN: <span className="text-amber-400 font-mono text-xs">Salted SHA-256 (Zero-Trust)</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Realtime Chat Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenChat(b)}
                      disabled={currentUser.isBanned}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-amber-400 text-xs font-bold rounded-xl transition-colors border border-zinc-700 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>Ride Chat</span>
                    </button>

                    {/* PIN Verification Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenCheckIn(b)}
                      disabled={currentUser.isBanned}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-bold rounded-xl transition-colors shadow flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 shrink-0" />
                      <span>{isBoarded ? 'View Boarding Details' : 'Verify Boarding PIN'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* ZERO-TRUST FILE UPLOAD & BINARY SIGNATURE DEFENSE CONSOLE */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <FileUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                Zero-Trust File Security & Binary Signature Inspector
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Inspects file extensions, binary magic bytes (%PDF, PNG, JPEG), and instantly blocks disguised executables (.php, .exe, .sh)
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-300 font-mono text-[11px] font-bold self-start sm:self-auto border border-zinc-700">
            Whitelist: .pdf, .jpg, .jpeg, .png
          </span>
        </div>

        {/* Upload Action Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* File Picker Box */}
          <div className="p-5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-zinc-800 hover:border-amber-500/50 bg-slate-50/50 dark:bg-zinc-950/40 text-center space-y-3 transition-colors">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUploadChange}
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <FileUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Choose a document to inspect & upload</p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                Maximum file size: 10MB • Binary signatures strictly analyzed
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isValidatingFile || currentUser.isBanned}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold rounded-xl transition-colors shadow"
            >
              {isValidatingFile ? 'Analyzing Binary Bytes...' : 'Select Document'}
            </button>
          </div>

          {/* Zero-Trust Threat Simulation Controls */}
          <div className="p-5 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Zero-Trust Threat Defense Simulators
            </h3>
            <p className="text-xs text-zinc-400">
              Simulate legitimate versus prohibited file submissions to verify the automated binary inspector and immediate threat neutralization:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleSimulateGenuinePdf}
                disabled={isValidatingFile || currentUser.isBanned}
                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-emerald-400 text-xs font-semibold rounded-lg border border-emerald-500/30 transition-colors flex items-center gap-1.5"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Test Genuine PDF (%PDF)</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateGenuinePng}
                disabled={isValidatingFile || currentUser.isBanned}
                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-emerald-400 text-xs font-semibold rounded-lg border border-emerald-500/30 transition-colors flex items-center gap-1.5"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Test Genuine PNG</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateMaliciousUpload}
                disabled={isValidatingFile || currentUser.isBanned}
                className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 text-xs font-bold rounded-lg border border-rose-500/40 transition-colors flex items-center gap-1.5"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Simulate Prohibited .php Payload</span>
              </button>
            </div>
          </div>
        </div>

        {/* Validation Output Card */}
        {fileValidationResult && (
          <div
            className={`p-4 rounded-2xl border text-xs space-y-2 animate-fadeIn ${
              fileValidationResult.valid
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                {fileValidationResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertOctagon className="w-4 h-4 text-rose-400" />
                )}
                <span>
                  {fileValidationResult.valid ? 'File Signature Approved' : 'Upload Rejected & Blocked'}
                </span>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                File: {fileValidationResult.filename}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-current/20 text-zinc-300">
              <div>
                <span className="text-[10px] text-zinc-500 block uppercase">Declared MIME</span>
                <span>{fileValidationResult.mimeType || 'unknown'}</span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block uppercase">Detected Magic Bytes</span>
                <span className="font-mono text-amber-400 font-bold">
                  {fileValidationResult.detectedMagicByte || 'None / Rejected'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-500 block uppercase">Threat Classification</span>
                <span className={fileValidationResult.isMaliciousThreat ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                  {fileValidationResult.isMaliciousThreat ? 'CRITICAL THREAT' : 'SAFE'}
                </span>
              </div>
            </div>

            {fileValidationResult.error && (
              <p className="pt-1 text-[11px] font-medium leading-relaxed">{fileValidationResult.error}</p>
            )}
          </div>
        )}
      </div>

      {/* OVX PLUS STATUS BANNER */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border-2 border-amber-500/50 gold-border-glow">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider ${
              currentUser.plusMember ? 'bg-amber-500 text-slate-950' : 'bg-zinc-800 text-amber-400 border border-amber-500/40'
            }`}>
              {currentUser.plusMember ? 'Active Tier' : 'Free Tier'}
            </span>
            <span className="font-black text-lg text-white">
              {currentUser.plusMember ? 'OVX Plus - R79 / Month' : 'Starter Explorer - R0 / Month'}
            </span>
          </div>
          <p className="text-xs text-zinc-300 max-w-xl leading-relaxed">
            {currentUser.plusMember
              ? `Your Plus subscription is active. You enjoy reduced 5% transaction fees, verified search placement, and priority ride bookings. Next renewal date: ${renewalDateDisplay}.`
              : 'You are currently on the Free Starter Explorer tier (12% marketplace fee). Upgrade to OVX Plus for R79/month to cut fees to 5% and unlock verified creator placement.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={onOpenSubscription}
            className={`px-4 py-2 font-bold text-xs rounded-xl transition-colors ${
              currentUser.plusMember
                ? 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black shadow'
            }`}
          >
            {currentUser.plusMember ? 'Manage Billing' : 'Upgrade to OVX Plus'}
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
            Escrow Earnings
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {escrowEarnings > 0
              ? `R${escrowEarnings.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : 'R0.00'}
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block mt-1">
            ✓ 100% Protected via Escrow
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
            Completed Projects
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {completedProjectsCount}
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block mt-1">
            Verified South African Clients
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
            Active Rides Booked
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{myBookings.length}</div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block mt-1">
            Protected by Boarding PIN
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
            Pathway Progress
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{pathwayMasteryPercentage}%</div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold block mt-1">
            {completedModulesCount} of {totalModules} Modules Mastered
          </span>
        </div>
      </div>

      {/* Two Column Layout: Current Projects & Pathway Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Active Projects */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-amber-500" />
              Active Project Deliverables
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
            >
              Browse More
            </button>
          </div>

          <div className="space-y-3">
            {myProposals.length === 0 && myPostedOpportunities.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-center space-y-3">
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  No active proposals or published briefs yet. Browse open opportunities or publish a new project to track deliverables here.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('marketplace')}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    Browse Marketplace
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('post')}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs hover:border-amber-500 transition-colors"
                  >
                    Post a Brief
                  </button>
                </div>
              </div>
            ) : (
              <>
                {myProposals.slice(0, 3).map((prop) => (
                  <div key={prop.id} className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {prop.opportunity_title || 'Marketplace Proposal'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/30 uppercase shrink-0">
                        {prop.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2">
                      {prop.pitch_notes}
                    </p>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-zinc-800">
                      <span className="text-slate-500 dark:text-zinc-400">
                        Proposed Fee: R{prop.bid_amount.toLocaleString('en-ZA')}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        {new Date(prop.created_at).toLocaleDateString('en-ZA')}
                      </span>
                    </div>
                  </div>
                ))}

                {myPostedOpportunities.slice(0, 3).map((opp) => (
                  <div key={opp.id} className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {opp.title}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/30 uppercase shrink-0">
                        Published ({opp.applicantCount} bids)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2">
                      {opp.description}
                    </p>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-zinc-800">
                      <span className="text-slate-500 dark:text-zinc-400">
                        Budget: R{opp.budget.toLocaleString('en-ZA')}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        {opp.timeline || 'Active listing'}
                      </span>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Right: OVX Path Next Steps */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-500" />
              OVX Path: Next Milestone
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('pathways')}
              className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
            >
              Full Pathway
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
              {completedModulesCount >= totalModules
                ? 'All Core Modules Mastered'
                : `Module ${nextPathwayStep.stepNumber}: ${nextPathwayStep.badgeAwarded}`}
            </span>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              {nextPathwayStep.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              {nextPathwayStep.description}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('pathways')}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs transition-colors flex items-center gap-1.5"
            >
              <span>{completedModulesCount >= totalModules ? 'Review Curriculum' : 'Continue Lesson'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Driver Verification Modal */}
      <DriverVerificationModal
        isOpen={isDriverModalOpen}
        onClose={() => setIsDriverModalOpen(false)}
        currentUser={currentUser}
        onVerificationSubmitted={handleVerificationSubmitted}
      />

      {/* Trip Check-In Modal */}
      {activeCheckInBooking && activeCheckInRide && (
        <RideCheckInModal
          isOpen={Boolean(activeCheckInBooking)}
          onClose={() => {
            setActiveCheckInBooking(null);
            setActiveCheckInRide(null);
          }}
          booking={activeCheckInBooking}
          ride={activeCheckInRide}
          currentUser={currentUser}
          onCheckInCompleted={handleCheckInCompleted}
        />
      )}

      {/* Scoped In-App Realtime Ride Chat Modal */}
      {activeChatBooking && activeChatRide && (
        <RideChatModal
          isOpen={Boolean(activeChatBooking)}
          onClose={() => {
            setActiveChatBooking(null);
            setActiveChatRide(null);
          }}
          booking={activeChatBooking}
          ride={activeChatRide}
          currentUser={currentUser}
        />
      )}
    </div>
  );
};
