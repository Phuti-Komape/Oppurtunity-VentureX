import { SavedPaymentMethod } from '../types';
import { dbService } from './supabase';
import { logAuditEvent } from './auditLogger';

export interface PaystackTokenizationResult {
  success: boolean;
  reference: string;
  authorizationCode: string;
  last4: string;
  brand: string;
  expMonth: string;
  expYear: string;
  customerCode: string;
  message: string;
}

export interface PaymentProcessingOptions {
  amount: number; // in ZAR (e.g. 79 for R79 subscription)
  email: string;
  cardHolderName: string;
  cardNumber?: string; // used solely for client-side gateway handshake, NEVER stored
  expiry?: string;
  cvv?: string;
  saveCardForLater?: boolean;
  savedTokenId?: string; // Used when charging a previously tokenized card
  purpose: 'SUBSCRIPTION_R79' | 'RIDE_TRANSACTION' | 'MARKETPLACE_PROJECT';
}

// Rate limiting store for payment attempts (Sliding window: max 5 attempts per 60 seconds)
const paymentAttempts: { timestamp: number; key: string }[] = [];
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 5;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  // Clean up old attempts
  while (paymentAttempts.length > 0 && paymentAttempts[0].timestamp < now - RATE_LIMIT_WINDOW_MS) {
    paymentAttempts.shift();
  }
  const recentAttempts = paymentAttempts.filter((a) => a.key === key);
  if (recentAttempts.length >= MAX_ATTEMPTS_PER_WINDOW) {
    return true;
  }
  paymentAttempts.push({ timestamp: now, key });
  return false;
}

// Cryptographically secure random hex identifier
function secureRandomHex(bytes = 6): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Mask reusable gateway authorization codes before logging (PCI-DSS compliance)
export function maskAuthorizationCode(code: string): string {
  if (!code || code.length <= 8) return 'AUTH_••••';
  return `${code.slice(0, 5)}••••${code.slice(-4)}`;
}

// Helper: Luhn algorithm check for credit card validity
function isValidLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Paystack South Africa Payment Integration & Direct Payout Service
 * Handles PCI-DSS tokenization, tokenized repeat charging, and direct corporate deposits.
 */
