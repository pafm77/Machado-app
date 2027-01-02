export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

export const monthName = (month: number): string => MONTHS[month - 1] ?? '';
export const shortMonth = (month: number): string => monthName(month).slice(0, 3);
export const yearMonth = (year: number, month: number): string => `${year}-${String(month).padStart(2, '0')}`;

/** Data de hoje (AAAA-MM-DD) no fuso Europe/Lisbon. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}

export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function formatDate(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** 'DD/MM/AAAA' → 'AAAA-MM-DD'; devolve null se a data não existir. */
export function parseDate(text: string): string | null {
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : null;
}

const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export const daysBetween = (from: string, to: string): number => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);

export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Soma meses mantendo o dia (limitado ao último dia do mês de destino). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

export interface YearProgress {
  percent: number;
  label: string;
}

export function progress2027(today: string = todayIso()): YearProgress {
  if (today < '2027-01-01') {
    const days = daysBetween(today, '2027-01-01');
    return { percent: 0, label: days === 1 ? 'Falta 1 dia para 2027' : `Faltam ${days} dias para 2027` };
  }
  if (today > '2027-12-31') return { percent: 100, label: '2027 concluído' };
  const elapsed = daysBetween('2027-01-01', today) + 1;
  const percent = Math.round((elapsed / 365) * 100);
  return { percent, label: `${percent}% de 2027 decorrido` };
}

/** Mês de 2027 a mostrar por omissão. */
export function defaultMonth2027(today: string = todayIso()): number {
  if (today < '2027-01-01') return 1;
  if (today > '2027-12-31') return 12;
  return Number(today.slice(5, 7));
}
