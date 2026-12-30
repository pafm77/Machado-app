import {
  APPT_LABELS,
  CONTRACT_LABELS,
  COUPLE_LABELS,
  CYCLE_LABELS,
  FREQ_LABELS,
  MAINT_LABELS,
  MONTHS_PT,
  OWNER_LABELS,
  RECORD_LABELS,
  STATUS_LABELS,
  formatEur,
  getAreaMeta,
  type BabyAppointment,
  type BabyExpense,
  type BabyMemory,
  type BigExpense,
  type ContractItem,
  type CoupleDate,
  type Goal,
  type HomeTask,
  type ImportantRecord,
  type MaintenanceItem,
  type MonthlyReview,
  type MonthlySaving,
  type Reminder,
} from './types';

function downloadBlob(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function csvCell(v: string): string {
  return `"${(v ?? '').replace(/"/g, '""').replace(/\n/g, ' ')}"`;
}

export function exportCsv(params: {
  familyName: string;
  goals: Goal[];
  reminders: Reminder[];
  monthlySavings: MonthlySaving[];
  bigExpenses: BigExpense[];
  contracts: ContractItem[];
  babyAppointments: BabyAppointment[];
  babyMemories: BabyMemory[];
  babyExpenses: BabyExpense[];
  homeTasks: HomeTask[];
  coupleDates: CoupleDate[];
  importantRecords: ImportantRecord[];
  maintenanceItems: MaintenanceItem[];
  reviews: MonthlyReview[];
}) {
  const lines = ['Secção,Título/Descrição,Categoria/Tipo,Data/Mês,Valor (€),Estado/Notas'];
  const push = (row: string[]) => lines.push(row.map(csvCell).join(','));

  params.goals.forEach((g) => push(['Objetivo', g.title, getAreaMeta(g.area).label, g.targetDate || '', g.estimatedCost.toFixed(2), `${STATUS_LABELS[g.status]} (${g.progress}%) · ${OWNER_LABELS[g.owner]} · ${g.firstStep || ''}`]));
  params.reminders.forEach((r) => push(['Lembrete', r.title, OWNER_LABELS[r.owner], r.dueDate || '', '', r.done ? 'Concluído' : 'Pendente']));
  params.monthlySavings.forEach((s) => push(['Poupança Mensal', `Poupado: ${formatEur(s.saved)} | Inv.: ${formatEur(s.invested)} | Dívida: ${formatEur(s.debtPaid)}`, 'Finanças', s.yearMonth, (s.saved + s.invested + s.debtPaid).toFixed(2), s.notes || '']));
  params.bigExpenses.forEach((e) => push(['Grande Despesa', e.title, e.category || '', MONTHS_PT[Math.max(0, Math.min(11, e.month - 1))], e.amount.toFixed(2), e.paid ? 'Pago' : 'Previsto']));
  params.contracts.forEach((c) => push([CONTRACT_LABELS[c.kind], c.title, CYCLE_LABELS[c.billingCycle], c.renewalDate || '', c.cost.toFixed(2), c.notes || '']));
  params.babyAppointments.forEach((a) => push([`Bebé - ${APPT_LABELS[a.kind]}`, a.title, '', a.date || '', '', `${a.completed ? 'Concluído' : 'Pendente'} · ${a.notes || ''}`]));
  params.babyMemories.forEach((m) => push(['Bebé - Memória', m.text, '', `${MONTHS_PT[Math.max(0, Math.min(11, m.month - 1))]} ${m.year}`, '', '']));
  params.babyExpenses.forEach((e) => push(['Bebé - Despesa', e.title, '', MONTHS_PT[Math.max(0, Math.min(11, e.month - 1))], e.amount.toFixed(2), e.purchased ? 'Comprado' : 'Previsto']));
  params.homeTasks.forEach((t) => push(['Tarefa da Casa', t.title, `${FREQ_LABELS[t.frequency]} · ${OWNER_LABELS[t.owner]}`, t.room || '', '', t.done ? 'Concluída' : 'Pendente']));
  params.coupleDates.forEach((d) => push([`Agenda - ${COUPLE_LABELS[d.kind]}`, d.title, d.who || '', d.date || '', '', d.notes || '']));
  params.importantRecords.forEach((rec) => push([RECORD_LABELS[rec.kind], rec.title, rec.phone || rec.reference || '', rec.expiryDate || '', '', rec.notes || '']));
  params.maintenanceItems.forEach((m) => push([`Manutenção - ${MAINT_LABELS[m.kind]}`, m.title, '', m.dueDate || '', m.estimatedCost.toFixed(2), `${m.completed ? 'Concluída' : 'Pendente'} · ${m.notes || ''}`]));
  params.reviews.forEach((r) => push(['Revisão Mensal', `Correu bem: ${r.wentWell || ''}`, `A ajustar: ${r.toAdjust || ''}`, r.yearMonth, '', '']));

  const slug = params.familyName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'machados_family';
  downloadBlob(`${slug}_dados_2027.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
}

function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function nextDayCompact(iso: string): { start: string; end: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const start = iso.replace(/-/g, '');
  d.setUTCDate(d.getUTCDate() + 1);
  const end = d.toISOString().slice(0, 10).replace(/-/g, '');
  return { start, end };
}

export function exportIcs(params: {
  familyName: string;
  goals: Goal[];
  reminders: Reminder[];
  contracts: ContractItem[];
  babyAppointments: BabyAppointment[];
  coupleDates: CoupleDate[];
  importantRecords: ImportantRecord[];
  maintenanceItems: MaintenanceItem[];
}): number {
  const events: { date: string; summary: string; desc: string }[] = [];
  params.goals.forEach((g) => g.targetDate && events.push({ date: g.targetDate, summary: `Objetivo: ${g.title}`, desc: `${getAreaMeta(g.area).label} · ${g.firstStep || ''}` }));
  params.reminders.filter((r) => !r.done && r.dueDate).forEach((r) => events.push({ date: r.dueDate!, summary: `Lembrete: ${r.title}`, desc: `Responsável: ${OWNER_LABELS[r.owner]}` }));
  params.contracts.forEach((c) => c.renewalDate && events.push({ date: c.renewalDate, summary: `Renovação ${CONTRACT_LABELS[c.kind]}: ${c.title}`, desc: `${formatEur(c.cost)} (${CYCLE_LABELS[c.billingCycle]})` }));
  params.babyAppointments.filter((a) => !a.completed && a.date).forEach((a) => events.push({ date: a.date!, summary: `Bebé (${APPT_LABELS[a.kind]}): ${a.title}`, desc: a.notes || '' }));
  params.coupleDates.forEach((d) => d.date && events.push({ date: d.date, summary: `${COUPLE_LABELS[d.kind]}: ${d.title}`, desc: [d.who, d.notes].filter(Boolean).join(' · ') }));
  params.importantRecords.filter((r) => r.kind === 'DOCUMENTO' && r.expiryDate).forEach((r) => events.push({ date: r.expiryDate!, summary: `Validade documento: ${r.title}`, desc: r.notes || '' }));
  params.maintenanceItems.filter((m) => !m.completed && m.dueDate).forEach((m) => events.push({ date: m.dueDate!, summary: `Manutenção (${MAINT_LABELS[m.kind]}): ${m.title}`, desc: m.notes || '' }));

  if (events.length === 0) return 0;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MachadosFamily//Planeamento Familiar 2027//PT',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${params.familyName} — Machado's Family`,
    'X-WR-TIMEZONE:Europe/Lisbon',
  ];

  events.forEach((ev, idx) => {
    const span = nextDayCompact(ev.date);
    if (!span) return;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${Date.now()}-${idx}@machadosfamily.local`);
    lines.push(`DTSTART;VALUE=DATE:${span.start}`);
    lines.push(`DTEND;VALUE=DATE:${span.end}`);
    lines.push(`SUMMARY:${icsEscape(ev.summary)}`);
    if (ev.desc) lines.push(`DESCRIPTION:${icsEscape(ev.desc)}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');

  downloadBlob('machados_family_datas_2027.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
  return events.length;
}
