import {
  AGENDA_KINDS, APPOINTMENT_KINDS, BAG, BILLING, CONTRACT_KINDS, FREQUENCIES, GOAL_STATUS, MAINTENANCE_KINDS,
  RECORD_KINDS, type CollectionName, type Item, type Owner,
} from '../../data/schema';
import { formatDate, monthName } from '../../lib/dates';
import { formatEur } from '../../lib/money';
import type { Cell } from '../../lib/csv';
import { areaOf } from '../objetivos/areas';
import { WEEK } from './week';

export type AllData = { [N in CollectionName]: Item<N>[] };

export interface Row { title: string; type?: string; date?: string; amount?: number; state?: string; notes?: string }
export interface Section { title: string; rows: Row[] }

const month = (value: string) => `${monthName(Number(value.slice(5, 7)))} ${value.slice(0, 4)}`;
const join = (...parts: (string | false)[]) => parts.filter(Boolean).join(' · ');

/** Uma única descrição dos dados, usada no CSV e na retrospetiva em PDF. */
export function buildReport(d: AllData, owner: (o: Owner) => string): Section[] {
  const t = d.finance_targets.find((x) => x.id === '2027');
  const sections: Section[] = [
    { title: 'Objetivos', rows: d.goals.map((g) => ({ title: g.title, type: areaOf(g.area)?.label, date: formatDate(g.targetDate), amount: g.estimatedCost, state: `${GOAL_STATUS[g.status]} (${g.progress}%)`, notes: join(owner(g.owner), g.firstStep, g.subtasks.map((s) => `[${s.done ? 'x' : ' '}] ${s.title}`).join(', ')) })) },
    { title: 'Metas financeiras', rows: t ? ([
      ['Poupança mensal alvo', t.monthlySaving], ['Meta final 2027', t.yearEndTotal], ['Saldo de partida da poupança', t.currentSaved],
      ['Meta do fundo de emergência', t.emergencyFund], ['Fundo de emergência atual', t.currentEmergencyFund],
      ['Meta de investimentos', t.investment], ['Saldo de partida investido', t.currentInvestment],
      ['Dívida a amortizar', t.debtPayoff], ['Já amortizado antes dos registos', t.currentDebtPaid],
    ] as const).map(([title, amount]) => ({ title, amount })) : [] },
    { title: 'Registo mensal', rows: [...d.monthly_savings].sort((a, b) => a.yearMonth.localeCompare(b.yearMonth)).flatMap((m) => ([['Poupado', m.saved], ['Investido', m.invested], ['Dívida paga', m.debtPaid]] as const).map(([title, amount]) => ({ title, date: month(m.yearMonth), amount, notes: title === 'Poupado' ? m.notes : '' }))) },
    { title: 'Grandes despesas', rows: d.big_expenses.map((e) => ({ title: e.title, type: e.category, date: monthName(e.month), amount: e.amount, state: e.paid ? 'Pago' : 'Previsto' })) },
    { title: 'Contratos e renovações', rows: d.contracts.map((c) => ({ title: c.title, type: `${CONTRACT_KINDS[c.kind]} ${BILLING[c.billingCycle]}`, date: formatDate(c.renewalDate), amount: c.cost, notes: c.notes })) },
    { title: 'Perfil da bebé', rows: d.baby_profile.filter((p) => p.id === 'current' || !d.baby_profile.some((x) => x.id === 'current')).map((p) => ({ title: 'Perfil', notes: join(p.clothingSize && `Roupa: ${p.clothingSize}`, p.diaperSize && `Fralda: ${p.diaperSize}`, p.introducedFoods && `Alimentos: ${p.introducedFoods}`, p.allergiesNotes && `Alergias: ${p.allergiesNotes}`) })) },
    { title: 'Consultas e vacinas', rows: d.baby_appointments.map((a) => ({ title: a.title, type: APPOINTMENT_KINDS[a.kind], date: formatDate(a.date), state: a.completed ? 'Realizada' : 'Pendente', notes: a.notes })) },
    { title: 'Memórias', rows: [...d.baby_memories].sort((a, b) => a.year - b.year || a.month - b.month).map((m) => ({ title: m.text, date: `${monthName(m.month)} ${m.year}` })) },
    { title: 'Despesas da bebé', rows: d.baby_expenses.map((e) => ({ title: e.title, date: monthName(e.month), amount: e.amount, state: e.purchased ? 'Comprado' : 'Previsto' })) },
    { title: 'Mala da bebé', rows: d.baby_checklist.map((i) => ({ title: i.title, type: BAG[i.category], state: i.packed ? 'Pronto' : 'Por preparar' })) },
    { title: 'Lembretes', rows: d.reminders.map((r) => ({ title: r.title, date: formatDate(r.dueDate), state: r.done ? 'Concluído' : 'Pendente', notes: owner(r.owner) })) },
    { title: 'Compras', rows: d.shopping.map((i) => ({ title: i.name, notes: i.quantity, state: i.checked ? 'Comprado' : 'Por comprar' })) },
    { title: 'Ementa semanal', rows: WEEK.flatMap(([key, label]) => d.meals.filter((m) => m.id === key).map((m) => ({ title: label, notes: join(m.lunch && `Almoço: ${m.lunch}`, m.dinner && `Jantar: ${m.dinner}`) }))) },
    { title: 'Receitas', rows: d.family_recipes.map((r) => ({ title: r.title, type: r.freezable ? 'Dá para congelar' : '', notes: join(r.ingredients.join(', '), r.notes) })) },
    { title: 'Tarefas da casa', rows: d.home_tasks.map((x) => ({ title: x.title, type: FREQUENCIES[x.frequency], state: x.done ? 'Concluída' : 'Pendente', notes: join(x.room, owner(x.owner)) })) },
    { title: 'Agenda e apoio', rows: d.couple_dates.map((c) => ({ title: c.title, type: AGENDA_KINDS[c.kind], date: formatDate(c.date), notes: join(c.who && `Com ${c.who}`, c.notes) })) },
    { title: 'Contactos e documentos', rows: d.important_records.map((r) => ({ title: r.title, type: RECORD_KINDS[r.kind], date: formatDate(r.expiryDate), notes: join(r.phone, r.reference, r.notes) })) },
    { title: 'Manutenção', rows: d.maintenance_items.map((m) => ({ title: m.title, type: MAINTENANCE_KINDS[m.kind], date: formatDate(m.dueDate), amount: m.estimatedCost, state: m.completed ? 'Concluída' : 'Pendente', notes: m.notes })) },
    { title: 'Revisão mensal', rows: [...d.monthly_reviews].sort((a, b) => a.yearMonth.localeCompare(b.yearMonth)).map((r) => ({ title: month(r.yearMonth), notes: join(r.wentWell && `Correu bem: ${r.wentWell}`, r.toAdjust && `A ajustar: ${r.toAdjust}`) })) },
    { title: 'Sugestões da família', rows: d.suggestion_templates.map((s) => ({ title: s.title, type: areaOf(s.area)?.label, notes: s.firstStep })) },
  ];
  return sections.filter((s) => s.rows.length > 0);
}

export const reportToRows = (sections: Section[]): Cell[][] => [
  ['Secção', 'Título', 'Categoria', 'Data', 'Valor (€)', 'Estado', 'Notas'],
  ...sections.flatMap((s) => s.rows.map((r) => [s.title, r.title, r.type ?? '', r.date ?? '', r.amount ?? '', r.state ?? '', r.notes ?? ''])),
];

export const describeRow = (r: Row) =>
  join(r.type ?? '', r.date ?? '', r.amount !== undefined && formatEur(r.amount), r.state ?? '', r.notes ?? '');
