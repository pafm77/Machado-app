import { useCollection } from '../../data/store';
import { todayIso } from '../../lib/dates';
import { buildHorizon } from './horizon';

export function useHorizon() {
  const appointments = useCollection('baby_appointments');
  const contracts = useCollection('contracts');
  const agenda = useCollection('couple_dates');
  const records = useCollection('important_records');
  const maintenance = useCollection('maintenance_items');
  return {
    snapshots: [appointments, contracts, agenda, records, maintenance],
    events: buildHorizon({
      appointments: appointments.items, contracts: contracts.items, agenda: agenda.items,
      records: records.items, maintenance: maintenance.items,
    }, todayIso()),
  };
}
