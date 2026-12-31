import type { CalendarEvent } from '../../lib/ics';
import { todayIso } from '../../lib/dates';
import { buildHorizon } from '../hoje/horizon';
import type { AllData } from './report';

export function calendarEvents(data: AllData, today: string = todayIso()): CalendarEvent[] {
  const horizon = buildHorizon({
    appointments: data.baby_appointments, contracts: data.contracts, agenda: data.couple_dates,
    records: data.important_records, maintenance: data.maintenance_items,
  }, today);
  return [
    ...horizon.map((e) => ({ uid: e.id, date: e.date, title: `${e.kind}: ${e.title}` })),
    ...data.reminders.filter((r) => r.dueDate && !r.done).map((r) => ({ uid: r.id, date: r.dueDate, title: `Lembrete: ${r.title}` })),
  ];
}
