export const MAX_AMOUNT = 10_000_000;

const formatter = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });

export const formatEur = (value: number): string => formatter.format(Number.isFinite(value) ? value : 0);

/** Aceita '1234', '12,50', '1.234,56' e '1 234,56 €'. Devolve null se for inválido ou fora dos limites. */
export function parseEur(text: string): number | null {
  let s = text.replace(/[\s€]/g, '');
  if (s === '') return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n <= MAX_AMOUNT ? n : null;
}

export const amountToInput = (value: number): string => (value ? String(value).replace('.', ',') : '');

export const sum = <T>(items: readonly T[], pick: (item: T) => number): number =>
  Math.round(items.reduce((total, item) => total + pick(item), 0) * 100) / 100;
