import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { bigExpenseFields, contractFields } from '../../data/fields';
import { upsert } from '../../data/repo';
import { BILLING, CONTRACT_KINDS, defaults } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { defaultMonth2027, formatDate, monthName, yearMonth } from '../../lib/dates';
import { formatEur, sum } from '../../lib/money';
import { EntityDialog, type FieldSpec } from '../../ui/forms';
import { IconButton, Loaded, PageHeader, Progress, Section, Tabs } from '../../ui/kit';
import { byDate, meta, RecordSection } from '../../ui/records';
import { annualCost, financeTotals } from './calc';
import { MonthlyChart } from './MonthlyChart';

type Tab = 'metas' | 'mensal' | 'despesas' | 'contratos';

const money = (name: string, label: string): FieldSpec => ({ name, label, type: 'money' });
const targetFields = [
  money('monthlySaving', 'Poupança mensal alvo (€)'),
  money('yearEndTotal', 'Meta final de 2027 (€)'), money('currentSaved', 'Saldo de partida da poupança (€)'),
  money('emergencyFund', 'Meta do fundo de emergência (€)'), money('currentEmergencyFund', 'Valor atual do fundo de emergência (€)'),
  money('investment', 'Meta de investimentos (€)'), money('currentInvestment', 'Saldo de partida investido (€)'),
  money('debtPayoff', 'Dívida a amortizar (€)'), money('currentDebtPaid', 'Já amortizado antes dos registos (€)'),
];
const monthlyFields: FieldSpec[] = [
  money('saved', 'Poupado (€)'), money('invested', 'Investido (€)'), money('debtPaid', 'Dívida paga (€)'),
  { name: 'notes', label: 'Notas', type: 'textarea' },
];

export default function FinancasPage() {
  const [tab, setTab] = useState<Tab>('metas');
  return (
    <>
      <PageHeader eyebrow="Plano de 2027, em euros" title="Finanças" />
      <Tabs label="Secções de finanças" value={tab} onChange={setTab}
        options={[['metas', 'Metas'], ['mensal', 'Mensal'], ['despesas', 'Despesas'], ['contratos', 'Contratos']]} />
      {tab === 'metas' && <Targets />}
      {tab === 'mensal' && <Monthly />}
      {tab === 'despesas' && (
        <RecordSection
          title="Grandes despesas" name="big_expenses" noun="despesa" fields={bigExpenseFields} empty="Sem grandes despesas previstas."
          blank={{ month: defaultMonth2027() }}
          toggle={{ field: 'paid', label: 'Marcar como pago' }}
          sort={(a, b) => a.month - b.month}
          render={(e) => ({ title: `${e.title} — ${formatEur(e.amount)}`, meta: meta(monthName(e.month), e.category, e.paid ? 'Pago' : 'Previsto') })}
          header={(items) => (
            <div className="stats">
              {([['Total previsto', items], ['Pago', items.filter((e) => e.paid)], ['Por pagar', items.filter((e) => !e.paid)]] as const).map(([label, list]) => (
                <div key={label} className="stat"><p>{label}</p><strong>{formatEur(sum([...list], (e) => e.amount))}</strong></div>
              ))}
            </div>
          )}
        />
      )}
      {tab === 'contratos' && (
        <RecordSection
          title="Contratos e renovações" name="contracts" noun="contrato" fields={contractFields} empty="Sem seguros, contratos ou subscrições."
          sort={byDate((c) => c.renewalDate)}
          render={(c) => ({
            title: `${c.title} — ${formatEur(c.cost)}`,
            meta: meta(CONTRACT_KINDS[c.kind], BILLING[c.billingCycle], c.renewalDate && `Renova a ${formatDate(c.renewalDate)}`, c.notes),
          })}
          header={(items) => <div className="stats"><div className="stat"><p>Custo anualizado <strong>{formatEur(annualCost(items))}</strong></p></div></div>}
        />
      )}
    </>
  );
}

function Targets() {
  const targets = useCollection('finance_targets');
  const months = useCollection('monthly_savings');
  const { ctx } = useFamily();
  const [editing, setEditing] = useState(false);
  const current = targets.items.find((t) => t.id === '2027');
  const data = current ?? defaults.finance_targets;
  const totals = financeTotals(data, months.items);

  return (
    <Section title="Metas de 2027" action={<IconButton label="Editar metas" onClick={() => setEditing(true)}><Pencil aria-hidden /></IconButton>}>
      <Loaded of={[targets, months]}>
        <section className="panel">
          <p className="eyebrow">Poupado este ano</p>
          <p className="year-figure"><span className="figure">{formatEur(totals.saved)}</span></p>
          <p className="muted">Poupança mensal alvo: <strong>{formatEur(data.monthlySaving)}</strong></p>
        </section>
        <div className="stats">
          {totals.goals.map((g) => (
            <div key={g.label} className="stat">
              <h3>{g.label}</h3>
              <Progress value={g.current} max={g.target} label={g.label} />
              <p>{formatEur(g.current)} {g.target > 0 ? `de ${formatEur(g.target)} (${Math.round((g.current / g.target) * 100)}%)` : '· sem meta definida'}</p>
            </div>
          ))}
        </div>
      </Loaded>
      {editing && (
        <EntityDialog name="finance_targets" title="Metas de 2027" fields={targetFields} initial={data}
          onSubmit={(next) => upsert(ctx, 'finance_targets', '2027', next, Boolean(current))} onClose={() => setEditing(false)} />
      )}
    </Section>
  );
}

function Monthly() {
  const targets = useCollection('finance_targets');
  const months = useCollection('monthly_savings');
  const { ctx } = useFamily();
  const [editing, setEditing] = useState<number | null>(null);
  const byMonth = Array.from({ length: 12 }, (_, i) => months.items.find((m) => m.id === yearMonth(2027, i + 1)));
  const target = targets.items.find((t) => t.id === '2027')?.monthlySaving ?? 0;

  return (
    <Section title="Registo mensal">
      <Loaded of={[targets, months]}>
        <MonthlyChart values={byMonth.map((m) => m?.saved ?? 0)} target={target} />
        <ul className="list">
          {byMonth.map((m, i) => (
            <li key={i}>
              <button type="button" className="row" onClick={() => setEditing(i + 1)}>
                <span>{monthName(i + 1)}</span>
                <small>{m ? meta(`Poupado ${formatEur(m.saved)}`, `Investido ${formatEur(m.invested)}`, `Dívida ${formatEur(m.debtPaid)}`, m.notes) : 'Sem registo'}</small>
              </button>
              <IconButton label={`Editar ${monthName(i + 1)}`} onClick={() => setEditing(i + 1)}><Pencil aria-hidden size={18} /></IconButton>
            </li>
          ))}
        </ul>
      </Loaded>
      {editing !== null && (
        <EntityDialog name="monthly_savings" title={`${monthName(editing)} 2027`} fields={monthlyFields}
          initial={byMonth[editing - 1] ?? { ...defaults.monthly_savings, yearMonth: yearMonth(2027, editing) }}
          onSubmit={(data) => upsert(ctx, 'monthly_savings', yearMonth(2027, editing), data, Boolean(byMonth[editing - 1]))}
          onClose={() => setEditing(null)} />
      )}
    </Section>
  );
}
