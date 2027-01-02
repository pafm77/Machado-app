import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ChevronLeft, ChevronRight, Pencil, Plus, Target } from 'lucide-react';
import { patch } from '../../data/repo';
import { defaults, GOAL_STATUS, type AreaId, type Data, type Item } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { formatDate } from '../../lib/dates';
import { formatEur } from '../../lib/money';
import { Badge, Button, Check48, Empty, IconButton, Loaded, Note, PageHeader, Progress, Section } from '../../ui/kit';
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
      <PageHeader eyebrow="11 áreas" title="Objetivos" subtitle="Não é preciso ter objetivos em todas." />
      <div className="section"><Button onClick={() => setEditing({ initial: defaults.goals })}><Plus aria-hidden size={18} /> Novo objetivo</Button></div>
      <Loaded of={[goals]}>
        <ul className="areas">
          {AREAS.map((a) => {
            const mine = goals.items.filter((g) => g.area === a.id);
            const active = mine.filter((g) => g.status === 'ACTIVE').length;
            return (
              <li key={a.id}>
                <Link to={`/objetivos/${a.id}`} className={active ? 'lit has' : 'lit'}>
                  <span className="num">{a.number}</span>
                  <span>{a.label}<br /><small>{mine.length === 0 ? 'Por começar' : `${active === 1 ? '1 ativo' : `${active} ativos`} · ${mine.length} no total`}</small>
                    <span className="more" aria-hidden="true">{mine.find((g) => g.status === 'ACTIVE')?.title ?? a.guide[0][0]}</span></span>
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

const ORDER = { ACTIVE: 0, PAUSED: 1, COMPLETED: 2 };

function AreaView({ areaId }: { areaId: string }) {
  const area = areaOf(areaId);
  const goals = useCollection('goals');
  const templates = useCollection('suggestion_templates');
  const { ctx, ownerLabel } = useFamily();
  const { run, notify } = useFeedback();
  const [editing, setEditing] = useState<Editing>(null);
  if (!area) return <Navigate to="/objetivos" replace />;

  const mine = goals.items.filter((g) => g.area === area.id).sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.title.localeCompare(b.title, 'pt'));
  const activeCount = mine.filter((g) => g.status === 'ACTIVE').length;
  const start = (title = '', firstStep = '') => setEditing({ initial: { ...defaults.goals, area: area.id as AreaId, title, firstStep } });

  return (
    <>
      <PageHeader eyebrow={`Área ${area.number}`} title={area.label} back={<Link to="/objetivos" className="btn back"><ChevronLeft aria-hidden size={18} /> Áreas</Link>} />
      {activeCount > 3 && <Note>Há {activeCount} objetivos ativos nesta área. Menos é mais: considera pôr alguns em pausa.</Note>}
      <Section title="Objetivos" action={mine.length ? <IconButton label="Novo objetivo" onClick={() => start()}><Plus aria-hidden /></IconButton> : undefined}>
        <Loaded of={[goals]} empty={mine.length === 0 && (
          <Empty icon={<Target aria-hidden className="mark" size={32} />} action={<Button aria-label="Novo objetivo" onClick={() => start()}><Plus aria-hidden size={18} /> Novo objetivo</Button>}>
            Ainda sem objetivos nesta área. O guião em baixo ajuda a começar.
          </Empty>
        )}>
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
                    <span key={s.id} className="inline">
                      <Check48 checked={s.done} label={`Concluir subtarefa: ${s.title}`} onChange={() => {
                        const next = toggleSubtask(g, s.id);
                        run(patch(ctx, 'goals', g.id, { subtasks: next.subtasks, progress: next.progress, status: next.status }));
                        if (next.status === 'COMPLETED' && g.status !== 'COMPLETED') notify(`Objetivo concluído: ${g.title}. Muito bem!`);
                      }} />
                      <small>{s.title}</small>
                    </span>
                  ))}
                </div>
                <IconButton label={`Editar objetivo: ${g.title}`} onClick={() => setEditing({ goal: g, initial: g })}><Pencil aria-hidden size={18} /></IconButton>
              </li>
            ))}
          </ul>
        </Loaded>
      </Section>

      <Section title="Guião de reflexão" panel>
        <p className="muted">Toca numa pergunta para a transformar num objetivo.</p>
        <ul className="menu">
          {area.guide.map(([question, title]) => (
            <li key={question}><button type="button" onClick={() => start(title)}><span>{question}</span><ChevronRight aria-hidden size={18} /></button></li>
          ))}
        </ul>
      </Section>

      <RecordSection
        title="As nossas sugestões" name="suggestion_templates" noun="sugestão" empty="Juntem ideias da vossa família para esta área."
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
