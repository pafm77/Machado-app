import { Link, Navigate, useParams } from 'react-router';
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Contact, CookingPot, ListChecks, Settings as Cog, ShoppingCart, Wrench } from 'lucide-react';
import { agendaFields, maintenanceFields, recordFields, shoppingFields, taskFields } from '../../data/fields';
import { patchMany, removeMany } from '../../data/repo';
import { AGENDA_KINDS, FREQUENCIES, MAINTENANCE_KINDS, RECORD_KINDS, type Item } from '../../data/schema';
import { useFamily } from '../../data/store';
import { formatDate } from '../../lib/dates';
import { formatEur, sum } from '../../lib/money';
import { Button, Note, PageHeader, Section } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';
import { byDate, meta, RecordSection } from '../../ui/records';
import { Meals } from './Meals';
import { Recipes } from './Recipes';
import { Review } from './Review';
import { Settings } from './Settings';

const GROUPS = [
  ['Dia a dia', [
    ['compras', 'Lista de compras', ShoppingCart], ['ementa', 'Ementa semanal', CookingPot],
    ['receitas', 'Receitas da família', BookOpen], ['tarefas', 'Tarefas da casa', ListChecks],
  ]],
  ['Família', [
    ['agenda', 'Agenda e rede de apoio', CalendarDays], ['contactos', 'Contactos e documentos', Contact],
    ['manutencao', 'Manutenção carro e casa', Wrench], ['revisao', 'Revisão mensal', ClipboardList],
  ]],
  ['A aplicação', [['definicoes', 'Definições e exportações', Cog]]],
] as const;
const SECTIONS = GROUPS.flatMap(([, items]) => [...items]);

export default function MaisPage() {
  const { section } = useParams();
  const { ownerOptions, ownerLabel } = useFamily();
  if (!section) {
    return (
      <>
        <PageHeader eyebrow="Organização da casa" title="Mais" />
        {GROUPS.map(([group, items]) => (
          <Section key={group} title={group}>
            <ul className="menu">
              {items.map(([path, label, Icon]) => (
                <li key={path}><Link to={`/mais/${path}`}><Icon aria-hidden size={22} /><span>{label}</span><ChevronRight aria-hidden size={18} /></Link></li>
              ))}
            </ul>
          </Section>
        ))}
      </>
    );
  }
  const found = SECTIONS.find(([path]) => path === section);
  if (!found) return <Navigate to="/mais" replace />;

  return (
    <>
      <PageHeader title={found[1]} back={<Link to="/mais" className="btn back"><ChevronLeft aria-hidden size={18} /> Mais</Link>} />
      {section === 'compras' && (
        <RecordSection
          title="Compras" name="shopping" noun="artigo" fields={shoppingFields} empty="A lista está vazia."
          toggle={{ field: 'checked', label: 'Riscar' }}
          sort={(a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, 'pt')}
          render={(i) => ({ title: i.name, meta: i.quantity })}
          footer={(items) => <ClearBought items={items} />}
        />
      )}
      {section === 'ementa' && <Meals />}
      {section === 'receitas' && <Recipes />}
      {section === 'tarefas' && (
        <RecordSection
          title="Tarefas" name="home_tasks" noun="tarefa" fields={taskFields(ownerOptions)} empty="Sem tarefas."
          toggle={{ field: 'done', label: 'Concluir' }}
          sort={(a, b) => Number(a.done) - Number(b.done) || a.title.localeCompare(b.title, 'pt')}
          render={(t) => ({ title: t.title, meta: meta(FREQUENCIES[t.frequency], t.room, ownerLabel(t.owner)) })}
          footer={(items) => <ResetTasks items={items} />}
        />
      )}
      {section === 'agenda' && (
        <RecordSection
          title="Agenda" name="couple_dates" noun="marcação" fields={agendaFields} empty="Sem marcações."
          sort={byDate((d) => d.date)}
          render={(d) => ({ title: d.title, meta: meta(AGENDA_KINDS[d.kind], d.date && formatDate(d.date), d.who && `Com ${d.who}`, d.notes) })}
        />
      )}
      {section === 'contactos' && (
        <>
          <Note>Não guardes passwords, PIN bancários nem números de cartão completos.</Note>
          <RecordSection
            title="Contactos e documentos" name="important_records" noun="registo" fields={recordFields} empty="Sem registos."
            sort={(a, b) => a.title.localeCompare(b.title, 'pt')}
            render={(r) => ({ title: r.title, meta: meta(RECORD_KINDS[r.kind], r.phone, r.reference, r.expiryDate && `Válido até ${formatDate(r.expiryDate)}`, r.notes) })}
            extra={(r) => r.phone ? <a className="btn btn-secondary" href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} aria-label={`Ligar a ${r.title}`}>Ligar</a> : null}
          />
        </>
      )}
      {section === 'manutencao' && (
        <RecordSection
          title="Manutenção" name="maintenance_items" noun="manutenção" fields={maintenanceFields} empty="Sem manutenções."
          toggle={{ field: 'completed', label: 'Concluir' }}
          sort={(a, b) => Number(a.completed) - Number(b.completed) || byDate<typeof a>((m) => m.dueDate)(a, b)}
          render={(m) => ({ title: m.title, meta: meta(MAINTENANCE_KINDS[m.kind], m.dueDate && formatDate(m.dueDate), m.estimatedCost > 0 && formatEur(m.estimatedCost), m.notes) })}
          header={(items) => <div className="stats"><div className="stat"><p>Custo estimado pendente</p><strong>{formatEur(sum(items.filter((m) => !m.completed), (m) => m.estimatedCost))}</strong></div></div>}
        />
      )}
      {section === 'revisao' && <Review />}
      {section === 'definicoes' && <Settings />}
    </>
  );
}

function ClearBought({ items }: { items: Item<'shopping'>[] }) {
  const { ctx } = useFamily();
  const { run, confirm } = useFeedback();
  const bought = items.filter((i) => i.checked);
  const clear = async () => {
    if (await confirm({ title: 'Limpar comprados', message: `Remover ${bought.length} artigo(s) riscado(s)?`, action: 'Limpar' })) {
      run(removeMany(ctx, 'shopping', bought), 'Lista limpa.');
    }
  };
  return <Button variant="secondary" disabled={!bought.length} onClick={clear}>Limpar comprados</Button>;
}

function ResetTasks({ items }: { items: Item<'home_tasks'>[] }) {
  const { ctx } = useFamily();
  const { run } = useFeedback();
  const done = items.filter((t) => t.done);
  return (
    <Button variant="secondary" disabled={!done.length} onClick={() => run(patchMany(ctx, 'home_tasks', done, { done: false }), 'Tarefas reiniciadas.')}>
      Reiniciar concluídas
    </Button>
  );
}