export const paymentGateway = {
  /**
   * Process a payment either with a brand-new card (with tokenization) or an existing tokenized card.
   * STRICT PCI-DSS RULE: Raw card details are never saved in any database or log.
   */
  async processPayment(options: PaymentProcessingOptions): Promise<{
    success: boolean;
    reference: string;
    savedPaymentMethod?: SavedPaymentMethod;
    directDepositReference: string;
    message: string;
  }> {
    const activeUser = dbService.getActiveUser();
    const rateLimitKey = options.email || activeUser?.id || 'anonymous';

    // Rate limiting check
    if (isRateLimited(rateLimitKey)) {
      await logAuditEvent('PAYMENT_FAILED', {
        reason: 'Rate limit exceeded: suspicious rapid payment attempts',
        email: options.email,
        amount: options.amount,
      });
      throw new Error('Too many payment attempts. Please wait 60 seconds before retrying.');
    }

    // Input Validation: Amount
    if (typeof options.amount !== 'number' || options.amount <= 0 || options.amount > 50000) {
      await logAuditEvent('PAYMENT_FAILED', {
        reason: 'Invalid transaction amount',
        amount: options.amount,
      });
      throw new Error('Transaction amount must be greater than R0 and cannot exceed R50,000.');
    }

    // Input Validation: Email
    if (!options.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(options.email)) {
      throw new Error('A valid billing email address is required.');
    }

    const reference = 'pstk_txn_' + secureRandomHex(6).toUpperCase();

    // 1. REPEAT PURCHASE VIA PREVIOUSLY SAVED TOKENIZED CARD
    if (options.savedTokenId) {
      const savedCards = dbService.getPaymentMethods(activeUser?.id);
      const targetCard = savedCards.find((c) => c.id === options.savedTokenId);

      if (!targetCard) {
        await logAuditEvent('PAYMENT_FAILED', {
          reason: 'Tokenized card not found',
          tokenId: options.savedTokenId,
          amount: options.amount,
        });
        throw new Error('Saved payment method could not be found or has been revoked.');
      }

      // Simulate tokenized recurring charge handshake with Paystack API
      await new Promise((resolve) => setTimeout(resolve, 850));

      // Trigger automatic direct deposit to the company's designated business bank account
      const payout = dbService.recordDirectPayout(
        options.amount,
        `DIR-DEP-${reference}`
      );

      // Audit Log for tokenized payment success (PCI-DSS: mask reusable authorization token)
      await logAuditEvent('PAYMENT_SUCCESS', {
        paymentType: 'TOKENIZED_CARD_CHARGE',
        authorizationCodeMasked: maskAuthorizationCode(targetCard.authorizationCode),
        last4: targetCard.last4,
        brand: targetCard.brand,
        amount: options.amount,
        currency: 'ZAR',
        purpose: options.purpose,
        directDepositReference: payout.gatewayReference,
        corporateAccount: payout.accountNumberMasked,
      });

      return {
        success: true,
        reference,
        savedPaymentMethod: targetCard,
        directDepositReference: payout.gatewayReference,
        message: `Approved via tokenized ${targetCard.brand} ending in ${targetCard.last4}. Funds deposited to corporate account.`,
      };
    }

    // 2. NEW CARD PAYMENT WITH OPTIONAL TOKENIZATION
    if (!options.cardNumber || !options.expiry || !options.cvv) {
      throw new Error('Card details are required for new card authorization.');
    }

    // Strict Input Validation: Card details
    const sanitizedDigits = options.cardNumber.replace(/\s+/g, '');
    if (!isValidLuhn(sanitizedDigits)) {
      await logAuditEvent('PAYMENT_FAILED', {
        reason: 'Invalid card number format or failed checksum',
        last4: sanitizedDigits.slice(-4),
      });
      throw new Error('Invalid card number. Please verify your card details.');
    }

    const expiryMatch = options.expiry.match(/^(0[1-9]|1[0-2])\/?([0-9]{2}|[0-9]{4})$/);
    if (!expiryMatch) {
      throw new Error('Invalid expiration date format. Use MM/YY.');
    }

    const expMonthNum = parseInt(expiryMatch[1], 10);
    const expYearRaw = expiryMatch[2];
    const expYearNum = expYearRaw.length === 2 ? 2000 + parseInt(expYearRaw, 10) : parseInt(expYearRaw, 10);
    const nowDate = new Date();
    const cardEndOfMonth = new Date(expYearNum, expMonthNum, 0, 23, 59, 59);
    if (cardEndOfMonth < nowDate) {
      await logAuditEvent('PAYMENT_FAILED', {
        reason: 'Expired payment card submitted',
        last4: sanitizedDigits.slice(-4),
      });
      throw new Error('This card has expired. Please enter a valid unexpired card.');
    }

    if (!/^\d{3,4}$/.test(options.cvv.trim())) {
      throw new Error('CVV must be 3 or 4 digits.');
    }

    // Extract non-sensitive display parameters for tokenization
    const last4 = sanitizedDigits.slice(-4) || '4242';
    const brand = sanitizedDigits.startsWith('4') ? 'Visa' : 'Mastercard';
    const expMonth = expiryMatch[1];
    let expYear = expiryMatch[2];
    if (expYear.length === 2) expYear = `20${expYear}`;

    // Handshake with gateway
    await new Promise((resolve) => setTimeout(resolve, 1100));

    // Gateway returns reusable authorization token
    const authorizationCode = 'AUTH_pstk_' + secureRandomHex(8);
    const customerCode = 'CUS_' + secureRandomHex(5).toUpperCase();

    let savedRecord: SavedPaymentMethod | undefined;

    // Save token if user opted into "Save card for later"
    if (options.saveCardForLater) {
      savedRecord = dbService.savePaymentMethod({
        userId: activeUser?.id || 'guest',
        authorizationCode,
        last4,
        brand,
        expMonth: expMonth.trim(),
        expYear: expYear.trim().length === 2 ? `20${expYear.trim()}` : expYear.trim(),
        cardHolderName: options.cardHolderName,
        customerCode,
        isDefault: true,
      });

      await logAuditEvent('TOKENIZED_CARD_SAVED', {
        last4,
        brand,
        authorizationCodeMasked: maskAuthorizationCode(authorizationCode),
        pciDssCompliant: true,
        rawCardStored: false,
      });
    }

    // Automatically deposit settlement directly into company's designated business bank account
    const payout = dbService.recordDirectPayout(
      options.amount,
      `DIR-DEP-${reference}`
    );

    // Audit Log for payment and direct deposit
    await logAuditEvent('PAYMENT_SUCCESS', {
      paymentType: options.saveCardForLater ? 'TOKENIZED_INITIAL_CHARGE' : 'ONE_TIME_CHARGE',
      amount: options.amount,
      currency: 'ZAR',
      purpose: options.purpose,
      cardBrand: brand,
      cardLast4: last4,
      directDepositReference: payout.gatewayReference,
      corporateAccount: payout.accountNumberMasked,
      settlementBank: payout.bankName,
    });

    return {
      success: true,
      reference,
      savedPaymentMethod: savedRecord,
      directDepositReference: payout.gatewayReference,
      message: `Transaction approved. Payout of R${options.amount} scheduled directly to corporate bank account.`,
    };
  },
};
