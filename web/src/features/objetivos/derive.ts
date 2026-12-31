import type { Data } from '../../data/schema';

/** Com subtarefas o progresso é calculado; o estado acompanha o progresso. */
export function deriveGoal(goal: Data<'goals'>): Data<'goals'> {
  const total = goal.subtasks.length;
  if (total === 0) {
    if (goal.status === 'COMPLETED') return { ...goal, progress: 100 };
    return goal.status === 'ACTIVE' && goal.progress === 100 ? { ...goal, status: 'COMPLETED' } : goal;
  }
  const progress = Math.round((goal.subtasks.filter((s) => s.done).length / total) * 100);
  let status = goal.status;
  if (progress === 100 && status === 'ACTIVE') status = 'COMPLETED';
  else if (progress < 100 && status === 'COMPLETED') status = 'ACTIVE';
  return { ...goal, progress, status };
}

/** Alternar uma subtarefa reabre ou conclui o objetivo. */
export function toggleSubtask(goal: Data<'goals'>, id: string): Data<'goals'> {
  const subtasks = goal.subtasks.map((s) => (s.id === id ? { ...s, done: !s.done } : s));
  return deriveGoal({ ...goal, subtasks });
}
