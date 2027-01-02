import { useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, CalendarDays, ChevronRight, CookingPot, ListChecks, ShoppingCart, Target } from 'lucide-react';
import { reminderFields } from '../../data/fields';
import { useCollection, useFamily } from '../../data/store';
import { daysBetween, formatDate, monthName, progress2027, shortMonth, todayIso, yearMonth } from '../../lib/dates';
import { Badge, Button, Empty, Loaded, PageHeader, Progress, Section } from '../../ui/kit';
import { byDate, meta, RecordSection } from '../../ui/records';
import type { HorizonEvent } from './horizon';
import { useHorizon } from './useHorizon';

const SHORTCUTS = [
  ['/mais/compras', 'Compras', ShoppingCart], ['/mais/ementa', 'Ementa', CookingPot],
  ['/mais/tarefas', 'Tarefas', ListChecks], ['/mais/agenda', 'Agenda', CalendarDays], ['/mais/receitas', 'Receitas', BookOpen],
] as const;

/** Faixa do almanaque: os meses passados, o atual e os que faltam. */
function YearPanel({ today, events }: { today: string; events: HorizonEvent[] }) {
  const year = progress2027(today);
  const current = today < '2027-01-01' ? 0 : today > '2027-12-31' ? 13 : Number(today.slice(5, 7));
  const days = today < '2027-01-01' ? daysBetween(today, '2027-01-01') : Math.max(0, daysBetween(today, '2027-12-31'));
  return (
    <section className="panel lit" aria-labelledby="year-heading">
      <h2 id="year-heading" className="eyebrow">O nosso 2027</h2>
      <div className="hero">
      <p className="year-figure">
        <span className="figure">{days}</span>
        <span className="muted">{today < '2027-01-01' ? 'dias até começar' : days === 1 ? 'dia por viver' : 'dias por viver'}</span>
      </p>
      <div className="cal" aria-hidden="true">
        <span /><span />
        <div><small>{shortMonth(Number(today.slice(5, 7)))}</small><b>{Number(today.slice(8))}</b></div>
      </div>
      </div>
      <ol className="months" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => {
          const count = events.filter((e) => e.date.startsWith(yearMonth(2027, i + 1))).length;
          return (
            <li key={i} className={i + 1 < current ? 'past' : i + 1 === current ? 'now' : undefined}>
              <i />{shortMonth(i + 1).charAt(0)}
              <b>{monthName(i + 1)} · {count === 1 ? '1 evento' : `${count} eventos`}</b>
            </li>
          );
        })}
      </ol>
      <div className="sr-only"><Progress value={year.percent} max={100} label="Progresso de 2027" /></div>
      <p className="muted" style={{ margin: 0 }}>{year.label}</p>
    </section>
  );
}

function stepsLeft(subtasks: { done: boolean }[]) {
  const left = subtasks.filter((s) => !s.done).length;
  return left === 0 ? '' : left === 1 ? 'Falta 1 passo' : `Faltam ${left} passos`;
}

export default function HojePage() {
  const { family, ownerLabel, ownerOptions } = useFamily();
  const goals = useCollection('goals');
  const { events, snapshots } = useHorizon();
  const [all, setAll] = useState(false);
  const today = todayIso();
  const active = goals.items.filter((g) => g.status === 'ACTIVE');

  return (
    <>
      <PageHeader eyebrow={`${family.name} · ${formatDate(today)}`} title="Hoje" />
      <YearPanel today={today} events={events} />

      <RecordSection
        title="Lembretes" name="reminders" noun="lembrete" fields={reminderFields(ownerOptions)}
        empty="Nada por lembrar. Bom sinal."
        toggle={{ field: 'done', label: 'Concluir' }}
        sort={(a, b) => Number(a.done) - Number(b.done) || byDate<typeof a>((r) => r.dueDate)(a, b)}
        render={(r) => ({
          title: r.title,
          meta: meta(r.dueDate && formatDate(r.dueDate), !r.done && r.dueDate && r.dueDate < today && 'Em atraso', ownerLabel(r.owner)),
        })}
        footer={() => <small className="muted">Sem notificações em segundo plano. Para alertas no telemóvel, exporta o calendário (.ics) em Mais → Definições.</small>}
      />

      <Section title="A seguir">
        <Loaded of={snapshots} empty={events.length === 0 && <Empty icon={<CalendarDays aria-hidden className="mark" size={32} />}>Sem eventos com data.</Empty>}>
          <ul className="list">
            {events.slice(0, all ? undefined : 5).map((e) => (
              <li key={`${e.kind}-${e.id}`}>
                <span className="date-block" aria-hidden="true"><b>{e.date.slice(8)}</b>{shortMonth(Number(e.date.slice(5, 7)))}</span>
                <Link to={e.to} className="row">
                  <span>{e.title}</span>
                  <small>{e.overdue && <Badge strong>Em atraso</Badge>}{e.kind} · {formatDate(e.date)}</small>
                </Link>
              </li>
            ))}
          </ul>
          {events.length > 5 && <Button variant="secondary" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver todos (${events.length})`}</Button>}
        </Loaded>
      </Section>

      <Section title="Objetivos ativos" action={<Link to="/objetivos" className="btn btn-secondary">Ver todos</Link>}>
        <Loaded of={[goals]} empty={active.length === 0 && <Empty icon={<Target aria-hidden className="mark" size={32} />}>Ainda não há objetivos ativos.</Empty>}>
          <ul className="list">
            {active.slice(0, 4).map((g) => (
              <li key={g.id}>
                <Link to={`/objetivos/${g.area}`} className="row">
                  <span>{g.title}</span>
                  <Progress value={g.progress} max={100} label={`Progresso de ${g.title}`} />
                  <small>{meta(`${g.progress}%`, stepsLeft(g.subtasks), ownerLabel(g.owner))}</small>
                </Link>
                <ChevronRight aria-hidden size={18} className="muted" />
              </li>
            ))}
          </ul>
        </Loaded>
      </Section>

      <Section title="Atalhos">
        <div className="row-actions">
          {SHORTCUTS.map(([to, label, Icon]) => <Link key={to} className="btn btn-secondary" to={to}><Icon aria-hidden size={18} />{label}</Link>)}
        </div>
      </Section>
    </>
  );
}
