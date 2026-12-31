import React, { useMemo, useState } from 'react';
import {
  Baby,
  Backpack,
  CheckCircle2,
  Circle,
  Heart,
  Pencil,
  Plus,
  RotateCcw,
  Stethoscope,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  APPT_LABELS,
  BAG_LABELS,
  MONTHS_PT,
  formatEur,
  formatIsoToPt,
  parseEuro,
  type AppointmentKind,
  type BabyAppointment,
  type BabyBagCategory,
  type BabyChecklistItem,
  type BabyExpense,
  type BabyMemory,
  type BabyProfile,
} from '../lib/types';
import { EmptyState, Modal, Notice } from './Ui';

type BabySection = 'PERFIL' | 'CONSULTAS' | 'MEMORIAS' | 'DESPESAS' | 'MALA';

export function BebeTab({
  babyName,
  profile,
  appointments,
  memories,
  expenses,
  checklist,
  onSaveProfile,
  onSaveAppointment,
  onToggleAppointment,
  onDeleteAppointment,
  onAddMemory,
  onDeleteMemory,
  onAddExpense,
  onToggleExpense,
  onDeleteExpense,
  onAddChecklistItem,
  onToggleChecklistItem,
  onResetChecklist,
  onDeleteChecklistItem,
}: {
  babyName?: string;
  profile: BabyProfile | null;
  appointments: BabyAppointment[];
  memories: BabyMemory[];
  expenses: BabyExpense[];
  checklist: BabyChecklistItem[];
  onSaveProfile: (exists: boolean, data: Omit<BabyProfile, 'id'>) => Promise<void>;
  onSaveAppointment: (existingId: string | null, input: { title: string; kind: AppointmentKind; date: string; notes: string; completed: boolean }) => Promise<void>;
  onToggleAppointment: (a: BabyAppointment) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
  onAddMemory: (month: number, year: number, text: string) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onAddExpense: (title: string, month: number, amount: number) => Promise<void>;
  onToggleExpense: (e: BabyExpense) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onAddChecklistItem: (title: string, category: BabyBagCategory) => Promise<void>;
  onToggleChecklistItem: (item: BabyChecklistItem) => Promise<void>;
  onResetChecklist: () => Promise<void>;
  onDeleteChecklistItem: (id: string) => Promise<void>;
}) {
  const [section, setSection] = useState<BabySection>('PERFIL');
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingAppt, setEditingAppt] = useState<{ item: BabyAppointment | null } | null>(null);
  const [addingMemory, setAddingMemory] = useState(false);
  const [addingExpense, setAddingExpense] = useState(false);
  const [bagFilter, setBagFilter] = useState<BabyBagCategory | 'ALL'>('ALL');
  const [newBagTitle, setNewBagTitle] = useState('');
  const [newBagCat, setNewBagCat] = useState<BabyBagCategory>('PASSEIO');

  const sortedAppts = useMemo(
    () => [...appointments].sort((a, b) => Number(a.completed) - Number(b.completed) || (a.date || '9999').localeCompare(b.date || '9999')),
    [appointments],
  );
  const sortedMemories = useMemo(
    () => [...memories].sort((a, b) => b.year - a.year || b.month - a.month),
    [memories],
  );
  const totalExpenses = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);
  const purchasedExpenses = useMemo(() => expenses.filter((e) => e.purchased).reduce((s, e) => s + e.amount, 0), [expenses]);
  const packedCount = useMemo(() => checklist.filter((i) => i.packed).length, [checklist]);
  const visibleBag = bagFilter === 'ALL' ? checklist : checklist.filter((i) => i.category === bagFilter);

  async function submitBagItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newBagTitle.trim()) return;
    await onAddChecklistItem(newBagTitle.trim(), newBagCat);
    setNewBagTitle('');
  }

  return (
    <div className="page-container">
      <div>
        <h1 style={{ fontSize: 30 }}>{babyName?.trim() || 'Bebé'}</h1>
        <p className="body muted">3 → 15 meses em 2027 · acompanhamento registado por vocês</p>
      </div>

      <div className="segmented" role="tablist" aria-label="Secções do bebé">
        {([
          ['PERFIL', 'Perfil'],
          ['CONSULTAS', 'Consultas'],
          ['MEMORIAS', 'Memórias'],
          ['DESPESAS', 'Despesas'],
          ['MALA', 'Mala'],
        ] as [BabySection, string][]).map(([id, label]) => (
          <button key={id} type="button" className={section === id ? 'active' : ''} onClick={() => setSection(id)}>
            {label}
          </button>
        ))}
      </div>

      {section === 'PERFIL' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card col" style={{ gap: 12 }}>
            <div className="row-between">
              <div className="row" style={{ gap: 8 }}>
                <Baby size={20} />
                <h2 style={{ fontSize: 20 }}>Dados práticos</h2>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingProfile(true)}>
                <Pencil size={15} /> Editar
              </button>
            </div>
            <div className="grid-2">
              <div className="card-elevated col" style={{ padding: 12, gap: 3 }}>
                <span className="small muted">Tamanho roupa</span>
                <strong>{profile?.clothingSize || 'Por definir'}</strong>
              </div>
              <div className="card-elevated col" style={{ padding: 12, gap: 3 }}>
                <span className="small muted">Tamanho fralda</span>
                <strong>{profile?.diaperSize || 'Por definir'}</strong>
              </div>
            </div>
            <div className="card-elevated col" style={{ padding: 12, gap: 4 }}>
              <span className="small muted">Alimentos introduzidos</span>
              <p className="body">{profile?.introducedFoods || 'Ainda sem registos.'}</p>
            </div>
            <div className="card-elevated col" style={{ padding: 12, gap: 4 }}>
              <span className="small muted">Alergias e notas importantes</span>
              <p className="body">{profile?.allergiesNotes || 'Ainda sem notas.'}</p>
            </div>
          </div>
          <Notice>Espaço pessoal de consulta rápida para ambos os pais — não substitui o Boletim de Saúde Infantil nem orientação clínica.</Notice>
        </div>
      )}

      {section === 'CONSULTAS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card row-between">
            <div className="col" style={{ gap: 2 }}>
              <h2 style={{ fontSize: 20 }}>Consultas e vacinas</h2>
              <span className="small muted">Regista apenas datas indicadas pelo vosso pediatra ou centro de saúde.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditingAppt({ item: null })}>
              <Plus size={16} /> Nova
            </button>
          </div>

          {sortedAppts.length === 0 ? (
            <EmptyState
              icon={<Stethoscope size={28} />}
              title="Sem consultas agendadas"
              description="Adiciona as datas marcadas para manter ambos sincronizados. A app não gera calendários médicos automáticos."
            />
          ) : (
            sortedAppts.map((a) => (
              <div key={a.id} className="card col" style={{ gap: 6 }}>
                <div className="row-between">
                  <button
                    type="button"
                    className="row"
                    style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }}
                    onClick={() => onToggleAppointment(a)}
                  >
                    {a.completed ? <CheckCircle2 size={22} /> : <Circle size={22} className="inactive" />}
                    <div className="col" style={{ gap: 2 }}>
                      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ textDecoration: a.completed ? 'line-through' : 'none', opacity: a.completed ? 0.65 : 1 }}>
                          {a.title}
                        </strong>
                        <span className="badge">{APPT_LABELS[a.kind]}</span>
                      </div>
                      <span className="small muted">{a.date ? formatIsoToPt(a.date) : 'Sem data definida'}</span>
                    </div>
                  </button>
                  <div className="row" style={{ gap: 2 }}>
                    <button type="button" className="icon-btn" aria-label="Editar consulta" onClick={() => setEditingAppt({ item: a })}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="icon-btn" aria-label="Eliminar consulta" onClick={() => onDeleteAppointment(a.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {a.notes && <p className="small muted" style={{ paddingLeft: 32 }}>{a.notes}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {section === 'MEMORIAS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="row-between">
            <h2 style={{ fontSize: 20 }}>Marcos e memórias</h2>
            <button type="button" className="btn btn-primary" onClick={() => setAddingMemory(true)}>
              <Plus size={16} /> Registar
            </button>
          </div>
          {sortedMemories.length === 0 ? (
            <EmptyState
              icon={<Heart size={28} />}
              title="Ainda sem memórias"
              description="Guarda primeiras palavras, risos, passeios ou pequenas conquistas de cada mês."
            />
          ) : (
            sortedMemories.map((m) => (
              <div key={m.id} className="card col" style={{ gap: 6 }}>
                <div className="row-between">
                  <span className="badge">{MONTHS_PT[Math.max(0, Math.min(11, m.month - 1))]} {m.year}</span>
                  <button type="button" className="icon-btn" aria-label="Eliminar memória" onClick={() => onDeleteMemory(m.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <p className="body">{m.text}</p>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'DESPESAS' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card row-between">
            <div className="col" style={{ gap: 2 }}>
              <span className="label">Orçamento bebé</span>
              <h2 style={{ fontSize: 22 }}>{formatEur(totalExpenses)}</h2>
              <span className="small muted">Comprado: {formatEur(purchasedExpenses)}</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setAddingExpense(true)}>
              <Plus size={16} /> Nova
            </button>
          </div>
          {expenses.length === 0 ? (
            <EmptyState
              icon={<Wallet size={28} />}
              title="Sem despesas previstas"
              description="Planeia cadeira auto, creche, roupa da estação ou material essencial."
            />
          ) : (
            [...expenses].sort((a, b) => a.month - b.month).map((e) => (
              <div key={e.id} className="card row-between" style={{ padding: '14px 16px' }}>
                <button
                  type="button"
                  className="row"
                  style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }}
                  onClick={() => onToggleExpense(e)}
                >
                  {e.purchased ? <CheckCircle2 size={22} /> : <Circle size={22} className="inactive" />}
                  <div className="col" style={{ gap: 2 }}>
                    <strong style={{ textDecoration: e.purchased ? 'line-through' : 'none', opacity: e.purchased ? 0.65 : 1 }}>
                      {e.title}
                    </strong>
                    <span className="small muted">
                      {MONTHS_PT[Math.max(0, Math.min(11, e.month - 1))]} · {e.purchased ? 'Comprado' : 'Previsto'}
                    </span>
                  </div>
                </button>
                <div className="row" style={{ gap: 4 }}>
                  <strong style={{ fontSize: 14 }}>{formatEur(e.amount)}</strong>
                  <button type="button" className="icon-btn" aria-label="Eliminar despesa" onClick={() => onDeleteExpense(e.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'MALA' && (
        <div className="col" style={{ gap: 12 }}>
          <div className="card col" style={{ gap: 10 }}>
            <div className="row-between">
              <div className="col" style={{ gap: 2 }}>
                <h2 style={{ fontSize: 20 }}>Mala de passeio e creche</h2>
                <span className="small muted">{packedCount} de {checklist.length} itens prontos</span>
              </div>
              {packedCount > 0 && (
                <button type="button" className="btn btn-secondary" onClick={onResetChecklist}>
                  <RotateCcw size={15} /> Limpar
                </button>
              )}
            </div>
            <form className="col" onSubmit={submitBagItem} style={{ gap: 8 }}>
              <div className="row" style={{ gap: 8 }}>
                <input
                  value={newBagTitle}
                  onChange={(e) => setNewBagTitle(e.target.value)}
                  placeholder="Adicionar item (ex.: fraldas, muda extra)"
                />
                <button type="submit" className="btn btn-primary" disabled={!newBagTitle.trim()}>
                  <Plus size={18} />
                </button>
              </div>
              <div className="chip-row">
                {(['PASSEIO', 'CRECHE', 'FARMACIA'] as BabyBagCategory[]).map((cat) => (
                  <button key={cat} type="button" className={`chip ${newBagCat === cat ? 'active' : ''}`} onClick={() => setNewBagCat(cat)}>
                    {BAG_LABELS[cat]}
                  </button>
                ))}
              </div>
            </form>
          </div>

          <div className="chip-row">
            <button type="button" className={`chip ${bagFilter === 'ALL' ? 'active' : ''}`} onClick={() => setBagFilter('ALL')}>
              Tudo ({checklist.length})
            </button>
            {(['PASSEIO', 'CRECHE', 'FARMACIA'] as BabyBagCategory[]).map((cat) => (
              <button key={cat} type="button" className={`chip ${bagFilter === cat ? 'active' : ''}`} onClick={() => setBagFilter(cat)}>
                {BAG_LABELS[cat]} ({checklist.filter((i) => i.category === cat).length})
              </button>
            ))}
          </div>

          {visibleBag.length === 0 ? (
            <EmptyState
              icon={<Backpack size={28} />}
              title="Checklist vazia"
              description="Adiciona os itens essenciais para sair de casa ou preparar a mochila da creche sem esquecer nada."
            />
          ) : (
            visibleBag.map((item) => (
              <div key={item.id} className="card row-between" style={{ padding: '12px 16px' }}>
                <button
                  type="button"
                  className="row"
                  style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }}
                  onClick={() => onToggleChecklistItem(item)}
                >
                  {item.packed ? <CheckCircle2 size={20} /> : <Circle size={20} className="inactive" />}
                  <span style={{ textDecoration: item.packed ? 'line-through' : 'none', opacity: item.packed ? 0.65 : 1 }}>
                    {item.title}
                  </span>
                  <span className="badge">{BAG_LABELS[item.category]}</span>
                </button>
                <button type="button" className="icon-btn" aria-label="Remover item" onClick={() => onDeleteChecklistItem(item.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {editingProfile && (
        <ProfileModal
          initial={profile}
          onClose={() => setEditingProfile(false)}
          onSave={async (data) => {
            await onSaveProfile(Boolean(profile), data);
            setEditingProfile(false);
          }}
        />
      )}

      {editingAppt && (
        <ApptModal
          initial={editingAppt.item}
          onClose={() => setEditingAppt(null)}
          onSave={async (data) => {
            await onSaveAppointment(editingAppt.item?.id ?? null, data);
            setEditingAppt(null);
          }}
        />
      )}

      {addingMemory && (
        <MemoryModal
          onClose={() => setAddingMemory(false)}
          onSave={async (month, year, text) => {
            await onAddMemory(month, year, text);
            setAddingMemory(false);
          }}
        />
      )}

      {addingExpense && (
        <BabyExpenseModal
          onClose={() => setAddingExpense(false)}
          onSave={async (title, month, amount) => {
            await onAddExpense(title, month, amount);
            setAddingExpense(false);
          }}
        />
      )}
    </div>
  );
}

function ProfileModal({
  initial,
  onClose,
  onSave,
}: {
  initial: BabyProfile | null;
  onClose: () => void;
  onSave: (data: Omit<BabyProfile, 'id'>) => Promise<void>;
}) {
  const [clothingSize, setClothingSize] = useState(initial?.clothingSize ?? '');
  const [diaperSize, setDiaperSize] = useState(initial?.diaperSize ?? '');
  const [introducedFoods, setIntroducedFoods] = useState(initial?.introducedFoods ?? '');
  const [allergiesNotes, setAllergiesNotes] = useState(initial?.allergiesNotes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ clothingSize, diaperSize, introducedFoods, allergiesNotes });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível guardar o perfil.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Perfil da bebé" onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="grid-2">
          <div className="field">
            <label>Tamanho roupa</label>
            <input maxLength={60} value={clothingSize} onChange={(e) => setClothingSize(e.target.value)} placeholder="Ex.: 6-9M" />
          </div>
          <div className="field">
            <label>Tamanho fralda</label>
            <input maxLength={60} value={diaperSize} onChange={(e) => setDiaperSize(e.target.value)} placeholder="Ex.: 3" />
          </div>
        </div>
        <div className="field">
          <label>Alimentos introduzidos</label>
          <textarea rows={3} maxLength={1000} value={introducedFoods} onChange={(e) => setIntroducedFoods(e.target.value)} />
        </div>
        <div className="field">
          <label>Alergias e notas importantes</label>
          <textarea rows={2} maxLength={500} value={allergiesNotes} onChange={(e) => setAllergiesNotes(e.target.value)} />
        </div>
        {error && <Notice>{error}</Notice>}
        <button type="submit" className="btn btn-primary btn-full" disabled={busy}>Guardar perfil</button>
      </form>
    </Modal>
  );
}

function ApptModal({
  initial,
  onClose,
  onSave,
}: {
  initial: BabyAppointment | null;
  onClose: () => void;
  onSave: (data: { title: string; kind: AppointmentKind; date: string; notes: string; completed: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [kind, setKind] = useState<AppointmentKind>(initial?.kind ?? 'CONSULTA');
  const [date, setDate] = useState(initial?.date ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [completed, setCompleted] = useState(initial?.completed ?? false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onSave({ title, kind, date, notes, completed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? 'Editar registo' : 'Nova consulta ou vacina'} onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="field">
          <label>Título</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Consulta 6 meses" required />
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Tipo</label>
            <select value={kind} onChange={(e) => setKind(e.target.value as AppointmentKind)}>
              <option value="CONSULTA">Consulta</option>
              <option value="VACINA">Vacina</option>
            </select>
          </div>
          <div className="field">
            <label>Data</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Notas (opcional)</label>
          <textarea rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Local, perguntas para levar..." />
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setCompleted((c) => !c)}>
          {completed ? <CheckCircle2 size={16} /> : <Circle size={16} />} {completed ? 'Concluída' : 'Pendente'}
        </button>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar</button>
      </form>
    </Modal>
  );
}

function MemoryModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (month: number, year: number, text: string) => Promise<void>;
}) {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(Math.max(2026, new Date().getFullYear()));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await onSave(month, year, text);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Nova memória" onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="grid-2">
          <div className="field">
            <label>Mês</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS_PT.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Ano</label>
            <input type="number" min={2026} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value) || 2027)} />
          </div>
        </div>
        <div className="field">
          <label>O que querem recordar?</label>
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Primeira gargalhada, primeiro passeio..." required />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !text.trim()}>Guardar memória</button>
      </form>
    </Modal>
  );
}

function BabyExpenseModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (title: string, month: number, amount: number) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [month, setMonth] = useState(1);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onSave(title, month, parseEuro(amount));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Nova despesa da bebé" onClose={onClose}>
      <form className="col" onSubmit={submit} style={{ gap: 12 }}>
        <div className="field">
          <label>Descrição</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Cadeira auto, roupa" required />
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Mês previsto</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS_PT.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Valor (€)</label>
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Adicionar despesa</button>
      </form>
    </Modal>
  );
}
