import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { create, remove, update } from '../../data/repo';
import { GOAL_STATUS, type Data, type Item, type Subtask } from '../../data/schema';
import { useFamily } from '../../data/store';
import { EntityDialog, type FieldSpec } from '../../ui/forms';
import { Button, Check48, IconButton } from '../../ui/kit';
import { AREAS } from './areas';
import { deriveGoal } from './derive';

export function GoalEditor({ goal, initial, onClose }: { goal?: Item<'goals'>; initial: Data<'goals'>; onClose: () => void }) {
  const { ctx, ownerOptions } = useFamily();
  const [subtasks, setSubtasks] = useState<Subtask[]>(initial.subtasks);
  const [title, setTitle] = useState('');

  const fields: FieldSpec[] = [
    { name: 'title', label: 'O que queremos alcançar?', type: 'text' },
    { name: 'area', label: 'Área', type: 'select', options: AREAS.map((a) => [a.id, `${a.number} · ${a.label}`] as const) },
    { name: 'targetDate', label: 'Até quando? (opcional)', type: 'date' },
    { name: 'estimatedCost', label: 'Quanto vai custar? (€)', type: 'money' },
    { name: 'firstStep', label: 'Qual é o primeiro passo?', type: 'text' },
    { name: 'owner', label: 'Responsável', type: 'select', options: ownerOptions },
    { name: 'status', label: 'Estado', type: 'select', options: Object.entries(GOAL_STATUS) },
    { name: 'progress', label: 'Progresso (%)', type: 'money', hidden: subtasks.length > 0 },
  ];

  const addSubtask = () => {
    if (!title.trim()) return;
    setSubtasks([...subtasks, { id: crypto.randomUUID().slice(0, 8), title: title.trim().slice(0, 100), done: false }]);
    setTitle('');
  };

  return (
    <EntityDialog
      name="goals" title={goal ? 'Editar objetivo' : 'Novo objetivo'} fields={fields}
      initial={{ ...initial, subtasks }}
      onSubmit={(data) => {
        const next = deriveGoal(data);
        return goal ? update(ctx, 'goals', goal.id, next) : create(ctx, 'goals', next);
      }}
      onDelete={goal ? () => remove(ctx, 'goals', goal.id) : undefined}
      onClose={onClose}
    >
      <fieldset className="card">
        <legend>Subtarefas</legend>
        <ul className="list">
          {subtasks.map((s) => (
            <li key={s.id} className={s.done ? 'done' : undefined}>
              <Check48 checked={s.done} label={`Concluir subtarefa: ${s.title}`} onChange={() => setSubtasks(subtasks.map((x) => x.id === s.id ? { ...x, done: !x.done } : x))} />
              <span className="row"><span>{s.title}</span></span>
              <IconButton label={`Remover subtarefa: ${s.title}`} onClick={() => setSubtasks(subtasks.filter((x) => x.id !== s.id))}><Trash2 aria-hidden size={18} /></IconButton>
            </li>
          ))}
        </ul>
        <div className="date-input">
          <input
            aria-label="Nova subtarefa" placeholder="Nova subtarefa" value={title} maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSubtask(); } }}
          />
          <Button variant="secondary" onClick={addSubtask} disabled={!title.trim() || subtasks.length >= 30}><Plus aria-hidden size={18} /> Juntar</Button>
        </div>
        {subtasks.length > 0 && <small className="muted">O progresso é calculado pelas subtarefas.</small>}
      </fieldset>
    </EntityDialog>
  );
}
