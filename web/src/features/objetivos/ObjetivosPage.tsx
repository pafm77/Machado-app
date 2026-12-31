import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ChevronLeft, Pencil, Plus } from 'lucide-react';
import { patch } from '../../data/repo';
import { defaults, GOAL_STATUS, type AreaId, type Data, type Item } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { formatDate } from '../../lib/dates';
import { formatEur } from '../../lib/money';
import { Badge, Button, Card, Check48, IconButton, Loaded, Note, PageHeader, Progress } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';
import { meta, RecordSection } from '../../ui/records';
import { AREAS, areaOf } from './areas';
import { toggleSubtask } from './derive';
import { GoalEditor } from './GoalEditor';

type Editing = { goal?: Item<'goals'>; initial: Data<'goals'> } | null;

export default function ObjetivosPage() {
  const goals = useCollection('goals');
  const [editing, setEditing] = useState<Editing>(null);
  const { areaId } = useParams();
  if (areaId) return <AreaView key={areaId} areaId={areaId} />;

  return (
    <>
      <PageHeader title="Objetivos" subtitle="11 áreas. Não é preciso ter objetivos em todas." />
      <Button onClick={() => setEditing({ initial: defaults.goals })}><Plus aria-hidden size={18} /> Novo objetivo</Button>
      <p />
      <Loaded of={[goals]}>
        <ul className="menu">
          {AREAS.map((a) => {
            const mine = goals.items.filter((g) => g.area === a.id);
            const active = mine.filter((g) => g.status === 'ACTIVE').length;
            return (
              <li key={a.id}>
                <Link to={`/objetivos/${a.id}`}>
                  <span className="number">{a.number}</span>
                  <span>{a.label}<br /><small className="muted">{active === 1 ? '1 ativo' : `${active} ativos`} · {mine.length} no total</small></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Loaded>
      {editing && <GoalEditor {...editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function AreaView({ areaId }: { areaId: string }) {
  const area = areaOf(areaId);
  const goals = useCollection('goals');
  const templates = useCollection('suggestion_templates');
  const { ctx, ownerLabel } = useFamily();
  const { run } = useFeedback();
  const [editing, setEditing] = useState<Editing>(null);
  if (!area) return <Navigate to="/objetivos" replace />;

  const order = { ACTIVE: 0, PAUSED: 1, COMPLETED: 2 };
  const mine = goals.items.filter((g) => g.area === area.id).sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title, 'pt'));
  const activeCount = mine.filter((g) => g.status === 'ACTIVE').length;
  const start = (title = '', firstStep = '') => setEditing({ initial: { ...defaults.goals, area: area.id as AreaId, title, firstStep } });

  return (
    <>
      <PageHeader title={`${area.number} · ${area.label}`} back={<Link to="/objetivos" className="btn btn-secondary"><ChevronLeft aria-hidden size={18} /> Áreas</Link>} />
      {activeCount > 3 && <Note>Há {activeCount} objetivos ativos nesta área. Menos é mais: considera pôr alguns em pausa.</Note>}
      <Card title="Objetivos" action={<IconButton label="Novo objetivo" onClick={() => start()}><Plus aria-hidden /></IconButton>}>
        <Loaded of={[goals]} empty={mine.length === 0 && 'Ainda sem objetivos nesta área.'}>
          <ul className="list">
            {mine.map((g) => (
              <li key={g.id} className={g.status === 'COMPLETED' ? 'done' : undefined}>
                <div className="row">
                  <span>{g.title}</span>
                  <Progress value={g.progress} max={100} label={`Progresso de ${g.title}`} />
                  <small>
                    <Badge strong={g.status === 'ACTIVE'}>{GOAL_STATUS[g.status]}</Badge>
                    {meta(`${g.progress}%`, ownerLabel(g.owner), g.targetDate && formatDate(g.targetDate), g.estimatedCost > 0 && formatEur(g.estimatedCost))}
                  </small>
                  {g.firstStep && <small>Primeiro passo: {g.firstStep}</small>}
                  {g.subtasks.map((s) => (
                    <span key={s.id} className="date-input">
                      <Check48 checked={s.done} label={`Concluir subtarefa: ${s.title}`} onChange={() => {
                        const next = toggleSubtask(g, s.id);
                        run(patch(ctx, 'goals', g.id, { subtasks: next.subtasks, progress: next.progress, status: next.status }));
                      }} />
                      <small style={{ alignSelf: 'center' }}>{s.title}</small>
                    </span>
                  ))}
                </div>
                <IconButton label={`Editar objetivo: ${g.title}`} onClick={() => setEditing({ goal: g, initial: g })}><Pencil aria-hidden size={18} /></IconButton>
              </li>
            ))}
          </ul>
        </Loaded>
      </Card>

      <Card title="Guião de reflexão">
        <p className="muted">Toca numa pergunta para a transformar num objetivo.</p>
        <ul className="list">
          {area.guide.map(([question, title]) => (
            <li key={question}><button type="button" className="row" onClick={() => start(title)}><span>{question}</span></button></li>
          ))}
        </ul>
      </Card>

      <RecordSection
        title="As nossas sugestões" name="suggestion_templates" noun="sugestão" empty="Junta ideias da vossa família para esta área."
        fields={[{ name: 'title', label: 'Sugestão', type: 'text' }, { name: 'firstStep', label: 'Primeiro passo (opcional)', type: 'text' }]}
        blank={{ area: area.id }}
        filter={(t) => t.area === area.id && !t.hidden}
        render={(t) => ({ title: t.title, meta: t.firstStep })}
        extra={(t) => <Button variant="secondary" onClick={() => start(t.title, t.firstStep)}>Usar</Button>}
        footer={() => templates.error ? <Note>{templates.error}</Note> : null}
      />
      {editing && <GoalEditor {...editing} onClose={() => setEditing(null)} />}
    </>
  );
}
