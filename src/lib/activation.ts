import type { CountryOverride } from '../types';

const ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes confusing I, O

/**
 * Detects country code from browser locale (equivalent to Locale.getDefault().getCountry()).
 * Returns ISO-3166 alpha-2 uppercase string if found, or '' if unreliable.
 */
export function detectLocaleCountry(): string {
  if (typeof navigator === 'undefined') return '';
  const candidates = [...(navigator.languages || []), navigator.language].filter(Boolean);
  for (const locale of candidates) {
    const parts = locale.replace('_', '-').split('-');
    if (parts.length >= 2) {
      const region = parts[parts.length - 1].toUpperCase();
      if (/^[A-Z]{2}$/.test(region)) {
        return region;
      }
    }
  }
  return '';
}

export function resolveEffectiveCountry(override: CountryOverride): {
  code: string;
  isCuba: boolean;
  source: 'auto' | 'manual';
  reliable: boolean;
} {
  if (override === 'CU') {
    return { code: 'CU', isCuba: true, source: 'manual', reliable: true };
  }
  if (override === 'INTL') {
    return { code: 'INTL', isCuba: false, source: 'manual', reliable: true };
  }
  const detected = detectLocaleCountry();
  if (!detected) {
    return { code: '', isCuba: false, source: 'auto', reliable: false };
  }
  return {
    code: detected,
    isCuba: detected === 'CU',
    source: 'auto',
    reliable: true,
  };
}

/**
 * Simple weighted check digit across 7 characters using ALPHABET.
 */
export function computeCheckChar(payload7: string): string {
  let sum = 0;
  for (let i = 0; i < payload7.length; i++) {
    const idx = ALPHABET.indexOf(payload7[i]);
    if (idx === -1) return '';
    const weight = (i % 2 === 0 ? 3 : 7) + i;
    sum += idx * weight;
  }
  return ALPHABET[(sum + 11) % ALPHABET.length];
}

export function formatActivationInput(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 8);
  if (cleaned.length <= 4) return cleaned;
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateActivationCode(raw: string): ValidationResult {
  const formatted = raw.trim().toUpperCase();
  if (!/^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(formatted)) {
    return {
      valid: false,
      reason: 'El formato debe ser XXXX-XXXX (8 letras o números).',
    };
  }
  const compact = formatted.replace('-', '');
  const payload = compact.slice(0, 7);
  const check = compact[7];

  for (const ch of compact) {
    if (!ALPHABET.includes(ch)) {
      return {
        valid: false,
        reason: 'El código contiene caracteres no válidos (evita las letras I y O).',
      };
    }
  }

  const expected = computeCheckChar(payload);
  if (check !== expected) {
    return {
      valid: false,
      reason: 'Código incorrecto. Verifica los caracteres e inténtalo de nuevo.',
    };
  }

  return { valid: true };
}

export function generateDemoActivationCode(seed = 'MS26PAY'): string {
  const safeSeed = seed
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .split('')
    .map((ch) => (ALPHABET.includes(ch) ? ch : 'X'))
    .join('')
    .padEnd(7, 'A')
    .slice(0, 7);
  const check = computeCheckChar(safeSeed);
  const full = safeSeed + check;
  return `${full.slice(0, 4)}-${full.slice(4)}`;
}

export function buildWhatsAppUrl(phone: string, cardNumber: string, codeHint?: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const message = [
    'Hola, acabo de realizar la transferencia para activar Premium en la app Mis Suscripciones.',
    cardNumber ? `Tarjeta destino: ${cardNumber}` : '',
    codeHint ? `Referencia: ${codeHint}` : '',
    'Adjunto la captura del comprobante. ¡Gracias!',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
