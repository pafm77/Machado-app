// Local Phone + 4-digit PIN lock backed by Web Crypto PBKDF2-SHA256 (120,000 iterations + salt).
// Never stores plaintext PINs. Provides quick local protection on top of Google Authentication.

const STORAGE_PREFIX = 'machados_pin_v1_';
const PBKDF2_ITERATIONS = 120_000;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

export interface PinLockState {
  configured: boolean;
  enabled: boolean;
  normalizedPhone: string;
  saltB64: string;
  hashB64: string;
  failedAttempts: number;
  lockedUntilMs: number;
}

export type PinVerifyOutcome =
  | { ok: true }
  | { ok: false; lockedSeconds: number; remainingAttempts?: number };

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00351') && digits.length === 14) digits = digits.slice(5);
  else if (digits.startsWith('351') && digits.length === 12) digits = digits.slice(3);
  return digits;
}

export function isValidPhone(normalized: string): boolean {
  return normalized.length >= 9 && normalized.length <= 15;
}

export function formatPhoneDisplay(normalized: string): string {
  if (normalized.length === 9) {
    return `${normalized.slice(0, 3)} ${normalized.slice(3, 6)} ${normalized.slice(6, 9)}`;
  }
  return normalized;
}

export function maskPhoneDisplay(normalized: string): string {
  if (normalized.length < 4) return normalized;
  return `+351 ••• ••• ${normalized.slice(-3)}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function deriveHash(uid: string, normalizedPhone: string, pin: string, salt: Uint8Array): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(`${uid}|${normalizedPhone}|${pin}`),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

export function loadPinState(uid: string): PinLockState {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + uid);
    if (!raw) {
      return { configured: false, enabled: false, normalizedPhone: '', saltB64: '', hashB64: '', failedAttempts: 0, lockedUntilMs: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<PinLockState>;
    return {
      configured: Boolean(parsed.configured),
      enabled: Boolean(parsed.enabled),
      normalizedPhone: parsed.normalizedPhone || '',
      saltB64: parsed.saltB64 || '',
      hashB64: parsed.hashB64 || '',
      failedAttempts: Number(parsed.failedAttempts || 0),
      lockedUntilMs: Number(parsed.lockedUntilMs || 0),
    };
  } catch {
    return { configured: false, enabled: false, normalizedPhone: '', saltB64: '', hashB64: '', failedAttempts: 0, lockedUntilMs: 0 };
  }
}

function savePinState(uid: string, state: PinLockState): void {
  localStorage.setItem(STORAGE_PREFIX + uid, JSON.stringify(state));
}

export async function configurePinLock(uid: string, rawPhone: string, pin: string): Promise<PinLockState> {
  const normalizedPhone = normalizePhone(rawPhone);
  if (!isValidPhone(normalizedPhone)) {
    throw new Error('Indica um número de telemóvel válido (mínimo 9 dígitos).');
  }
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('O PIN deve ter exatamente 4 dígitos.');
  }
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hash = await deriveHash(uid, normalizedPhone, pin, salt);
  const next: PinLockState = {
    configured: true,
    enabled: true,
    normalizedPhone,
    saltB64: bytesToBase64(salt),
    hashB64: bytesToBase64(hash),
    failedAttempts: 0,
    lockedUntilMs: 0,
  };
  savePinState(uid, next);
  return next;
}

export function skipPinLock(uid: string): PinLockState {
  const current = loadPinState(uid);
  const next: PinLockState = { ...current, configured: true, enabled: false, failedAttempts: 0, lockedUntilMs: 0 };
  savePinState(uid, next);
  return next;
}

export function disablePinLock(uid: string): PinLockState {
  const current = loadPinState(uid);
  const next: PinLockState = { ...current, configured: true, enabled: false, failedAttempts: 0, lockedUntilMs: 0 };
  savePinState(uid, next);
  return next;
}

export function clearPinLock(uid: string): void {
  localStorage.removeItem(STORAGE_PREFIX + uid);
}

export async function verifyPinLock(uid: string, rawPhone: string, pin: string): Promise<PinVerifyOutcome> {
  const state = loadPinState(uid);
  const now = Date.now();
  if (state.lockedUntilMs > now) {
    return { ok: false, lockedSeconds: Math.max(1, Math.ceil((state.lockedUntilMs - now) / 1000)) };
  }
  if (!state.normalizedPhone || !state.saltB64 || !state.hashB64) {
    return { ok: false, lockedSeconds: 0, remainingAttempts: MAX_ATTEMPTS };
  }
  const inputPhone = normalizePhone(rawPhone);
  const salt = base64ToBytes(state.saltB64);
  const storedHash = base64ToBytes(state.hashB64);
  const candidate = await deriveHash(uid, inputPhone, pin, salt);

  if (inputPhone === state.normalizedPhone && timingSafeEqual(candidate, storedHash)) {
    savePinState(uid, { ...state, failedAttempts: 0, lockedUntilMs: 0 });
    return { ok: true };
  }
  const nextAttempts = state.failedAttempts + 1;
  if (nextAttempts >= MAX_ATTEMPTS) {
    savePinState(uid, { ...state, failedAttempts: 0, lockedUntilMs: now + LOCKOUT_MS });
    return { ok: false, lockedSeconds: Math.ceil(LOCKOUT_MS / 1000) };
  }
  savePinState(uid, { ...state, failedAttempts: nextAttempts });
  return { ok: false, lockedSeconds: 0, remainingAttempts: MAX_ATTEMPTS - nextAttempts };
}
