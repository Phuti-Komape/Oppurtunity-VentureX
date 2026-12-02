import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Users, 
  CreditCard, 
  Building2, 
  Search, 
  Filter, 
  Eye, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Lock,
  ArrowDownLeft,
  ChevronDown,
  AlertTriangle,
  Ban,
  Camera,
  FileText,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { 
  UserProfile, 
  AuditLogEntry, 
  SavedPaymentMethod, 
  DirectPayoutRecord, 
  UserRole,
  DriverVerificationData,
  BannedFingerprint,
  VerificationStatus,
  CorporateSettlementConfig,
} from '../types';
import { dbService, isAuthorizedAdmin, AUTHORIZED_ADMINS } from '../services/supabase';
import { logAuditEvent } from '../services/auditLogger';
import { maskAuthorizationCode } from '../services/paymentGateway';

interface AdminDashboardPageProps {
  onShowToast: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
  activeUser?: UserProfile | null;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onShowToast, activeUser }) => {
  const [activeTab, setActiveTab] = useState<'audit' | 'users' | 'verification' | 'payouts' | 'tokens'>('verification');
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [payouts, setPayouts] = useState<DirectPayoutRecord[]>([]);
  const [verifications, setVerifications] = useState<DriverVerificationData[]>([]);
  const [bannedFingerprints, setBannedFingerprints] = useState<BannedFingerprint[]>([]);

  // Active Administrator Info (Strict 2-Admin Policy: Phuti Komape & Mpho Ramulai)
  const currentAdmin = activeUser || dbService.getActiveUser();
  const currentAdminId = currentAdmin?.id || 'usr-admin-phuti';
  const currentAdminEmail = currentAdmin?.email || 'phuti.komape@ovx.co.za';
  const currentAdminName = currentAdmin?.fullName || 'Phuti Komape';
  const currentAdminTitle = currentAdmin?.adminTitle || (currentAdminEmail.includes('ramulai') ? 'OVX CEO' : 'Lead Developer');

  // Filtering states
  const [auditSearch, setAuditSearch] = useState('');
  const [selectedEventType, setSelectedEventType] = useState<string>('ALL');
  const [inspectLog, setInspectLog] = useState<AuditLogEntry | null>(null);

  // Admin Override Modal
  const [overrideModal, setOverrideModal] = useState<DriverVerificationData | null>(null);
  const [overrideNotes, setOverrideNotes] = useState('');

  // Ban Fingerprint form
  const [newBanHash, setNewBanHash] = useState('');
  const [newBanReason, setNewBanReason] = useState('');

  // Designated Corporate Settlement Configuration
  const [settlementConfig, setSettlementConfig] = useState<CorporateSettlementConfig>(() => dbService.getCorporateSettlementConfig());

  // Load fresh data
  const refreshData = () => {
    setAuditLogs(dbService.getAuditLogs());
    setProfiles(dbService.getProfiles());
    setPaymentMethods(dbService.getPaymentMethods());
    setPayouts(dbService.getDirectPayouts());
    setVerifications(dbService.getDriverVerifications());
    setBannedFingerprints(dbService.getBannedFingerprints());
    setSettlementConfig(dbService.getCorporateSettlementConfig());
    dbService.fetchCorporateSettlementConfig()
      .then((cfg) => setSettlementConfig(cfg))
      .catch((err) => console.warn('Settlement config load fallback:', err));
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Suspend or reinstate non-admin account
  const handleToggleUserBan = (targetUser: UserProfile) => {
    const nextBanned = !targetUser.isBanned;
    const updated = dbService.toggleUserBan(targetUser.id, nextBanned);
    if (updated) {
      logAuditEvent('PROFILE_UPDATE', {
        action: nextBanned ? 'ADMIN_ACCOUNT_SUSPENDED' : 'ADMIN_ACCOUNT_REINSTATED',
        targetUserId: targetUser.id,
        targetEmail: targetUser.email,
        adminActor: `${currentAdminName} (${currentAdminTitle})`,
      });
      refreshData();
      onShowToast(
        nextBanned ? 'error' : 'success',
        nextBanned ? 'Account Suspended' : 'Account Reinstated',
        `${targetUser.fullName} has been ${nextBanned ? 'suspended' : 'reinstated'}.`
      );
    }
  };

  // Update user role handler
  const handleRoleChange = (userId: string, targetUser: UserProfile, newRole: UserRole) => {
    const previousRole = targetUser.role;
    const updated = dbService.updateProfileRole(userId, newRole);
    if (updated) {
      logAuditEvent('ROLE_UPDATED', {
        targetUserId: userId,
        targetEmail: targetUser.email,
        previousRole,
        newRole,
      });
      refreshData();
      onShowToast('success', 'User Role Updated', `${targetUser.fullName}'s role is now ${newRole.toUpperCase()}.`);
    } else {
      onShowToast('error', 'Role Elevation Blocked', 'Platform administration is restricted exclusively to Phuti Komape and Mpho Ramulai.');
    }
  };

  // Driver verification status update
  const handleVerificationDecision = (
    verificationId: string,
    decision: VerificationStatus,
    notes?: string
  ) => {
    const updated = dbService.updateDriverVerificationStatus(
      verificationId,
      decision,
      notes || (decision === 'approved' ? 'Approved by Admin' : 'Rejected by Admin'),
      currentAdminId
    );

    if (updated) {
      dbService.addAuditLog({
        userId: currentAdminId,
        userEmail: currentAdminEmail,
        eventType: 'ROLE_UPDATED',
        metadata: {
          action: 'DRIVER_VERIFICATION_DECISION',
          verificationId,
          decision,
          notes,
          adminSignOff: `${currentAdminName} (${currentAdminTitle})`,
          driverName: updated.driverName,
          targetUserId: updated.userId,
        },
      });

      refreshData();
      setOverrideModal(null);
      setOverrideNotes('');

      onShowToast(
        decision === 'approved' ? 'success' : 'error',
        `Verification ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
        `${updated.driverName}'s driver verification has been marked as ${decision.toUpperCase()}.`
      );
    }
  };

  // Ban Fingerprint
  const handleBanFingerprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBanHash.trim() || !newBanReason.trim()) {
      onShowToast('error', 'Incomplete Details', 'Please provide both the fingerprint hash and reason.');
      return;
    }

    dbService.banFingerprint(newBanHash.trim(), newBanReason.trim(), currentAdminId);
    dbService.addAuditLog({
      userId: currentAdminId,
      userEmail: currentAdminEmail,
      eventType: 'ACCESS_DENIED',
      metadata: {
        action: 'DEVICE_FINGERPRINT_BANNED',
        fingerprintHash: newBanHash.trim(),
        reason: newBanReason.trim(),
        bannedByAdmin: `${currentAdminName} (${currentAdminTitle})`,
      },
    });

    setNewBanHash('');
    setNewBanReason('');
    refreshData();
    onShowToast('success', 'Device Banned', 'Hardware fingerprint has been blacklisted.');
  };

  // Unban Fingerprint
  const handleUnbanFingerprint = (id: string, hash: string) => {
    dbService.unbanFingerprint(id);
    dbService.addAuditLog({
      userId: currentAdminId,
      userEmail: currentAdminEmail,
      eventType: 'PROFILE_UPDATE',
      metadata: {
        action: 'DEVICE_FINGERPRINT_UNBANNED',
        fingerprintHash: hash,
        unbannedByAdmin: `${currentAdminName} (${currentAdminTitle})`,
      },
    });
    refreshData();
    onShowToast('info', 'Device Unbanned', 'Hardware fingerprint has been removed from the blacklist.');
  };

  // Filtered audit logs
  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchesType = selectedEventType === 'ALL' || log.eventType === selectedEventType;
    const matchesSearch = 
      log.eventType.toLowerCase().includes(auditSearch.toLowerCase()) ||
      (log.userEmail && log.userEmail.toLowerCase().includes(auditSearch.toLowerCase())) ||
      (log.userId && log.userId.toLowerCase().includes(auditSearch.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const totalPayoutsAmount = payouts.reduce((sum, p) => sum + p.amount, 0);
  const pendingVerificationsCount = verifications.filter((v) => v.status === 'pending_review').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-black via-zinc-950 to-neutral-900 text-white border-2 border-amber-500/40 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black">OVX Governance & Admin Portal</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                RBAC Level 1
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold uppercase tracking-wider">
                Strict 2-Admin Max
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Active Admin: <strong className="text-amber-400 font-bold">{currentAdminName}</strong> ({currentAdminTitle})</span>
              <span className="text-zinc-600 dark:text-zinc-500">|</span>
              <span className="text-zinc-300">Authorized: Phuti Komape (Lead Developer) & Mpho Ramulai (OVX CEO)</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshData}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-xl text-xs font-bold border border-zinc-700 transition-colors self-start md:self-auto"
        >
          Refresh Live Data
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 font-bold uppercase">
            <span>Pending Verifications</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {pendingVerificationsCount}
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 block font-medium">
            Requires Admin Review / Override
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 font-bold uppercase">
            <span>System Audit Logs</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {auditLogs.length}
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block font-medium">
            Immutable tracking events
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 font-bold uppercase">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {profiles.length}
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block font-medium">
            Riders, Drivers, Admins
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 font-bold uppercase">
            <span>Direct Payouts Settled</span>
            <Building2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            R{totalPayoutsAmount.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 block font-medium">
            {settlementConfig.bankName} ({settlementConfig.accountNumberMasked})
          </span>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('verification')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'verification'
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Anti-Fraud & Verifications ({verifications.length})
          {pendingVerificationsCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 bg-red-500 text-white rounded-full text-[10px] font-bold">
              {pendingVerificationsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Clock className="w-4 h-4" />
          Audit Logs Explorer ({filteredAuditLogs.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'users'
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          User & RBAC Manager ({profiles.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payouts')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'payouts'
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Direct Corporate Deposits ({payouts.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tokens')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'tokens'
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Lock className="w-4 h-4" />
          PCI-DSS Token Vault ({paymentMethods.length})
        </button>
      </div>

      {/* TAB 0: ANTI-FRAUD & VERIFICATION QUEUE */}
      {activeTab === 'verification' && (
        <div className="space-y-8">
          {/* Driver Verification Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Driver Verification & Biometric Override Queue</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Review submitted SA ID checksums, driver license expiry dates, vehicle discs, and biometric liveness scores below the 85% threshold.
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Driver Name</th>
                      <th className="p-4">SA ID Checksum</th>
                      <th className="p-4">Driver License</th>
                      <th className="p-4">Vehicle Disc & Plate</th>
                      <th className="p-4">Biometric Liveness</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Admin Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {verifications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-zinc-500">
                          No driver verification applications submitted.
                        </td>
                      </tr>
                    ) : (
                      verifications.map((item) => {
                        const isExpiredLicense = new Date(item.licenseExpiryDate) <= new Date();
                        const isExpiredDisc = new Date(item.vehicleDiscExpiryDate) <= new Date();
                        const isBiometricLow = item.biometricConfidenceScore < 85;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                            <td className="p-4 font-bold text-slate-900 dark:text-white">
                              <div>{item.driverName}</div>
                              <span className="text-[10px] text-zinc-500 font-mono">{item.userId}</span>
                            </td>

                            <td className="p-4 font-mono text-[11px]">
                              <div>{item.idNumberMasked}</div>
                              <span className="text-[10px] text-emerald-500 font-semibold">✓ Luhn Validated</span>
                            </td>

                            <td className="p-4">
                              <div className="font-mono">{item.licenseNumber}</div>
                              <div className={`text-[10px] ${isExpiredLicense ? 'text-red-500 font-bold' : 'text-zinc-400'}`}>
                                Exp: {item.licenseExpiryDate} {isExpiredLicense && '(EXPIRED)'}
                              </div>
                            </td>

                            <td className="p-4">
                              <div className="font-mono">{item.vehiclePlate}</div>
                              <div className={`text-[10px] ${isExpiredDisc ? 'text-red-500 font-bold' : 'text-zinc-400'}`}>
                                Disc: {item.vehicleDiscNumber} (Exp: {item.vehicleDiscExpiryDate})
                              </div>
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-1.5 font-bold">
                                <span>{item.biometricConfidenceScore}%</span>
                                {isBiometricLow ? (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px]">
                                    &lt;85% Override Req.
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px]">
                                    Passed
                                  </span>
                                )}
                              </div>
                              {item.adminReviewNotes && (
                                <p className="text-[10px] text-zinc-400 max-w-xs truncate mt-0.5">{item.adminReviewNotes}</p>
                              )}
                            </td>

                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                item.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                                  : item.status === 'rejected'
                                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                              }`}>
                                {item.status.replace('_', ' ')}
                              </span>
                            </td>

                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {item.status === 'pending_review' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setOverrideModal(item)}
                                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] rounded-lg transition-colors"
                                    >
                                      Review / Override
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleVerificationDecision(item.id, 'rejected', 'Rejected by admin review.')}
                                      className="px-2.5 py-1 bg-zinc-800 hover:bg-rose-600 hover:text-white text-zinc-300 text-[11px] rounded-lg transition-colors"
                                    >
                                      Reject
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-[11px] text-zinc-500">Decision Finalized</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Hardware Device Fingerprint Blacklist */}
          <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-zinc-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-500" />
                Zero-Trust Hardware Device Blacklist
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Banned hardware hashes are blocked from creating new accounts, booking rides, or signing in across the platform.
              </p>
            </div>

            {/* Ban New Device Form */}
            <form onSubmit={handleBanFingerprint} className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newBanHash}
                onChange={(e) => setNewBanHash(e.target.value)}
                placeholder="SHA-256 Hardware Fingerprint Hash..."
                className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono text-xs focus:border-amber-500 outline-none"
              />
              <input
                type="text"
                value={newBanReason}
                onChange={(e) => setNewBanReason(e.target.value)}
                placeholder="Reason (e.g. Bot attack, multiple failed OTPs)..."
                className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-xs focus:border-amber-500 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-colors shadow whitespace-nowrap flex items-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
                Ban Device
              </button>
            </form>

            {/* Banned Devices Table */}
            <div className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Hardware Fingerprint Hash</th>
                      <th className="p-4">Reason</th>
                      <th className="p-4">Banned Date</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {bannedFingerprints.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-zinc-500">
                          No hardware fingerprints currently blacklisted.
                        </td>
                      </tr>
                    ) : (
                      bannedFingerprints.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                          <td className="p-4 font-mono text-[11px] text-slate-700 dark:text-zinc-300">{b.fingerprintHash}</td>
                          <td className="p-4 text-slate-700 dark:text-zinc-300">{b.reason}</td>
                          <td className="p-4 text-slate-500 dark:text-zinc-400 text-[11px]">{new Date(b.bannedAt).toLocaleString()}</td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleUnbanFingerprint(b.id, b.fingerprintHash)}
                              className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold rounded-lg transition-colors"
                            >
                              Unban
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: AUDIT LOGS EXPLORER */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search by event type, user email, or ID..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['ALL', 'LOGIN', 'LOGOUT', 'USER_SIGNUP', 'SUBSCRIPTION_CREATED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'TOKENIZED_CARD_SAVED', 'PROFILE_UPDATE', 'ACCESS_DENIED', 'ROLE_UPDATED', 'RIDE_CREATED'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedEventType(type)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                    selectedEventType === type
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Event Type</th>
                    <th className="p-4">User</th>
                    <th className="p-4">IP & Agent</th>
                    <th className="p-4 text-right">Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {filteredAuditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500 dark:text-zinc-500">
                        No audit events matching current search.
                      </td>
                    </tr>
                  ) : (
                    filteredAuditLogs.map((log) => {
                      const isDenial = log.eventType === 'ACCESS_DENIED';
                      const isPayment = log.eventType === 'PAYMENT_SUCCESS';
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                          <td className="p-4 font-mono text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isDenial
                                ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                                : isPayment
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                            }`}>
                              {log.eventType}
                            </span>
                          </td>
                          <td className="p-4 font-medium text-slate-900 dark:text-white">
                            <div>{log.userEmail || 'System'}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{log.userId}</div>
                          </td>
                          <td className="p-4 text-[11px] text-slate-500 dark:text-zinc-400 max-w-xs truncate">
                            <div>{log.ipAddress || 'client-origin'}</div>
                            <div className="truncate text-[10px]">{log.userAgent}</div>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectLog(log)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500 hover:text-slate-950 font-bold text-[11px] transition-colors inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER & RBAC MANAGER */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-sm block text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Strict 2-Administrator Governance Policy
              </span>
              <span className="text-slate-600 dark:text-zinc-300">
                Platform administration is permanently restricted to <strong>Phuti Komape (Lead Developer)</strong> and <strong>Mpho Ramulai (OVX CEO)</strong>. Their logins are exclusively theirs. Role elevations to Admin for other accounts are blocked.
              </span>
            </div>
            <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-black text-[10px] uppercase self-start sm:self-auto shrink-0">
              2 Admins Enforced
            </span>
          </div>

          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Current Role</th>
                    <th className="p-4 text-right">Assign RBAC Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {profiles.map((user) => {
                    const isAdmin = isAuthorizedAdmin(user);
                    return (
                      <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                        <td className="p-4 font-bold text-slate-900 dark:text-white flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center font-bold text-xs ${
                            isAdmin ? 'bg-amber-500 text-slate-950 font-black ring-2 ring-amber-400/50' : 'bg-zinc-800 text-amber-400'
                          }`}>
                            {user.fullName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span>{user.fullName}</span>
                              {isAdmin && (
                                <span className="text-[10px] text-amber-500 font-bold">
                                  ({user.adminTitle || 'Authorized Admin'})
                                </span>
                              )}
                            </div>
                            {user.isStudentVerified && (
                              <span className="text-[10px] text-blue-400 font-normal">🎓 Verified Student</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-mono text-[11px]">{user.email}</td>
                        <td className="p-4 text-slate-500 dark:text-zinc-400">
                          {[user.city, user.province].filter(Boolean).join(', ') || 'Unset'}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isAdmin
                                ? 'bg-amber-500 text-slate-950'
                                : user.role === 'driver'
                                ? 'bg-blue-500/10 text-blue-500 border border-blue-500/30'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                            }`}>
                              {isAdmin ? `ADMIN: ${user.adminTitle || 'EXECUTIVE'}` : user.role}
                            </span>
                            {user.isBanned && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/15 text-rose-500 border border-rose-500/30">
                                Suspended
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          {isAdmin ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                              <Lock className="w-3 h-3" />
                              <span>Permanent Admin (Locked)</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-2">
                              <select
                                value={user.role}
                                onChange={(e) => handleRoleChange(user.id, user, e.target.value as UserRole)}
                                className="p-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold outline-none focus:ring-2 focus:ring-amber-500"
                              >
                                <option value="rider">Rider</option>
                                <option value="driver">Driver</option>
                                <option value="creator">Creator</option>
                                <option value="business">Business</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleToggleUserBan(user)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                  user.isBanned
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                    : 'bg-rose-500/10 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-500/30'
                                }`}
                              >
                                {user.isBanned ? 'Reinstate' : 'Suspend'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT CORPORATE PAYOUTS */}
      {activeTab === 'payouts' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-sm block text-amber-600 dark:text-amber-400">Designated Corporate Settlement Account</span>
              <span>All platform gateway transactions settle directly into: <strong>{settlementConfig.bankName}</strong> (Account: {settlementConfig.accountNumberMasked} | Branch: {settlementConfig.branchCode}).</span>
            </div>
            <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-black text-[10px] uppercase self-start sm:self-auto shrink-0">Direct Payouts Active</span>
          </div>

          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Settlement Reference</th>
                    <th className="p-4">Deposited Amount</th>
                    <th className="p-4">Receiving Corporate Account</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Settled Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="p-4 font-mono text-[11px] font-bold text-slate-900 dark:text-white">
                        {p.gatewayReference}
                      </td>
                      <td className="p-4 font-black text-amber-600 dark:text-amber-400 text-sm">
                        R{p.amount.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4">
                        <div className="font-semibold">{p.companyName}</div>
                        <div className="text-[10px] text-slate-500 dark:text-zinc-400">{p.bankName} ({p.accountNumberMasked})</div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 text-[10px] font-black uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          {p.status}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PCI-DSS TOKEN VAULT */}
      {activeTab === 'tokens' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-amber-400" />
              <div>
                <span className="font-bold text-white block">PCI-DSS Level 1 Compliant Card Token Storage</span>
                <span>Zero raw card numbers, CVVs, or full expiry credentials exist in this database. Only tokenized authorization handles are stored for 1-click repeat purchases.</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentMethods.map((pm) => (
              <div
                key={pm.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200 dark:border-zinc-800 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase border border-amber-500/30">
                    {pm.brand}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Tokenized</span>
                </div>

                <div className="space-y-1">
                  <div className="font-mono text-base font-black tracking-wider text-slate-900 dark:text-white">
                    •••• •••• •••• {pm.last4}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400">
                    Cardholder: {pm.cardHolderName} • Exp: {pm.expMonth}/{pm.expYear}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 text-[10px] font-mono text-zinc-400 truncate">
                  Token: {maskAuthorizationCode(pm.authorizationCode)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADMIN OVERRIDE MODAL FOR BIOMETRIC CONFIDENCE < 85% */}
      {overrideModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn overflow-y-auto"
        >
          <div className="bg-zinc-900 text-zinc-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-zinc-800 space-y-4 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-black text-white">Manual Biometric & Document Override</h3>
              </div>
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs space-y-1 text-amber-300">
              <p className="font-bold">Biometric Confidence Score: {overrideModal.biometricConfidenceScore}%</p>
              <p className="text-zinc-300">
                System threshold is 85%. Automated verification flagged this application for human administrator evaluation.
              </p>
            </div>

            <div className="text-xs space-y-2 text-zinc-300">
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-500">Applicant Name:</span>
                <span className="font-bold text-white">{overrideModal.driverName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-500">SA ID (Masked):</span>
                <span className="font-mono text-white">{overrideModal.idNumberMasked}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-500">Driver License:</span>
                <span className="font-mono text-white">{overrideModal.licenseNumber} (Exp: {overrideModal.licenseExpiryDate})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-500">Vehicle Disc & Plate:</span>
                <span className="font-mono text-white">{overrideModal.vehiclePlate} ({overrideModal.vehicleDiscNumber})</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Admin Review Justification Notes (Mandatory for Audit Trail)
              </label>
              <textarea
                rows={3}
                value={overrideNotes}
                onChange={(e) => setOverrideNotes(e.target.value)}
                placeholder="e.g. Manually inspected selfie and license photo; confirmed facial features match despite low lighting conditions..."
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:border-amber-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleVerificationDecision(overrideModal.id, 'rejected', overrideNotes || 'Rejected by admin.')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl"
              >
                Reject Application
              </button>
              <button
                type="button"
                onClick={() => handleVerificationDecision(overrideModal.id, 'approved', overrideNotes || 'Manual override approved by administrator.')}
                disabled={!overrideNotes.trim()}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-bold rounded-xl shadow"
              >
                Approve & Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JSON METADATA INSPECTION MODAL */}
      {inspectLog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn overflow-y-auto"
        >
          <div className="bg-white dark:bg-[#121215] text-slate-900 dark:text-zinc-100 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-zinc-800 space-y-4 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-500">Audit Record Inspector</span>
                <h3 className="text-base font-black text-slate-900 dark:text-white">{inspectLog.eventType}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Event ID:</span>
                <span className="font-mono font-bold">{inspectLog.id}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">User Email:</span>
                <span className="font-bold">{inspectLog.userEmail}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">Timestamp:</span>
                <span className="font-mono">{new Date(inspectLog.createdAt).toISOString()}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">
                JSONB Metadata Payload:
              </span>
              <pre className="p-4 rounded-xl bg-slate-900 text-amber-300 font-mono text-[11px] overflow-x-auto max-h-56">
                {JSON.stringify(inspectLog.metadata, null, 2)}
              </pre>
            </div>

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setInspectLog(null)}
                className="px-4 py-2 bg-amber-500 text-slate-950 font-black text-xs rounded-xl shadow"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
