// ============================================================================
// OVX SERVER-SIDE PAYMENT WEBHOOK EDGE FUNCTION
// Endpoint: /functions/v1/payment-webhook
// Runtime: Supabase Edge Functions (Deno)
// 1. Raw Request Body Buffer Capture
// 2. Cryptographic HMAC-SHA256 Signature Verification (Stripe & Paystack)
// 3. Replay-Attack Protection (300-second timestamp drift limit)
// 4. Idempotent User Subscription State Transition (is_pro: true, subscription_tier: 'plus')
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const TOLERANCE_SECONDS = 300; // 5-minute replay-attack drift window

// Ephemeral memory set for quick in-worker idempotency deduplication
const processedEventIds = new Set<string>();

/**
 * Computes an HMAC hexadecimal digest (SHA-256 or SHA-512) using Web Crypto API
 */
async function computeHmacHex(
  algorithm: 'SHA-256' | 'SHA-512',
  secret: string,
  payload: string
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  const signatureBytes = new Uint8Array(signatureBuffer);

  return Array.from(signatureBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Constant-time string equality check to prevent timing-attack exploits
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Parses Stripe signature header formatted as: t=1726772400,v1=5257a8...
 */
function parseStripeSignature(header: string): { timestamp: number; signatures: string[] } {
  const items = header.split(',');
  let timestamp = -1;
  const signatures: string[] = [];

  for (const item of items) {
    const [key, value] = item.trim().split('=');
    if (key === 't') {
      timestamp = parseInt(value, 10);
    } else if (key === 'v1' && value) {
      signatures.push(value);
    }
  }

  return { timestamp, signatures };
}

Deno.serve(async (req: Request) => {
  // Only accept POST requests for webhook notifications
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // 1. CAPTURE RAW REQUEST BODY BUFFER
    // Preserving exact raw bytes is essential for HMAC signature verification
    const rawBody = await req.text();

    const stripeHeader = req.headers.get('stripe-signature');
    const paystackHeader = req.headers.get('x-paystack-signature');

    // Retrieve server-side environment secrets (never exposed to client)
    const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') || '';
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY') || '';

    let isVerified = false;
    let eventType = '';
    let eventId = '';
    let customerEmail = '';
    let customerUserId = '';

    // 2. CRYPTOGRAPHIC SIGNATURE VERIFICATION
    if (stripeHeader && stripeWebhookSecret) {
      const { timestamp, signatures } = parseStripeSignature(stripeHeader);

      if (timestamp === -1 || signatures.length === 0) {
        return new Response(JSON.stringify({ error: 'Malformed stripe-signature header' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Replay attack check: verify timestamp is within tolerance
      const now = Math.floor(Date.now() / 1000);
      if (Math.abs(now - timestamp) > TOLERANCE_SECONDS) {
        return new Response(JSON.stringify({ error: 'Webhook timestamp drifted beyond 300-second tolerance' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Stripe signed payload format: `${timestamp}.${rawBody}`
      const signedPayload = `${timestamp}.${rawBody}`;
      const expectedSignature = await computeHmacHex('SHA-256', stripeWebhookSecret, signedPayload);

      isVerified = signatures.some((sig) => timingSafeEqual(sig.toLowerCase(), expectedSignature.toLowerCase()));

      if (!isVerified) {
        return new Response(JSON.stringify({ error: 'Invalid Stripe webhook signature' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const event = JSON.parse(rawBody);
      eventId = event.id || `evt_${Date.now()}`;
      eventType = event.type || 'unknown';

      const dataObj = event.data?.object || {};
      customerEmail = dataObj.customer_email || dataObj.customer_details?.email || '';
      customerUserId = dataObj.client_reference_id || dataObj.metadata?.user_id || '';
    } else if (paystackHeader && paystackSecretKey) {
      // Paystack signs webhooks using HMAC-SHA512 of raw request body
      const expectedSignature = await computeHmacHex('SHA-512', paystackSecretKey, rawBody);
      isVerified = timingSafeEqual(paystackHeader.toLowerCase(), expectedSignature.toLowerCase());

      if (!isVerified) {
        return new Response(JSON.stringify({ error: 'Invalid Paystack webhook signature' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const event = JSON.parse(rawBody);
      eventId = event.data?.reference || event.data?.id || `pstk_${Date.now()}`;
      eventType = event.event || 'unknown';
      customerEmail = event.data?.customer?.email || '';
      customerUserId = event.data?.metadata?.user_id || '';
    } else {
      // Missing required signature headers or secrets
      return new Response(
        JSON.stringify({
          error: 'Missing required webhook signature header (stripe-signature or x-paystack-signature)',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // 3. IDEMPOTENT PROCESSING CHECK
    if (processedEventIds.has(eventId)) {
      return new Response(
        JSON.stringify({ received: true, idempotentDuplicate: true, eventId }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    processedEventIds.add(eventId);

    // 4. SUPABASE SERVER-SIDE MUTATION (SERVICE ROLE)
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (supabaseUrl && supabaseServiceKey) {
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

      // Check for subscription-activation event types
      const isActivationEvent =
        eventType === 'checkout.session.completed' ||
        eventType === 'invoice.payment_succeeded' ||
        eventType === 'charge.success' ||
        eventType === 'subscription.create';

      if (isActivationEvent && (customerUserId || customerEmail)) {
        // Idempotently update user profile subscription status (strictly scoped by user ID or email)
        let updateQuery = supabaseAdmin
          .from('profiles')
          .update({
            is_pro: true,
            subscription_tier: 'plus',
            plus_member: true,
            updated_at: new Date().toISOString(),
          });

        if (customerUserId) {
          updateQuery = updateQuery.eq('id', customerUserId);
        } else {
          updateQuery = updateQuery.eq('email', customerEmail);
        }

        const { error: profileError } = await updateQuery;
        if (profileError) {
          console.error('[Payment Webhook] Profile update error:', profileError.message);
        }

        // Record server-side security audit log
        await supabaseAdmin.from('audit_logs').insert({
          event_type: 'PAYMENT_SUCCESS',
          metadata: {
            action: 'SERVER_WEBHOOK_SUBSCRIPTION_ACTIVATED',
            eventId,
            eventType,
            customerEmail,
            customerUserId,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }

    return new Response(
      JSON.stringify({
        received: true,
        eventId,
        eventType,
        status: 'processed_idempotently',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: 'Internal server error processing webhook', message: err.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});
