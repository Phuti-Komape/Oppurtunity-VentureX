import React, { useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  X,
  Navigation,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { Booking, Ride, UserProfile } from '../types';
import { dbService } from '../services/supabase';
import { captureCurrentCoordinates } from '../services/rideSecurityService';

interface RideCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  ride: Ride;
  currentUser: UserProfile;
  transientClearPin?: string | null;
  onCheckInCompleted: (updatedBooking: Booking) => void;
}

export const RideCheckInModal: React.FC<RideCheckInModalProps> = ({
  isOpen,
  onClose,
  booking,
  ride,
  currentUser,
  transientClearPin,
  onCheckInCompleted,
}) => {
  const isDriver = ride.driverId === currentUser.id || currentUser.role === 'admin';
  const isPassenger = booking.passengerId === currentUser.id;

  const [enteredPin, setEnteredPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [geofenceNotice, setGeofenceNotice] = useState<string | null>(null);
  const [capturedGps, setCapturedGps] = useState<{ latitude: number; longitude: number } | null>(null);

  if (!isOpen) return null;

  const handleDriverVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setGeofenceNotice(null);

    if (enteredPin.length !== 4) {
      setErrorMessage('Please enter the full 4-digit boarding PIN.');
      return;
    }

    setLoading(true);

    try {
      // 1. Capture Device GPS coordinates at moment of boarding
      const coords = await captureCurrentCoordinates();
      setCapturedGps({ latitude: coords.latitude, longitude: coords.longitude });

      // 2. Perform zero-trust SHA-256 PIN hash verification & booking update
      const result = await dbService.checkInBooking(booking.id, enteredPin, {
        latitude: coords.latitude,
        longitude: coords.longitude,
      });

      if (!result.success) {
        setErrorMessage(result.message);
        setLoading(false);
        return;
      }

      setSuccessMessage(result.message);
      if (result.geofenceWarning) {
        setGeofenceNotice(result.geofenceWarning);
      }

      // Log Security Audit Event
      dbService.addAuditLog({
        userId: currentUser.id,
        userEmail: currentUser.email,
        eventType: 'RIDE_CREATED',
        metadata: {
          action: 'PASSENGER_BOARDED_VERIFIED',
          bookingId: booking.id,
          rideId: ride.id,
          passengerId: booking.passengerId,
          coords: { latitude: coords.latitude, longitude: coords.longitude },
          geofenceWarning: result.geofenceWarning || null,
        },
      });

      setTimeout(() => {
        setLoading(false);
        if (result.booking) {
          onCheckInCompleted(result.booking);
        }
      }, 1000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error processing check-in.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Trip Integrity & Boarding Check-In</h2>
              <p className="text-xs text-zinc-400">Cryptographic PIN & Geofence GPS Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-zinc-200 overflow-y-auto flex-1">
          {/* Trip Summary Card */}
          <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">Route:</span>
              <span className="text-white font-semibold">
                {ride.origin.split(',')[0]} → {ride.destination.split(',')[0]}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Driver:</span>
              <span className="text-zinc-300">{ride.driverName}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Passenger:</span>
              <span className="text-zinc-300">{booking.passengerName}</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800">
              <span className="text-zinc-400">Status:</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                  booking.status === 'BOARDED'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                {booking.status}
              </span>
            </div>
          </div>

          {/* Feedback Messages */}
          {errorMessage && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2.5 text-red-400 text-xs">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start gap-2.5 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {geofenceNotice && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2.5 text-amber-400 text-xs">
              <Navigation className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{geofenceNotice}</span>
            </div>
          )}

          {/* PASSENGER PERSPECTIVE: View 4-Digit Boarding OTP */}
          {isPassenger && (
            <div className="space-y-4">
              <div className="p-5 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 border border-amber-500/30 rounded-2xl text-center space-y-3">
                <p className="text-xs text-amber-400 uppercase tracking-wider font-semibold">
                  Your In-Person Boarding PIN
                </p>
                {transientClearPin ? (
                  <>
                    <div className="text-4xl font-extrabold tracking-widest text-amber-400 font-mono py-2">
                      {transientClearPin}
                    </div>
                    <p className="text-xs text-amber-400/80">
                      Active Session Passcode (Transient Memory Only)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-3xl font-extrabold tracking-widest text-amber-400 font-mono py-2">
                      ••••
                    </div>
                    <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                      Cryptographically protected by salted SHA-256 hash. Cleartext PIN is kept exclusively in transient memory during active booking and never saved to persistent storage.
                    </p>
                  </>
                )}
                <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                  Provide this 4-digit code verbally to your driver when boarding. The driver will enter it to verify your ticket and start the trip.
                </p>
              </div>

              <div className="p-3 bg-zinc-950/40 border border-zinc-800 rounded-xl flex items-center gap-3 text-xs text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Protected by zero-trust salted SHA-256 hash security. Only valid passenger PIN input unlocks departure.
                </span>
              </div>
            </div>
          )}

          {/* DRIVER PERSPECTIVE: Enter Passenger PIN */}
          {isDriver && booking.status !== 'BOARDED' && (
            <form onSubmit={handleDriverVerify} className="space-y-4">
              <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-xl space-y-2">
                <h4 className="text-xs font-semibold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-500" />
                  Ask Passenger For 4-Digit Boarding Code
                </h4>
                <p className="text-xs text-zinc-400">
                  Verify the passenger is seated. Entering their 4-digit PIN records the GPS location timestamp and activates the ride to IN_PROGRESS.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Enter 4-Digit Passenger PIN
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={enteredPin}
                  onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4-digit PIN"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-center text-2xl font-mono tracking-widest text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {capturedGps && (
                <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    GPS Logged: {capturedGps.latitude.toFixed(4)}, {capturedGps.longitude.toFixed(4)}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={enteredPin.length !== 4 || loading}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold text-xs rounded-xl transition-colors shadow-lg flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Boarding PIN & GPS...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Boarding & Start Trip</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Already Boarded State */}
          {booking.status === 'BOARDED' && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-sm font-semibold text-emerald-400">Boarding Complete</h3>
              <p className="text-xs text-zinc-300">
                Passenger was checked in at{' '}
                <span className="font-mono text-zinc-200">
                  {booking.checkedInAt ? new Date(booking.checkedInAt).toLocaleTimeString() : 'Just now'}
                </span>
                . The trip is now in progress.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
