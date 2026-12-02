// ============================================================================
// OVX STRIPE WEBHOOK HANDLER (Vercel / Node.js Serverless Route)
// Route: /api/webhooks/stripe
// Strictly disables default JSON body parser to capture exact raw request buffer.
// Performs self-contained server-side HMAC-SHA256 verification with constant-time compare.
// ============================================================================

import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const TOLERANCE_SECONDS = 300;
const processedEvents = new Set<string>();

async function readRawBuffer(readable: any): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of readable) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyStripeHeader(
  rawBody: string,
  sigHeader: string | undefined,
  secret: string
): { valid: boolean; error?: string } {
  if (!sigHeader) {
    return { valid: false, error: 'Missing stripe-signature header' };
  }

  let timestamp = -1;
  const signatures: string[] = [];

  for (const part of sigHeader.split(',')) {
    const [key, value] = part.trim().split('=');
    if (key === 't') timestamp = parseInt(value, 10);
    if (key === 'v1' && value) signatures.push(value);
  }

  if (timestamp === -1 || Number.isNaN(timestamp) || signatures.length === 0) {
    return { valid: false, error: 'Malformed stripe-signature header' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > TOLERANCE_SECONDS) {
    return { valid: false, error: 'Webhook timestamp outside replay tolerance window' };
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');

  const matched = signatures.some((sig) => timingSafeHexEqual(sig, expected));
  if (!matched) {
    return { valid: false, error: 'Invalid webhook signature' };
  }

  return { valid: true };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Fail closed if server webhook secret is not configured in environment
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET environment variable is not configured.');
    return res.status(500).json({ error: 'Server webhook configuration error' });
  }

  const sig = req.headers['stripe-signature'] as string | undefined;

  let rawBodyString = '';
  try {
    const rawBuffer = req.rawBody ? Buffer.from(req.rawBody) : await readRawBuffer(req);
    rawBodyString = rawBuffer.toString('utf8');
  } catch (err: any) {
    console.error('[Stripe Webhook] Error reading raw body:', err);
    return res.status(400).json({ error: 'Error reading request buffer' });
  }

  const verification = verifyStripeHeader(rawBodyString, sig, webhookSecret);
  if (!verification.valid) {
    console.warn(`[Stripe Webhook] Signature Verification Failed: ${verification.error}`);
    return res.status(400).json({ error: `Webhook Error: ${verification.error}` });
  }

  try {
    const event = JSON.parse(rawBodyString);
    const eventId: string = event.id || '';
    const eventType: string = event.type || 'unknown';

    if (eventId && processedEvents.has(eventId)) {
      return res.status(200).json({ received: true, idempotentDuplicate: true, eventId });
    }
    if (eventId) processedEvents.add(eventId);

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const isActivationEvent =
      eventType === 'checkout.session.completed' ||
      eventType === 'invoice.payment_succeeded';

    if (isActivationEvent && supabaseUrl && supabaseServiceKey) {
      const dataObj = event.data?.object || {};
      const customerEmail = dataObj.customer_email || dataObj.customer_details?.email || '';
      const customerUserId = dataObj.client_reference_id || dataObj.metadata?.user_id || '';

      if (customerUserId || customerEmail) {
        const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
        let query = supabaseAdmin
          .from('profiles')
          .update({
            is_pro: true,
            subscription_tier: 'plus',
            plus_member: true,
            updated_at: new Date().toISOString(),
          });

        query = customerUserId
          ? query.eq('id', customerUserId)
          : query.eq('email', customerEmail);

        const { error } = await query;
        if (error) {
          console.error('[Stripe Webhook] Profile update error:', error.message);
        }
      }
    }

    return res.status(200).json({ received: true, eventId, eventType });
  } catch (err: any) {
    console.error('[Stripe Webhook] Processing error:', err);
    return res.status(500).json({ error: 'Webhook processing error' });
  }
}
