import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  CONTRACT_LABELS,
  CYCLE_LABELS,
  MONTHS_PT,
  MONTHS_SHORT_PT,
  formatEur,
  formatIsoToPt,
  parseEuro,
  type BigExpense,
  type BillingCycle,
  type ContractItem,
  type ContractKind,
  type FinanceTargets,
  type MonthlySaving,
} from '../lib/types';
import { EmptyState, Modal, Notice } from './Ui';

type FinanceSection = 'METAS' | 'MENSAL' | 'DESPESAS' | 'CONTRATOS';

export function FinancasTab({
  targets,
  monthlySavings,
  bigExpenses,
  contracts,
  onSaveTargets,
  onSaveMonthlySaving,
  onSaveBigExpense,
  onToggleBigExpense,
  onDeleteBigExpense,
  onSaveContract,
  onDeleteContract,
}: {
  targets: FinanceTargets | null;
  monthlySavings: MonthlySaving[];
  bigExpenses: BigExpense[];
  contracts: ContractItem[];
  onSaveTargets: (exists: boolean, data: Omit<FinanceTargets, 'id' | 'year'>) => Promise<void>;
  onSaveMonthlySaving: (ym: string, exists: boolean, saved: number, invested: number, debtPaid: number, notes: string) => Promise<void>;
  onSaveBigExpense: (existingId: string | null, input: { title: string; month: number; amount: number; category: string; paid: boolean }) => Promise<void>;
  onToggleBigExpense: (e: BigExpense) => Promise<void>;
  onDeleteBigExpense: (id: string) => Promise<void>;
  onSaveContract: (existingId: string | null, input: { title: string; kind: ContractKind; cost: number; billingCycle: BillingCycle; renewalDate: string; notes: string }) => Promise<void>;
  onDeleteContract: (id: string) => Promise<void>;
}) {
  const [section, setSection] = useState<FinanceSection>('METAS');
  const [editingTargets, setEditingTargets] = useState(false);
  const [editingMonth, setEditingMonth] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<{ item: BigExpense | null } | null>(null);
  const [editingContract, setEditingContract] = useState<{ item: ContractItem | null } | null>(null);

  const byYm = useMemo(() => {
    const map: Record<string, MonthlySaving> = {};
    monthlySavings.forEach((s) => { map[s.yearMonth] = s; });
    return map;
  }, [monthlySavings]);

  const months2027 = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const m = String(idx + 1).padStart(2, '0');
      const ym = `2027-${m}`;
      const row = byYm[ym];
      return {
        ym,
        short: MONTHS_SHORT_PT[idx],
        label: MONTHS_PT[idx],
        saved: row?.saved ?? 0,
        invested: row?.invested ?? 0,
        debtPaid: row?.debtPaid ?? 0,
        notes: row?.notes ?? '',
        exists: Boolean(row),
      };
    });
  }, [byYm]);

  const monthlyTotals = useMemo(() => {
    return months2027.reduce(
      (acc, m) => ({
        saved: acc.saved + m.saved,
        invested: acc.invested + m.invested,
        debtPaid: acc.debtPaid + m.debtPaid,
      }),
      { saved: 0, invested: 0, debtPaid: 0 },
    );
  }, [months2027]);

  const totalBigExpenses = useMemo(
    () => bigExpenses.reduce((s, e) => s + e.amount, 0),
    [bigExpenses],
  );
  const paidBigExpenses = useMemo(
    () => bigExpenses.filter((e) => e.paid).reduce((s, e) => s + e.amount, 0),
    [bigExpenses],
  );

  const annualContractsTotal = useMemo(
    () => contracts.reduce((s, c) => s + (c.billingCycle === 'MENSAL' ? c.cost * 12 : c.cost), 0),
    [contracts],
  );

  const monthlyTarget = targets?.monthlySaving ?? 0;
  const maxBar = useMemo(() => {
    const peakData = Math.max(0, ...months2027.map((m) => m.saved + m.invested + m.debtPaid));
    return Math.max(peakData, monthlyTarget, 100);
  }, [months2027, monthlyTarget]);

  const targetMetrics = [
    {
      label: 'Poupança total até dez 2027',
      current: (targets?.currentSaved ?? 0) + monthlyTotals.saved,
      goal: targets?.yearEndTotal ?? 0,
      helper: monthlyTarget > 0 ? `Meta mensal: ${formatEur(monthlyTarget)}` : 'Define a meta mensal para acompanhar o ritmo',
    },
    {
      label: 'Fundo de emergência',
      current: targets?.currentEmergencyFund ?? 0,
      goal: targets?.emergencyFund ?? 0,
      helper: 'Saldo dedicado a imprevistos da família',
    },
    {
      label: 'Investimentos',
      current: (targets?.currentInvestment ?? 0) + monthlyTotals.invested,
      goal: targets?.investment ?? 0,
      helper: 'Valor base + reforços registados por mês',
    },
    {
      label: 'Amortização de dívida',
      current: (targets?.currentDebtPaid ?? 0) + monthlyTotals.debtPaid,
      goal: targets?.debtPayoff ?? 0,
      helper: 'Abatimentos acumulados em 2027',
    },
  ];

  const sortedExpenses = useMemo(
    () => [...bigExpenses].sort((a, b) => a.month - b.month || a.title.localeCompare(b.title)),
    [bigExpenses],
  );
  const sortedContracts = useMemo(
    () => [...contracts].sort((a, b) => (a.renewalDate || '9999').localeCompare(b.renewalDate || '9999')),
    [contracts],
  );

  return (
    <div className="page-container">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 30 }}>Finanças</h1>
          <p className="body muted">Planeamento patrimonial 2027 em euros</p>
        </div>
      </div>

      <div className="segmented" role="tablist" aria-label="Secções financeiras">
        {([
          ['METAS', 'Metas'],
          ['MENSAL', 'Mensal'],
          ['DESPESAS', 'Despesas'],
          ['CONTRATOS', 'Contratos'],
        ] as [FinanceSection, string][]).map(([id, label]) => (
          <button key={id} type="button" className={section === id ? 'active' : ''} onClick={() => setSection(id)}>
            {label}
          </button>
        ))}
      </div>

      {section === 'METAS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card col" style={{ gap: 12 }}>
            <div className="row-between">
              <div className="col" style={{ gap: 2 }}>
                <span className="label">Resumo 2027</span>
                <h2 style={{ fontSize: 22 }}>{formatEur((targets?.currentSaved ?? 0) + monthlyTotals.saved)}</h2>
                <span className="small muted">Poupança acumulada (base + mensal)</span>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingTargets(true)}>
                <Pencil size={15} /> Editar metas
              </button>
            </div>
            <div className="grid-3">
              <div className="card-elevated col" style={{ padding: 12, gap: 2 }}>
                <span className="small muted">Poupado mês</span>
                <strong style={{ fontSize: 14 }}>{formatEur(monthlyTotals.saved)}</strong>
              </div>
              <div className="card-elevated col" style={{ padding: 12, gap: 2 }}>
                <span className="small muted">Investido</span>
                <strong style={{ fontSize: 14 }}>{formatEur(monthlyTotals.invested)}</strong>
              </div>
              <div className="card-elevated col" style={{ padding: 12, gap: 2 }}>
                <span className="small muted">Dívida paga</span>
                <strong style={{ fontSize: 14 }}>{formatEur(monthlyTotals.debtPaid)}</strong>
              </div>
            </div>
          </div>

          {targetMetrics.map((m) => {
            const pct = m.goal > 0 ? Math.min(100, Math.round((m.current / m.goal) * 100)) : 0;
            return (
              <div key={m.label} className="card col" style={{ gap: 8 }}>
                <div className="row-between">
                  <span style={{ fontWeight: 600, fontSize: 15 }}>{m.label}</span>
                  <span className="badge">{m.goal > 0 ? `${pct}%` : 'Sem meta'}</span>
                </div>
                <div className="row-between small">
                  <span>{formatEur(m.current)}</span>
                  <span className="muted">Meta: {formatEur(m.goal)}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="small muted">{m.helper}</span>
              </div>
            );
          })}

          {!targets && (
            <EmptyState
              icon={<PiggyBank size={28} />}
              title="Define as metas de 2027"
              description="Regista o quanto queres poupar por mês, o fundo de emergência, investimentos e amortização de dívida."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setEditingTargets(true)}>
                  Configurar metas
                </button>
              }
            />
          )}
        </div>
      )}

      {section === 'MENSAL' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card col" style={{ gap: 10 }}>
            <div className="row-between">
              <div>
                <h2 style={{ fontSize: 20 }}>Evolução mensal 2027</h2>
                <span className="small muted">
                  Total alocado: {formatEur(monthlyTotals.saved + monthlyTotals.invested + monthlyTotals.debtPaid)}
                </span>
              </div>
              {monthlyTarget > 0 && (
                <span className="badge">Alvo {formatEur(monthlyTarget)}</span>
              )}
            </div>

            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg viewBox="0 0 360 156" width="100%" role="img" aria-label="Gráfico mensal de poupança, investimento e dívida em 2027">
                {monthlyTarget > 0 && (
                  <>
                    <line
                      x1="8"
                      x2="352"
                      y1={124 - (monthlyTarget / maxBar) * 102}
                      y2={124 - (monthlyTarget / maxBar) * 102}
                      stroke="#a3a3a3"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <text
                      x="350"
                      y={Math.max(12, 119 - (monthlyTarget / maxBar) * 102)}
                      textAnchor="end"
                      fill="#a3a3a3"
                      fontSize="8.5"
                    >
                      Meta
                    </text>
                  </>
                )}
                {months2027.map((m, idx) => {
                  const total = m.saved + m.invested + m.debtPaid;
                  const h = total > 0 ? Math.max(4, (total / maxBar) * 102) : 2;
                  const x = 12 + idx * 28.5;
                  const y = 124 - h;
                  const hitTarget = monthlyTarget > 0 && total >= monthlyTarget;
                  return (
                    <g key={m.ym} onClick={() => setEditingMonth(m.ym)} style={{ cursor: 'pointer' }}>
                      <rect
                        x={x}
                        y={y}
                        width="18"
                        height={h}
                        rx="4"
                        fill={total === 0 ? '#292929' : hitTarget ? '#ffffff' : '#a3a3a3'}
                      />
                      <text x={x + 9} y="142" textAnchor="middle" fill="#a3a3a3" fontSize="9">
                        {m.short}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="small muted">
              Barra branca = meta mensal atingida · Cinza claro = registo parcial · Toca num mês para editar.
            </p>
          </div>

          <div className="col" style={{ gap: 8 }}>
            {months2027.map((m) => {
              const sum = m.saved + m.invested + m.debtPaid;
              return (
                <button
                  key={m.ym}
                  type="button"
                  className="card card-interactive row-between"
                  style={{ width: '100%', textAlign: 'left', padding: '14px 16px' }}
                  onClick={() => setEditingMonth(m.ym)}
                >
                  <div className="col" style={{ gap: 2 }}>
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{m.label}</span>
                    <span className="small muted">
                      {sum > 0
                        ? `Poupança ${formatEur(m.saved)} · Inv. ${formatEur(m.invested)} · Dívida ${formatEur(m.debtPaid)}`
                        : 'Sem registo'}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{formatEur(sum)}</span>
                    <Pencil size={15} className="muted" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {section === 'DESPESAS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card row-between">
            <div className="col" style={{ gap: 2 }}>
              <span className="label">Grandes despesas previstas</span>
              <h2 style={{ fontSize: 22 }}>{formatEur(totalBigExpenses)}</h2>
              <span className="small muted">Pago: {formatEur(paidBigExpenses)} · Falta: {formatEur(Math.max(0, totalBigExpenses - paidBigExpenses))}</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditingExpense({ item: null })}>
              <Plus size={16} /> Nova
            </button>
          </div>

          {sortedExpenses.length === 0 ? (
            <EmptyState
              icon={<Wallet size={28} />}
              title="Sem grandes despesas previstas"
              description="Planeia férias, IMI, seguros anuais, revisão do carro ou obras sem surpresas."
            />
          ) : (
            sortedExpenses.map((e) => (
              <div key={e.id} className="card row-between" style={{ padding: '14px 16px' }}>
                <button
                  type="button"
                  className="row"
                  style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 12 }}
                  onClick={() => onToggleBigExpense(e)}
                >
                  {e.paid ? <CheckCircle2 size={22} /> : <Circle size={22} className="inactive" />}
                  <div className="col" style={{ gap: 2 }}>
                    <span style={{ fontWeight: 600, textDecoration: e.paid ? 'line-through' : 'none', opacity: e.paid ? 0.65 : 1 }}>
                      {e.title}
                    </span>
                    <span className="small muted">
                      {MONTHS_PT[Math.max(0, Math.min(11, e.month - 1))]}
                      {e.category ? ` · ${e.category}` : ''}
                      {e.paid ? ' · Pago' : ' · Previsto'}
                    </span>
                  </div>
                </button>
                <div className="row" style={{ gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: 14, marginRight: 6 }}>{formatEur(e.amount)}</span>
                  <button type="button" className="icon-btn" aria-label="Editar despesa" onClick={() => setEditingExpense({ item: e })}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="icon-btn" aria-label="Eliminar despesa" onClick={() => onDeleteBigExpense(e.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'CONTRATOS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card row-between">
            <div className="col" style={{ gap: 2 }}>
              <span className="label">Custo anualizado estimado</span>
              <h2 style={{ fontSize: 22 }}>{formatEur(annualContractsTotal)}</h2>
              <span className="small muted">{contracts.length} seguros, contratos e subscrições</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditingContract({ item: null })}>
              <Plus size={16} /> Novo
            </button>
          </div>

          {sortedContracts.length === 0 ? (
            <EmptyState
              icon={<Receipt size={28} />}
              title="Sem contratos registados"
              description="Reúne aqui seguros, telecomunicações, creche ou subscrições e acompanha as datas de renovação."
            />
          ) : (
            sortedContracts.map((c) => (
              <div key={c.id} className="card col" style={{ gap: 8 }}>
                <div className="row-between">
                  <div className="col" style={{ gap: 3 }}>
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{c.title}</strong>
                      <span className="badge">{CONTRACT_LABELS[c.kind]}</span>
                    </div>
                    <span className="small muted">
                      {formatEur(c.cost)} · {CYCLE_LABELS[c.billingCycle]}
                      {c.renewalDate ? ` · Renova ${formatIsoToPt(c.renewalDate)}` : ''}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 2 }}>
                    <button type="button" className="icon-btn" aria-label="Editar contrato" onClick={() => setEditingContract({ item: c })}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Eliminar contrato" onClick={() => onDeleteContract(c.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {c.notes && <p className="small muted">{c.notes}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {editingTargets && (
        <TargetsModal
          initial={targets}
          onClose={() => setEditingTargets(false)}
          onSave={async (data) => {
            await onSaveTargets(Boolean(targets), data);
            setEditingTargets(false);
          }}
        />
      )}

      {editingMonth && (
        <MonthlySavingModal
          ym={editingMonth}
          initial={byYm[editingMonth] ?? null}
          onClose={() => setEditingMonth(null)}
          onSave={async (saved, invested, debtPaid, notes) => {
            await onSaveMonthlySaving(editingMonth, Boolean(byYm[editingMonth]), saved, invested, debtPaid, notes);
            setEditingMonth(null);
          }}
        />
      )}

      {editingExpense && (
        <BigExpenseModal
          initial={editingExpense.item}
          onClose={() => setEditingExpense(null)}
          onSave={async (data) => {
            await onSaveBigExpense(editingExpense.item?.id ?? null, data);
            setEditingExpense(null);
          }}
        />
      )}

      {editingContract && (
        <ContractModal
          initial={editingContract.item}
          onClose={() => setEditingContract(null)}
          onSave={async (data) => {
            await onSaveContract(editingContract.item?.id ?? null, data);
            setEditingContract(null);
          }}
        />
      )}
    </div>
  );
}

function TargetsModal({
  initial,
  onClose,
  onSave,
}: {
  initial: FinanceTargets | null;
  onClose: () => void;
  onSave: (data: Omit<FinanceTargets, 'id' | 'year'>) => Promise<void>;
}) {
  const [monthlySaving, setMonthlySaving] = useState(initial ? String(initial.monthlySaving) : '');
  const [yearEndTotal, setYearEndTotal] = useState(initial ? String(initial.yearEndTotal) : '');
  const [emergencyFund, setEmergencyFund] = useState(initial ? String(initial.emergencyFund) : '');
  const [investment, setInvestment] = useState(initial ? String(initial.investment) : '');
  const [debtPayoff, setDebtPayoff] = useState(initial ? String(initial.debtPayoff) : '');
  const [currentSaved, setCurrentSaved] = useState(initial ? String(initial.currentSaved) : '');
  const [currentEmergencyFund, setCurrentEmergencyFund] = useState(initial ? String(initial.currentEmergencyFund) : '');
  const [currentInvestment, setCurrentInvestment] = useState(initial ? String(initial.currentInvestment) : '');
  const [currentDebtPaid, setCurrentDebtPaid] = useState(initial ? String(initial.currentDebtPaid) : '');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({
        monthlySaving: parseEuro(monthlySaving),
        yearEndTotal: parseEuro(yearEndTotal),
        emergencyFund: parseEuro(emergencyFund),
        investment: parseEuro(investment),
        debtPayoff: parseEuro(debtPayoff),
        currentSaved: parseEuro(currentSaved),
        currentEmergencyFund: parseEuro(currentEmergencyFund),
        currentInvestment: parseEuro(currentInvestment),
        currentDebtPaid: parseEuro(currentDebtPaid),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Metas financeiras 2027" onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="grid-2">
          <div className="field">
            <label>Poupança mensal (€)</label>
            <input inputMode="decimal" value={monthlySaving} onChange={(e) => setMonthlySaving(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Meta final 2027 (€)</label>
            <input inputMode="decimal" value={yearEndTotal} onChange={(e) => setYearEndTotal(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Base já poupada (€)</label>
            <input inputMode="decimal" value={currentSaved} onChange={(e) => setCurrentSaved(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Meta fundo emergência (€)</label>
            <input inputMode="decimal" value={emergencyFund} onChange={(e) => setEmergencyFund(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Saldo fundo emergência (€)</label>
            <input inputMode="decimal" value={currentEmergencyFund} onChange={(e) => setCurrentEmergencyFund(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Meta investimento (€)</label>
            <input inputMode="decimal" value={investment} onChange={(e) => setInvestment(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Base investimento (€)</label>
            <input inputMode="decimal" value={currentInvestment} onChange={(e) => setCurrentInvestment(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Meta amort. dívida (€)</label>
            <input inputMode="decimal" value={debtPayoff} onChange={(e) => setDebtPayoff(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Base dívida paga (€)</label>
            <input inputMode="decimal" value={currentDebtPaid} onChange={(e) => setCurrentDebtPaid(e.target.value)} placeholder="0" />
          </div>
        </div>
        <Notice>Os valores são somados automaticamente aos registos do separador Mensal.</Notice>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
          Guardar metas
        </button>
      </form>
    </Modal>
  );
}

function MonthlySavingModal({
  ym,
  initial,
  onClose,
  onSave,
}: {
  ym: string;
  initial: MonthlySaving | null;
  onClose: () => void;
  onSave: (saved: number, invested: number, debtPaid: number, notes: string) => Promise<void>;
}) {
  const monthIdx = Math.max(0, Math.min(11, Number(ym.slice(5, 7)) - 1));
  const [saved, setSaved] = useState(initial ? String(initial.saved) : '');
  const [invested, setInvested] = useState(initial ? String(initial.invested) : '');
  const [debtPaid, setDebtPaid] = useState(initial ? String(initial.debtPaid) : '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave(parseEuro(saved), parseEuro(invested), parseEuro(debtPaid), notes);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`${MONTHS_PT[monthIdx]} 2027`} onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="grid-3">
          <div className="field">
            <label>Poupado (€)</label>
            <input inputMode="decimal" value={saved} onChange={(e) => setSaved(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Investido (€)</label>
            <input inputMode="decimal" value={invested} onChange={(e) => setInvested(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Dívida (€)</label>
            <input inputMode="decimal" value={debtPaid} onChange={(e) => setDebtPaid(e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="field">
          <label>Notas (opcional)</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: subsídio de férias, despesa extra..." />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
          Guardar mês
        </button>
      </form>
    </Modal>
  );
}

function BigExpenseModal({
  initial,
  onClose,
  onSave,
}: {
  initial: BigExpense | null;
  onClose: () => void;
  onSave: (data: { title: string; month: number; amount: number; category: string; paid: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [month, setMonth] = useState(initial?.month ?? 1);
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [paid, setPaid] = useState(initial?.paid ?? false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onSave({ title, month, amount: parseEuro(amount), category, paid });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? 'Editar despesa' : 'Nova grande despesa'} onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="field">
          <label>Descrição</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: IMI, Seguro auto, Férias" required />
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Mês previsto</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS_PT.map((name, i) => (
                <option key={name} value={i + 1}>{name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Valor (€)</label>
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="field">
          <label>Categoria (opcional)</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Casa, Carro, Família..." />
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setPaid((p) => !p)}>
          {paid ? <CheckCircle2 size={16} /> : <Circle size={16} />} {paid ? 'Marcada como paga' : 'Ainda prevista'}
        </button>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>
          Guardar despesa
        </button>
      </form>
    </Modal>
  );
}

function ContractModal({
  initial,
  onClose,
  onSave,
}: {
  initial: ContractItem | null;
  onClose: () => void;
  onSave: (data: { title: string; kind: ContractKind; cost: number; billingCycle: BillingCycle; renewalDate: string; notes: string }) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [kind, setKind] = useState<ContractKind>(initial?.kind ?? 'SEGURO');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initial?.billingCycle ?? 'ANUAL');
  const [cost, setCost] = useState(initial ? String(initial.cost) : '');
  const [renewalDate, setRenewalDate] = useState(initial?.renewalDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onSave({ title, kind, cost: parseEuro(cost), billingCycle, renewalDate, notes });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? 'Editar contrato' : 'Novo contrato ou seguro'} onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="field">
          <label>Nome</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Seguro habitação" required />
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Tipo</label>
            <select value={kind} onChange={(e) => setKind(e.target.value as ContractKind)}>
              {(Object.keys(CONTRACT_LABELS) as ContractKind[]).map((k) => (
                <option key={k} value={k}>{CONTRACT_LABELS[k]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Periodicidade</label>
            <select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}>
              {(Object.keys(CYCLE_LABELS) as BillingCycle[]).map((c) => (
                <option key={c} value={c}>{CYCLE_LABELS[c]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Custo (€)</label>
            <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
          </div>
          <div className="field">
            <label>Data renovação</label>
            <input type="date" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Notas (opcional)</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Apólice, contacto ou prazo de pré-aviso" />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>
          Guardar contrato
        </button>
      </form>
    </Modal>
  );
}
