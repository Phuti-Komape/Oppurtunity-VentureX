// ============================================================================
// OVX HARDWARE & BROWSER DEVICE FINGERPRINTING
// Generates stable zero-trust hardware hashes without invasive trackers.
// Used to block repeat fraudsters and ban compromised devices across accounts.
// ============================================================================

import { sha256Hex } from './rideSecurityService';

export interface DeviceTelemetry {
  fingerprintHash: string;
  userAgent: string;
  screenResolution: string;
  timezone: string;
  language: string;
  hardwareConcurrency: number;
  canvasHash: string;
}

/**
 * Generates a non-invasive canvas drawing hash
 */
function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no-canvas';

    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('OVX-DEVICE-SEC', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('OVX-DEVICE-SEC', 4, 17);

    return canvas.toDataURL().slice(-50);
  } catch {
    return 'canvas-blocked';
  }
}

/**
 * Captures comprehensive device telemetry and computes a deterministic SHA-256 fingerprint
 */
export async function getDeviceTelemetry(): Promise<DeviceTelemetry> {
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'server';
  const language = typeof navigator !== 'undefined' ? navigator.language : 'en-ZA';
  const hardwareConcurrency = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const screenResolution =
    typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}` : '1920x1080x24';
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Johannesburg';
  const canvasHash = typeof document !== 'undefined' ? getCanvasFingerprint() : 'headless';

  const rawSeed = `${userAgent}|${screenResolution}|${timezone}|${language}|${hardwareConcurrency}|${canvasHash}`;
  const fingerprintHash = await sha256Hex(rawSeed);

  return {
    fingerprintHash,
    userAgent,
    screenResolution,
    timezone,
    language,
    hardwareConcurrency,
    canvasHash,
  };
}

/**
 * Check if the current device's fingerprint is banned
 */
export function isDeviceBanned(
  currentHash: string,
  bannedList: Array<{ fingerprintHash: string; reason: string }>
): { banned: boolean; reason?: string } {
  const found = bannedList.find((b) => b.fingerprintHash === currentHash);
  if (found) {
    return { banned: true, reason: found.reason };
  }
  return { banned: false };
}
