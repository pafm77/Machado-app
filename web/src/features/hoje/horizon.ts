import { AGENDA_KINDS, APPOINTMENT_KINDS, CONTRACT_KINDS, MAINTENANCE_KINDS, type Item } from '../../data/schema';
import { addMonths } from '../../lib/dates';

export interface HorizonEvent {
  id: string;
  date: string;
  title: string;
  kind: string;
  overdue: boolean;
  to: string;
}

export interface HorizonSources {
  appointments: Item<'baby_appointments'>[];
  contracts: Item<'contracts'>[];
  agenda: Item<'couple_dates'>[];
  records: Item<'important_records'>[];
  maintenance: Item<'maintenance_items'>[];
}

/** Próxima renovação a partir de hoje, avançando pelo ciclo do contrato. */
export function nextRenewal(date: string, cycle: 'MENSAL' | 'ANUAL', today: string): string {
  const step = cycle === 'MENSAL' ? 1 : 12;
  let next = date;
  for (let i = 1; next < today && i <= 1200; i += 1) next = addMonths(date, step * i);
  return next;
}

/** Eventos com data: os futuros e os pendentes em atraso (consultas, documentos e manutenções). */
export function buildHorizon(src: HorizonSources, today: string): HorizonEvent[] {
  const events: HorizonEvent[] = [];
  const add = (id: string, date: string, title: string, kind: string, to: string) =>
    events.push({ id, date, title, kind, to, overdue: date < today });

  for (const a of src.appointments) if (a.date && !a.completed) add(a.id, a.date, a.title, APPOINTMENT_KINDS[a.kind], '/bebe');
  for (const c of src.contracts) {
    if (c.renewalDate) {
      add(c.id, nextRenewal(c.renewalDate, c.billingCycle, today), c.title, `Renovação · ${CONTRACT_KINDS[c.kind]}`, '/financas');
    }
  }
  for (const d of src.agenda) if (d.date && d.date >= today) add(d.id, d.date, d.title, AGENDA_KINDS[d.kind], '/mais/agenda');
  for (const r of src.records) if (r.expiryDate) add(r.id, r.expiryDate, r.title, 'Validade', '/mais/contactos');
  for (const m of src.maintenance) {
    if (m.dueDate && !m.completed) add(m.id, m.dueDate, m.title, `Manutenção · ${MAINTENANCE_KINDS[m.kind]}`, '/mais/manutencao');
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}
