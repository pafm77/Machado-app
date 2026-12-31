// Bloqueio local por telemóvel + PIN (PBKDF2-SHA256 + salt). Protege o ecrã, não cifra os dados.
// Mantém o formato da versão anterior (mesma chave), para os PIN já criados continuarem válidos.
const PREFIX = 'machados_pin_v1_';
const RESET_KEY = 'machados_pin_reset';
const ITERATIONS = 120_000;
export const MAX_ATTEMPTS = 5;
export const LOCKOUT_MS = 30_000;
export const BACKGROUND_LOCK_MS = 5 * 60_000;

export interface PinState {
  enabled: boolean;
  normalizedPhone: string;
  saltB64: string;
  hashB64: string;
  failedAttempts: number;
  lockedUntilMs: number;
}

export type PinResult = { ok: true } | { ok: false; lockedSeconds: number; remaining: number };

const EMPTY: PinState = { enabled: false, normalizedPhone: '', saltB64: '', hashB64: '', failedAttempts: 0, lockedUntilMs: 0 };

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00351') && digits.length === 14) digits = digits.slice(5);
  else if (digits.startsWith('351') && digits.length === 12) digits = digits.slice(3);
  return digits;
}

export const isValidPhone = (normalized: string) => /^\d{9}$/.test(normalized);
export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);

export function loadPin(uid: string, storage: Storage = localStorage): PinState {
  try {
    return { ...EMPTY, ...(JSON.parse(storage.getItem(PREFIX + uid) ?? '{}') as Partial<PinState>) };
  } catch {
    return EMPTY;
  }
}

const save = (uid: string, state: PinState, storage: Storage) => storage.setItem(PREFIX + uid, JSON.stringify(state));

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function derive(uid: string, phone: string, pin: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(`${uid}|${phone}|${pin}`), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
  return toB64(new Uint8Array(bits));
}

export async function enablePin(uid: string, rawPhone: string, pin: string, storage: Storage = localStorage): Promise<void> {
  const phone = normalizePhone(rawPhone);
  if (!isValidPhone(phone)) throw new Error('Indica um número de telemóvel com 9 dígitos.');
  if (!isValidPin(pin)) throw new Error('O PIN tem de ter 4 dígitos.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  save(uid, { ...EMPTY, enabled: true, normalizedPhone: phone, saltB64: toB64(salt), hashB64: await derive(uid, phone, pin, salt) }, storage);
}

export async function verifyPin(
  uid: string, rawPhone: string, pin: string, storage: Storage = localStorage, now: () => number = Date.now,
): Promise<PinResult> {
  const state = loadPin(uid, storage);
  const wait = state.lockedUntilMs - now();
  if (wait > 0) return { ok: false, lockedSeconds: Math.ceil(wait / 1000), remaining: 0 };
  const phone = normalizePhone(rawPhone);
  // A tentativa conta antes do cálculo, para que pedidos em paralelo não contornem o limite.
  const attempts = state.failedAttempts + 1;
  const locked = attempts >= MAX_ATTEMPTS;
  save(uid, { ...state, failedAttempts: locked ? 0 : attempts, lockedUntilMs: locked ? now() + LOCKOUT_MS : 0 }, storage);
  const hash = await derive(uid, phone, pin, fromB64(state.saltB64));
  if (phone === state.normalizedPhone && hash === state.hashB64) {
    save(uid, { ...state, failedAttempts: 0, lockedUntilMs: 0 }, storage);
    return { ok: true };
  }
  return { ok: false, lockedSeconds: locked ? LOCKOUT_MS / 1000 : 0, remaining: locked ? 0 : MAX_ATTEMPTS - attempts };
}

export const clearPin = (uid: string, storage: Storage = localStorage) => storage.removeItem(PREFIX + uid);

/** "Esqueci o PIN": o PIN só é apagado depois de um novo login Google na mesma conta. */
export const requestPinReset = (uid: string) => localStorage.setItem(RESET_KEY, uid);
export function applyPinReset(uid: string): void {
  if (localStorage.getItem(RESET_KEY) !== uid) return;
  clearPin(uid);
  localStorage.removeItem(RESET_KEY);
}
