// ============================================================================
// OVX APPLICATION-WIDE XSS PREVENTION & DATA SANITIZER
// Powered by DOMPurify (Zero-Trust HTML & User Input Sanitization)
// Strictly neutralizes inline scripts, SVG vectors, eval, and event attributes.
// ============================================================================

import DOMPurify from 'dompurify';

/**
 * Strips all HTML tags and leaves clean, safe plain text
 */
export function sanitizePlainText(input: string | undefined | null): string {
  if (!input) return '';
  // Sanitize using DOMPurify with no allowed tags
  const clean = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
  return clean.trim();
}

/**
 * Sanitizes rich text content while allowing strictly safe typography formatting tags.
 * Disallows script, iframe, object, embed, style, form, input, and dangerous event handlers (onerror, onload, etc.).
 */
export function sanitizeSafeHtml(input: string | undefined | null): string {
  if (!input) return '';
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'u', 'span', 'p', 'br', 'a'],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style', 'meta', 'link'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'data', 'action'],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto|tel):/i,
  });
}

/**
 * Validates and sanitizes an external URL, blocking javascript:, data:, and vbscript: schemes.
 */
export function sanitizeUrl(input: string | undefined | null): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Sanitizes chat messages specifically, ensuring links are made external and safe.
 */
export function sanitizeChatMessage(message: string): string {
  if (!message) return '';
  // For chat, we strip all active HTML elements to prevent phishing or layout manipulation
  return sanitizePlainText(message);
}

/**
 * Validates that an input does not contain dangerous XSS injection vectors
 */
export function containsXssVectors(input: string): boolean {
  if (!input) return false;
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /vbscript:/gi,
    /data:text\/html/gi,
    /onload\s*=/gi,
    /onerror\s*=/gi,
    /onclick\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
  ];

  return xssPatterns.some((pattern) => pattern.test(input));
}
