import { useCollection } from '../../data/store';
import type { AllData } from './report';

export function useAllData() {
  // Ordem fixa de hooks: uma subscrição por coleção.
  const all = {
    goals: useCollection('goals'), reminders: useCollection('reminders'), finance_targets: useCollection('finance_targets'),
    monthly_savings: useCollection('monthly_savings'), big_expenses: useCollection('big_expenses'), contracts: useCollection('contracts'),
    baby_profile: useCollection('baby_profile'), baby_appointments: useCollection('baby_appointments'),
    baby_memories: useCollection('baby_memories'), baby_expenses: useCollection('baby_expenses'), baby_checklist: useCollection('baby_checklist'),
    shopping: useCollection('shopping'), meals: useCollection('meals'), family_recipes: useCollection('family_recipes'),
    home_tasks: useCollection('home_tasks'), couple_dates: useCollection('couple_dates'), important_records: useCollection('important_records'),
    maintenance_items: useCollection('maintenance_items'), monthly_reviews: useCollection('monthly_reviews'),
    suggestion_templates: useCollection('suggestion_templates'),
  };
  const snapshots = Object.values(all);
  return {
    snapshots,
    ready: snapshots.every((s) => !s.loading && !s.error),
    data: Object.fromEntries(Object.entries(all).map(([name, s]) => [name, s.items])) as AllData,
  };
}
