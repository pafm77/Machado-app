import type { Data, Item } from '../../data/schema';
import { sum } from '../../lib/money';

export function financeTotals(targets: Data<'finance_targets'>, months: Item<'monthly_savings'>[]) {
  const year = months.filter((m) => m.yearMonth.startsWith('2027-'));
  const saved = sum(year, (m) => m.saved);
  const invested = sum(year, (m) => m.invested);
  const debt = sum(year, (m) => m.debtPaid);
  const total = (base: number, extra: number) => Math.round((base + extra) * 100) / 100;
  return {
    goals: [
      { label: 'Total no fim do ano', current: total(targets.currentSaved, saved), target: targets.yearEndTotal },
      { label: 'Fundo de emergência', current: targets.currentEmergencyFund, target: targets.emergencyFund },
      { label: 'Investimento', current: total(targets.currentInvestment, invested), target: targets.investment },
      { label: 'Amortização de dívida', current: total(targets.currentDebtPaid, debt), target: targets.debtPayoff },
    ],
    saved,
  };
}

export const annualCost = (contracts: Item<'contracts'>[]) =>
  sum(contracts, (c) => (c.billingCycle === 'MENSAL' ? c.cost * 12 : c.cost));
