import { AuditEventType, AuditLogEntry } from '../types';
import { supabase, isLiveSupabaseConfigured, dbService } from './supabase';

/**
 * Captures critical application events into the audit log system.
 * Enforces audit accountability across authentication, payments, and RBAC actions.
 */
export async function logAuditEvent(
  eventType: AuditEventType,
  metadata: Record<string, any> = {},
  explicitUserId?: string,
  explicitUserEmail?: string
): Promise<AuditLogEntry> {
  const activeUser = dbService.getActiveUser();
  const userId = explicitUserId || activeUser?.id || 'anonymous';
  const userEmail = explicitUserEmail || activeUser?.email || 'unauthenticated';
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Server/Client';
  const ipAddress = 'client-origin';

  const logPayload = {
    userId,
    userEmail,
    eventType,
    ipAddress,
    userAgent,
    metadata: {
      ...metadata,
      environment: isLiveSupabaseConfigured ? 'production_supabase' : 'preview_environment',
      timestamp: new Date().toISOString(),
    },
  };

  // If live Supabase connection is enabled, insert into public.audit_logs
  if (isLiveSupabaseConfigured) {
    try {
      await supabase.from('audit_logs').insert([
        {
          user_id: userId !== 'anonymous' ? userId : null,
          event_type: eventType,
          ip_address: ipAddress,
          user_agent: userAgent,
          metadata: logPayload.metadata,
        },
      ]);
    } catch (err) {
      console.warn('Live audit log insertion fallback:', err);
    }
  }

  // Always write to resilient local state for instant Admin view
  return dbService.addAuditLog(logPayload);
}
