import { useState } from 'react';
import { Link } from 'react-router';
import { reminderFields } from '../../data/fields';
import { useCollection, useFamily } from '../../data/store';
import { formatDate, progress2027, todayIso } from '../../lib/dates';
import { Badge, Button, Card, Loaded, PageHeader, Progress } from '../../ui/kit';
import { byDate, meta, RecordSection } from '../../ui/records';
import { useHorizon } from './useHorizon';

export default function HojePage() {
  const { family, ownerLabel, ownerOptions } = useFamily();
  const goals = useCollection('goals');
  const { events, snapshots } = useHorizon();
  const [all, setAll] = useState(false);
  const year = progress2027();
  const today = todayIso();
  const active = goals.items.filter((g) => g.status === 'ACTIVE');

  return (
    <>
      <PageHeader title="Hoje" subtitle={`${family.name} · ${formatDate(today)}`} />
      <Card title="2027">
        <p className="number">{year.label}</p>
        <Progress value={year.percent} max={100} label="Progresso de 2027" />
      </Card>

      <RecordSection
        title="Lembretes" name="reminders" noun="lembrete" fields={reminderFields(ownerOptions)}
        empty="Sem lembretes."
        toggle={{ field: 'done', label: 'Concluir' }}
        sort={(a, b) => Number(a.done) - Number(b.done) || byDate<typeof a>((r) => r.dueDate)(a, b)}
        render={(r) => ({
          title: r.title,
          meta: meta(r.dueDate && formatDate(r.dueDate), !r.done && r.dueDate && r.dueDate < today && 'Em atraso', ownerLabel(r.owner)),
        })}
      />
      <p className="muted"><small>Os lembretes aparecem dentro da app, sem notificações em segundo plano. Para alertas no telemóvel, exporta o calendário (.ics) em Mais → Definições.</small></p>

      <Card title="Horizonte">
        <Loaded of={snapshots} empty={events.length === 0 && 'Sem eventos com data.'}>
          <ul className="list">
            {events.slice(0, all ? undefined : 6).map((e) => (
              <li key={`${e.kind}-${e.id}`}>
                <Link to={e.to} className="row">
                  <span>{e.title}</span>
                  <small>{e.overdue && <Badge strong>Em atraso</Badge>}{formatDate(e.date)} · {e.kind}</small>
                </Link>
              </li>
            ))}
          </ul>
          {events.length > 6 && <Button variant="secondary" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver todos (${events.length})`}</Button>}
        </Loaded>
      </Card>

      <Card title="Objetivos ativos" action={<Link to="/objetivos">Ver todos</Link>}>
        <Loaded of={[goals]} empty={active.length === 0 && 'Ainda não há objetivos ativos.'}>
          <ul className="list">
            {active.slice(0, 4).map((g) => (
              <li key={g.id}>
                <Link to={`/objetivos/${g.area}`} className="row">
                  <span>{g.title}</span>
                  <Progress value={g.progress} max={100} label={`Progresso de ${g.title}`} />
                  <small>{g.progress}% · {ownerLabel(g.owner)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </Loaded>
      </Card>

      <Card title="Atalhos">
        <div className="row-actions">
          <Link className="btn btn-secondary" to="/mais/compras">Compras</Link>
          <Link className="btn btn-secondary" to="/mais/ementa">Ementa</Link>
          <Link className="btn btn-secondary" to="/mais/tarefas">Tarefas</Link>
          <Link className="btn btn-secondary" to="/mais/agenda">Agenda</Link>
        </div>
      </Card>
    </>
  );
}
