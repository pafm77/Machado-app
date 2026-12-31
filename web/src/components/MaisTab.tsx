import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardList,
  Copy,
  Download,
  FileDown,
  FileText,
  Home,
  Lock,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  ShoppingCart,
  Snowflake,
  Trash2,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import {
  COUPLE_LABELS,
  FREQ_LABELS,
  MAINT_LABELS,
  MONTHS_PT,
  OWNER_LABELS,
  RECORD_LABELS,
  WEEKDAYS_PT,
  formatEur,
  formatIsoToPt,
  parseEuro,
  type CoupleDate,
  type CoupleDateKind,
  type Family,
  type FamilyRecipe,
  type HomeTask,
  type ImportantRecord,
  type ImportantRecordKind,
  type InviteCode,
  type MaintenanceItem,
  type MaintenanceKind,
  type MealDay,
  type MonthlyReview,
  type OwnerRole,
  type ShoppingItem,
  type TaskFrequency,
} from '../lib/types';
import { maskPhoneDisplay, type PinLockState } from '../lib/pinLock';
import { EmptyState, Modal, Notice, OwnerChips } from './Ui';

export type MaisSubpage =
  | 'MENU'
  | 'REFEICOES'
  | 'RECEITAS'
  | 'COMPRAS'
  | 'TAREFAS'
  | 'AGENDA'
  | 'CONTACTOS'
  | 'MANUTENCAO'
  | 'REVISAO'
  | 'DEFINICOES';

export function MaisTab({
  subpage,
  onNavigate,
  family,
  currentUid,
  invites,
  pinState,
  meals,
  recipes,
  shopping,
  homeTasks,
  coupleDates,
  importantRecords,
  maintenanceItems,
  reviews,
  onSaveMeal,
  onSaveRecipe,
  onDeleteRecipe,
  onSendRecipeToShopping,
  onAddShopping,
  onToggleShopping,
  onClearCheckedShopping,
  onDeleteShopping,
  onSaveHomeTask,
  onToggleHomeTask,
  onResetHomeTasks,
  onDeleteHomeTask,
  onSaveCoupleDate,
  onDeleteCoupleDate,
  onSaveRecord,
  onDeleteRecord,
  onSaveMaintenance,
  onToggleMaintenance,
  onDeleteMaintenance,
  onSaveReview,
  onUpdateFamily,
  onGenerateInvite,
  onRevokeInvite,
  onOpenPinSetup,
  onDisablePin,
  onExportCsv,
  onExportIcs,
  onPrintPdf,
  onSignOut,
  onNotify,
}: {
  subpage: MaisSubpage;
  onNavigate: (next: MaisSubpage) => void;
  family: Family;
  currentUid: string;
  invites: InviteCode[];
  pinState: PinLockState;
  meals: MealDay[];
  recipes: FamilyRecipe[];
  shopping: ShoppingItem[];
  homeTasks: HomeTask[];
  coupleDates: CoupleDate[];
  importantRecords: ImportantRecord[];
  maintenanceItems: MaintenanceItem[];
  reviews: MonthlyReview[];
  onSaveMeal: (dayKey: string, dayIndex: number, exists: boolean, lunch: string, dinner: string) => Promise<void>;
  onSaveRecipe: (existingId: string | null, data: { title: string; freezable: boolean; ingredients: string[]; notes: string }) => Promise<void>;
  onDeleteRecipe: (id: string) => Promise<void>;
  onSendRecipeToShopping: (recipe: FamilyRecipe) => Promise<void>;
  onAddShopping: (name: string, quantity: string) => Promise<void>;
  onToggleShopping: (item: ShoppingItem) => Promise<void>;
  onClearCheckedShopping: () => Promise<void>;
  onDeleteShopping: (id: string) => Promise<void>;
  onSaveHomeTask: (existingId: string | null, data: { title: string; frequency: TaskFrequency; owner: OwnerRole; room: string; done: boolean }) => Promise<void>;
  onToggleHomeTask: (t: HomeTask) => Promise<void>;
  onResetHomeTasks: () => Promise<void>;
  onDeleteHomeTask: (id: string) => Promise<void>;
  onSaveCoupleDate: (existingId: string | null, data: { title: string; kind: CoupleDateKind; date: string; who: string; notes: string }) => Promise<void>;
  onDeleteCoupleDate: (id: string) => Promise<void>;
  onSaveRecord: (existingId: string | null, data: { title: string; kind: ImportantRecordKind; phone: string; reference: string; expiryDate: string; notes: string }) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
  onSaveMaintenance: (existingId: string | null, data: { title: string; kind: MaintenanceKind; dueDate: string; estimatedCost: number; completed: boolean; notes: string }) => Promise<void>;
  onToggleMaintenance: (m: MaintenanceItem) => Promise<void>;
  onDeleteMaintenance: (id: string) => Promise<void>;
  onSaveReview: (ym: string, exists: boolean, wentWell: string, toAdjust: string) => Promise<void>;
  onUpdateFamily: (name: string, babyName: string) => Promise<void>;
  onGenerateInvite: () => Promise<void>;
  onRevokeInvite: (code: string) => Promise<void>;
  onOpenPinSetup: () => void;
  onDisablePin: () => void;
  onExportCsv: () => void;
  onExportIcs: () => void;
  onPrintPdf: () => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}) {
  if (subpage === 'MENU') {
    const items: { id: MaisSubpage; label: string; desc: string; icon: React.ReactNode; meta?: string }[] = [
      { id: 'COMPRAS', label: 'Lista de compras', desc: 'Sincronizada em tempo real', icon: <ShoppingCart size={20} />, meta: `${shopping.filter((i) => !i.checked).length} pendentes` },
      { id: 'REFEICOES', label: 'Ementa semanal', desc: 'Almoços e jantares da semana', icon: <UtensilsCrossed size={20} /> },
      { id: 'RECEITAS', label: 'Receitas da família', desc: 'Dose dupla, congelação e ingredientes', icon: <BookOpen size={20} />, meta: `${recipes.length}` },
      { id: 'TAREFAS', label: 'Tarefas da casa', desc: 'Rotinas partilhadas por divisão', icon: <Home size={20} />, meta: `${homeTasks.filter((t) => !t.done).length} ativas` },
      { id: 'AGENDA', label: 'Agenda e rede de apoio', desc: 'Folgas, férias, apoio bebé e a dois', icon: <CalendarHeart size={20} />, meta: `${coupleDates.length}` },
      { id: 'CONTACTOS', label: 'Contactos e documentos', desc: 'Pediatra, escola, seguros e validades', icon: <FileText size={20} />, meta: `${importantRecords.length}` },
      { id: 'MANUTENCAO', label: 'Manutenção carro e casa', desc: 'Inspeções, revisões e reparações', icon: <Wrench size={20} />, meta: `${maintenanceItems.filter((m) => !m.completed).length} pendentes` },
      { id: 'REVISAO', label: 'Revisão mensal (5 min)', desc: 'O que correu bem e o que ajustar', icon: <ClipboardList size={20} />, meta: `${reviews.length} meses` },
      { id: 'DEFINICOES', label: 'Definições e exportações', desc: 'Família, PIN, CSV, .ics e PDF 2027', icon: <Settings size={20} /> },
    ];

    return (
      <div className="page-container">
        <div>
          <h1 style={{ fontSize: 30 }}>Mais</h1>
          <p className="body muted">Organização diária e definições de {family.name}</p>
        </div>
        <div className="col" style={{ gap: 8 }}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="card card-interactive row-between"
              style={{ width: '100%', textAlign: 'left', padding: '14px 16px' }}
              onClick={() => onNavigate(item.id)}
            >
              <div className="row" style={{ gap: 12 }}>
                <div className="card-elevated" style={{ width: 40, height: 40, padding: 0, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {item.icon}
                </div>
                <div className="col" style={{ gap: 2 }}>
                  <strong style={{ fontSize: 15 }}>{item.label}</strong>
                  <span className="small muted">{item.desc}</span>
                </div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {item.meta && <span className="small muted">{item.meta}</span>}
                <ChevronRight size={18} className="muted" />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const backHeader = (title: string, subtitle?: string) => (
    <div className="row" style={{ gap: 8 }}>
      <button type="button" className="icon-btn" onClick={() => onNavigate('MENU')} aria-label="Voltar ao menu">
        <ArrowLeft size={20} />
      </button>
      <div>
        <h1 style={{ fontSize: 24 }}>{title}</h1>
        {subtitle && <p className="small muted">{subtitle}</p>}
      </div>
    </div>
  );

  if (subpage === 'COMPRAS') {
    return <ShoppingSubpage header={backHeader('Lista de compras', 'Partilhada em tempo real')} items={shopping} onAdd={onAddShopping} onToggle={onToggleShopping} onClear={onClearCheckedShopping} onDelete={onDeleteShopping} />;
  }
  if (subpage === 'REFEICOES') {
    return <MealsSubpage header={backHeader('Ementa semanal', 'Planeamento simples de segunda a domingo')} meals={meals} onSave={onSaveMeal} />;
  }
  if (subpage === 'RECEITAS') {
    return <RecipesSubpage header={backHeader('Receitas da família', 'Envia ingredientes para Compras ou para a Ementa')} recipes={recipes} meals={meals} onSave={onSaveRecipe} onDelete={onDeleteRecipe} onSendToShopping={onSendRecipeToShopping} onSaveMeal={onSaveMeal} onNotify={onNotify} />;
  }
  if (subpage === 'TAREFAS') {
    return <TasksSubpage header={backHeader('Tarefas da casa')} items={homeTasks} onSave={onSaveHomeTask} onToggle={onToggleHomeTask} onReset={onResetHomeTasks} onDelete={onDeleteHomeTask} />;
  }
  if (subpage === 'AGENDA') {
    return <AgendaSubpage header={backHeader('Agenda e rede de apoio')} items={coupleDates} onSave={onSaveCoupleDate} onDelete={onDeleteCoupleDate} />;
  }
  if (subpage === 'CONTACTOS') {
    return <RecordsSubpage header={backHeader('Contactos e documentos')} items={importantRecords} onSave={onSaveRecord} onDelete={onDeleteRecord} />;
  }
  if (subpage === 'MANUTENCAO') {
    return <MaintenanceSubpage header={backHeader('Manutenção carro e casa')} items={maintenanceItems} onSave={onSaveMaintenance} onToggle={onToggleMaintenance} onDelete={onDeleteMaintenance} />;
  }
  if (subpage === 'REVISAO') {
    return <ReviewSubpage header={backHeader('Revisão mensal', '5 minutos no fim de cada mês')} reviews={reviews} onSave={onSaveReview} onNotify={onNotify} />;
  }

  return (
    <SettingsSubpage
      header={backHeader('Definições', 'Família, segurança e exportações')}
      family={family}
      currentUid={currentUid}
      invites={invites}
      pinState={pinState}
      onUpdateFamily={onUpdateFamily}
      onGenerateInvite={onGenerateInvite}
      onRevokeInvite={onRevokeInvite}
      onOpenPinSetup={onOpenPinSetup}
      onDisablePin={onDisablePin}
      onExportCsv={onExportCsv}
      onExportIcs={onExportIcs}
      onPrintPdf={onPrintPdf}
      onSignOut={onSignOut}
      onNotify={onNotify}
    />
  );
}

function ShoppingSubpage({
  header,
  items,
  onAdd,
  onToggle,
  onClear,
  onDelete,
}: {
  header: React.ReactNode;
  items: ShoppingItem[];
  onAdd: (name: string, qty: string) => Promise<void>;
  onToggle: (i: ShoppingItem) => Promise<void>;
  onClear: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const checkedCount = items.filter((i) => i.checked).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await onAdd(name.trim(), qty.trim());
    setName('');
    setQty('');
  }

  const sorted = [...items].sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name));

  return (
    <div className="page-container">
      {header}
      <form className="card col" onSubmit={submit} style={{ gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Produto (ex.: leite, fruta)" />
          <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qtd." style={{ width: 92 }} />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={!name.trim()}>
          <Plus size={16} /> Adicionar à lista
        </button>
      </form>
      {checkedCount > 0 && (
        <button type="button" className="btn btn-secondary" onClick={onClear}>
          <Trash2 size={15} /> Limpar {checkedCount} comprados
        </button>
      )}
      {sorted.length === 0 ? (
        <EmptyState icon={<ShoppingCart size={28} />} title="Lista vazia" description="Adiciona produtos para fazerem as compras em sincronia." />
      ) : (
        sorted.map((item) => (
          <div key={item.id} className="card row-between" style={{ padding: '12px 16px' }}>
            <button type="button" className="row" style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }} onClick={() => onToggle(item)}>
              {item.checked ? <CheckCircle2 size={20} /> : <Circle size={20} className="inactive" />}
              <span style={{ textDecoration: item.checked ? 'line-through' : 'none', opacity: item.checked ? 0.6 : 1 }}>
                {item.name} {item.quantity ? <span className="small muted">({item.quantity})</span> : null}
              </span>
            </button>
            <button type="button" className="icon-btn" aria-label="Remover item" onClick={() => onDelete(item.id)}>
              <Trash2 size={16} />
            </button>
          </div>
        ))
      )}
    </div>
  );
}

function MealsSubpage({
  header,
  meals,
  onSave,
}: {
  header: React.ReactNode;
  meals: MealDay[];
  onSave: (dayKey: string, dayIndex: number, exists: boolean, lunch: string, dinner: string) => Promise<void>;
}) {
  const byKey = useMemo(() => {
    const map: Record<string, MealDay> = {};
    meals.forEach((m) => { map[m.id] = m; });
    return map;
  }, [meals]);
  const [editing, setEditing] = useState<{ key: string; idx: number; label: string } | null>(null);

  return (
    <div className="page-container">
      {header}
      <div className="col" style={{ gap: 8 }}>
        {WEEKDAYS_PT.map((day, idx) => {
          const row = byKey[day.key];
          return (
            <button
              key={day.key}
              type="button"
              className="card card-interactive col"
              style={{ width: '100%', textAlign: 'left', gap: 6 }}
              onClick={() => setEditing({ key: day.key, idx, label: day.label })}
            >
              <div className="row-between">
                <strong style={{ fontSize: 15 }}>{day.label}</strong>
                <Pencil size={15} className="muted" />
              </div>
              <div className="small muted">Almoço: <span style={{ color: row?.lunch ? 'var(--mono-text)' : 'var(--mono-inactive)' }}>{row?.lunch || 'Por definir'}</span></div>
              <div className="small muted">Jantar: <span style={{ color: row?.dinner ? 'var(--mono-text)' : 'var(--mono-inactive)' }}>{row?.dinner || 'Por definir'}</span></div>
            </button>
          );
        })}
      </div>
      {editing && (
        <MealModal
          label={editing.label}
          initial={byKey[editing.key] ?? null}
          onClose={() => setEditing(null)}
          onSave={async (lunch, dinner) => {
            await onSave(editing.key, editing.idx, Boolean(byKey[editing.key]), lunch, dinner);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function MealModal({ label, initial, onClose, onSave }: { label: string; initial: MealDay | null; onClose: () => void; onSave: (l: string, d: string) => Promise<void> }) {
  const [lunch, setLunch] = useState(initial?.lunch ?? '');
  const [dinner, setDinner] = useState(initial?.dinner ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={label} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await onSave(lunch, dinner); } finally { setBusy(false); } }}>
        <div className="field"><label>Almoço</label><input value={lunch} onChange={(e) => setLunch(e.target.value)} placeholder="Ex.: Sopa e salada" /></div>
        <div className="field"><label>Jantar</label><input value={dinner} onChange={(e) => setDinner(e.target.value)} placeholder="Ex.: Peixe assado com legumes" /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy}>Guardar dia</button>
      </form>
    </Modal>
  );
}

function RecipesSubpage({
  header,
  recipes,
  meals,
  onSave,
  onDelete,
  onSendToShopping,
  onSaveMeal,
  onNotify,
}: {
  header: React.ReactNode;
  recipes: FamilyRecipe[];
  meals: MealDay[];
  onSave: (id: string | null, data: { title: string; freezable: boolean; ingredients: string[]; notes: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onSendToShopping: (r: FamilyRecipe) => Promise<void>;
  onSaveMeal: (dayKey: string, dayIndex: number, exists: boolean, lunch: string, dinner: string) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<{ item: FamilyRecipe | null } | null>(null);
  const [assigning, setAssigning] = useState<FamilyRecipe | null>(null);
  const [filterFreezable, setFilterFreezable] = useState(false);

  const visible = filterFreezable ? recipes.filter((r) => r.freezable) : recipes;

  return (
    <div className="page-container">
      {header}
      <div className="row-between">
        <button type="button" className={`chip ${filterFreezable ? 'active' : ''}`} onClick={() => setFilterFreezable((f) => !f)}>
          <span className="row" style={{ gap: 6 }}><Snowflake size={14} /> Dá para congelar</span>
        </button>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ item: null })}>
          <Plus size={16} /> Nova receita
        </button>
      </div>
      {visible.length === 0 ? (
        <EmptyState icon={<BookOpen size={28} />} title="Sem receitas guardadas" description="Guarda pratos rápidos e de dose dupla para simplificar a semana." />
      ) : (
        visible.map((r) => (
          <div key={r.id} className="card col" style={{ gap: 10 }}>
            <div className="row-between">
              <div className="col" style={{ gap: 3 }}>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 16 }}>{r.title}</strong>
                  {r.freezable && <span className="badge"><Snowflake size={11} /> Congelável</span>}
                </div>
                <span className="small muted">{r.ingredients.length} ingredientes</span>
              </div>
              <div className="row" style={{ gap: 2 }}>
                <button type="button" className="icon-btn" aria-label="Editar receita" onClick={() => setEditing({ item: r })}><Pencil size={16} /></button>
                <button type="button" className="icon-btn" aria-label="Eliminar receita" onClick={() => onDelete(r.id)}><Trash2 size={16} /></button>
              </div>
            </div>
            {r.ingredients.length > 0 && <p className="small muted">{r.ingredients.join(', ')}</p>}
            {r.notes && <p className="small muted">{r.notes}</p>}
            <div className="grid-2">
              <button type="button" className="btn btn-secondary" onClick={async () => { await onSendToShopping(r); onNotify('Ingredientes enviados para Compras.'); }} disabled={r.ingredients.length === 0}>
                <ShoppingCart size={15} /> Para Compras
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setAssigning(r)}>
                <CalendarDays size={15} /> Pôr na Ementa
              </button>
            </div>
          </div>
        ))
      )}

      {editing && (
        <RecipeModal
          initial={editing.item}
          onClose={() => setEditing(null)}
          onSave={async (data) => { await onSave(editing.item?.id ?? null, data); setEditing(null); }}
        />
      )}

      {assigning && (
        <AssignMealModal
          recipe={assigning}
          meals={meals}
          onClose={() => setAssigning(null)}
          onAssign={async (dayKey, dayIndex, slot) => {
            const existing = meals.find((m) => m.id === dayKey);
            const lunch = slot === 'lunch' ? assigning.title : existing?.lunch ?? '';
            const dinner = slot === 'dinner' ? assigning.title : existing?.dinner ?? '';
            await onSaveMeal(dayKey, dayIndex, Boolean(existing), lunch, dinner);
            setAssigning(null);
            onNotify('Receita adicionada à ementa semanal.');
          }}
        />
      )}
    </div>
  );
}

function RecipeModal({ initial, onClose, onSave }: { initial: FamilyRecipe | null; onClose: () => void; onSave: (d: { title: string; freezable: boolean; ingredients: string[]; notes: string }) => Promise<void> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [freezable, setFreezable] = useState(initial?.freezable ?? false);
  const [ingText, setIngText] = useState(initial?.ingredients.join('\n') ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={initial ? 'Editar receita' : 'Nova receita'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setBusy(true);
        try {
          const ingredients = ingText.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
          await onSave({ title, freezable, ingredients, notes });
        } finally {
          setBusy(false);
        }
      }}>
        <div className="field"><label>Nome do prato</label><input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
        <button type="button" className="btn btn-secondary" onClick={() => setFreezable((f) => !f)}>
          <Snowflake size={15} /> {freezable ? 'Sim, dá para congelar' : 'Marcar como congelável'}
        </button>
        <div className="field"><label>Ingredientes (um por linha ou vírgulas)</label><textarea rows={4} value={ingText} onChange={(e) => setIngText(e.target.value)} placeholder="Arroz&#10;Frango&#10;Brócolos" /></div>
        <div className="field"><label>Notas / preparação</label><textarea rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar receita</button>
      </form>
    </Modal>
  );
}

function AssignMealModal({ recipe, onClose, onAssign }: { recipe: FamilyRecipe; meals: MealDay[]; onClose: () => void; onAssign: (key: string, idx: number, slot: 'lunch' | 'dinner') => Promise<void> }) {
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<'lunch' | 'dinner'>('dinner');
  return (
    <Modal title={`Agendar "${recipe.title}"`} onClose={onClose}>
      <div className="col" style={{ gap: 12 }}>
        <div className="field">
          <label>Dia da semana</label>
          <select value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))}>
            {WEEKDAYS_PT.map((d, i) => <option key={d.key} value={i}>{d.label}</option>)}
          </select>
        </div>
        <div className="segmented">
          <button type="button" className={slot === 'lunch' ? 'active' : ''} onClick={() => setSlot('lunch')}>Almoço</button>
          <button type="button" className={slot === 'dinner' ? 'active' : ''} onClick={() => setSlot('dinner')}>Jantar</button>
        </div>
        <button type="button" className="btn btn-primary btn-full" onClick={() => onAssign(WEEKDAYS_PT[dayIdx].key, dayIdx, slot)}>
          Confirmar na ementa
        </button>
      </div>
    </Modal>
  );
}

function TasksSubpage({ header, items, onSave, onToggle, onReset, onDelete }: { header: React.ReactNode; items: HomeTask[]; onSave: (id: string | null, d: { title: string; frequency: TaskFrequency; owner: OwnerRole; room: string; done: boolean }) => Promise<void>; onToggle: (t: HomeTask) => Promise<void>; onReset: () => Promise<void>; onDelete: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<{ item: HomeTask | null } | null>(null);
  const doneCount = items.filter((t) => t.done).length;
  return (
    <div className="page-container">
      {header}
      <div className="row-between">
        <button type="button" className="btn btn-secondary" onClick={onReset} disabled={doneCount === 0}>
          <RotateCcw size={15} /> Reiniciar ({doneCount})
        </button>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ item: null })}>
          <Plus size={16} /> Nova tarefa
        </button>
      </div>
      {items.length === 0 ? (
        <EmptyState icon={<Home size={28} />} title="Sem tarefas da casa" description="Distribui limpezas, lavandaria e rotinas entre ambos sem sobrecarga." />
      ) : (
        [...items].sort((a, b) => Number(a.done) - Number(b.done)).map((t) => (
          <div key={t.id} className="card row-between" style={{ padding: '12px 16px' }}>
            <button type="button" className="row" style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }} onClick={() => onToggle(t)}>
              {t.done ? <CheckCircle2 size={20} /> : <Circle size={20} className="inactive" />}
              <div className="col" style={{ gap: 2 }}>
                <strong style={{ textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.6 : 1 }}>{t.title}</strong>
                <span className="small muted">{FREQ_LABELS[t.frequency]} · {OWNER_LABELS[t.owner]}{t.room ? ` · ${t.room}` : ''}</span>
              </div>
            </button>
            <div className="row" style={{ gap: 2 }}>
              <button type="button" className="icon-btn" aria-label="Editar tarefa" onClick={() => setEditing({ item: t })}><Pencil size={16} /></button>
              <button type="button" className="icon-btn" aria-label="Eliminar tarefa" onClick={() => onDelete(t.id)}><Trash2 size={16} /></button>
            </div>
          </div>
        ))
      )}
      {editing && <TaskModal initial={editing.item} onClose={() => setEditing(null)} onSave={async (d) => { await onSave(editing.item?.id ?? null, d); setEditing(null); }} />}
    </div>
  );
}

function TaskModal({ initial, onClose, onSave }: { initial: HomeTask | null; onClose: () => void; onSave: (d: { title: string; frequency: TaskFrequency; owner: OwnerRole; room: string; done: boolean }) => Promise<void> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [frequency, setFrequency] = useState<TaskFrequency>(initial?.frequency ?? 'SEMANAL');
  const [owner, setOwner] = useState<OwnerRole>(initial?.owner ?? 'AMBOS');
  const [room, setRoom] = useState(initial?.room ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={initial ? 'Editar tarefa' : 'Nova tarefa'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; setBusy(true); try { await onSave({ title, frequency, owner, room, done: initial?.done ?? false }); } finally { setBusy(false); } }}>
        <div className="field"><label>Tarefa</label><input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
        <div className="grid-2">
          <div className="field">
            <label>Frequência</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as TaskFrequency)}>
              {(Object.keys(FREQ_LABELS) as TaskFrequency[]).map((f) => <option key={f} value={f}>{FREQ_LABELS[f]}</option>)}
            </select>
          </div>
          <div className="field"><label>Divisão</label><input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Cozinha, Sala..." /></div>
        </div>
        <div className="field"><label>Responsável</label><OwnerChips value={owner} onChange={setOwner} /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar tarefa</button>
      </form>
    </Modal>
  );
}

function AgendaSubpage({ header, items, onSave, onDelete }: { header: React.ReactNode; items: CoupleDate[]; onSave: (id: string | null, d: { title: string; kind: CoupleDateKind; date: string; who: string; notes: string }) => Promise<void>; onDelete: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<{ item: CoupleDate | null } | null>(null);
  return (
    <div className="page-container">
      {header}
      <button type="button" className="btn btn-primary btn-full" onClick={() => setEditing({ item: null })}>
        <Plus size={16} /> Novo momento ou apoio
      </button>
      {items.length === 0 ? (
        <EmptyState icon={<CalendarHeart size={28} />} title="Agenda vazia" description="Regista folgas, férias, apoio familiar para a bebé e noites a dois." />
      ) : (
        [...items].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')).map((d) => (
          <div key={d.id} className="card col" style={{ gap: 6 }}>
            <div className="row-between">
              <div className="col" style={{ gap: 3 }}>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <strong>{d.title}</strong>
                  <span className="badge">{COUPLE_LABELS[d.kind]}</span>
                </div>
                <span className="small muted">{[d.date ? formatIsoToPt(d.date) : '', d.who].filter(Boolean).join(' · ') || 'Sem data'}</span>
              </div>
              <div className="row" style={{ gap: 2 }}>
                <button type="button" className="icon-btn" aria-label="Editar evento" onClick={() => setEditing({ item: d })}><Pencil size={16} /></button>
                <button type="button" className="icon-btn" aria-label="Eliminar evento" onClick={() => onDelete(d.id)}><Trash2 size={16} /></button>
              </div>
            </div>
            {d.notes && <p className="small muted">{d.notes}</p>}
          </div>
        ))
      )}
      {editing && <AgendaModal initial={editing.item} onClose={() => setEditing(null)} onSave={async (d) => { await onSave(editing.item?.id ?? null, d); setEditing(null); }} />}
    </div>
  );
}

function AgendaModal({ initial, onClose, onSave }: { initial: CoupleDate | null; onClose: () => void; onSave: (d: { title: string; kind: CoupleDateKind; date: string; who: string; notes: string }) => Promise<void> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [kind, setKind] = useState<CoupleDateKind>(initial?.kind ?? 'A_DOIS');
  const [date, setDate] = useState(initial?.date ?? '');
  const [who, setWho] = useState(initial?.who ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={initial ? 'Editar agenda' : 'Novo evento'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; setBusy(true); try { await onSave({ title, kind, date, who, notes }); } finally { setBusy(false); } }}>
        <div className="field"><label>Título</label><input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
        <div className="grid-2">
          <div className="field">
            <label>Tipo</label>
            <select value={kind} onChange={(e) => setKind(e.target.value as CoupleDateKind)}>
              {(Object.keys(COUPLE_LABELS) as CoupleDateKind[]).map((k) => <option key={k} value={k}>{COUPLE_LABELS[k]}</option>)}
            </select>
          </div>
          <div className="field"><label>Data</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        </div>
        <div className="field"><label>Com quem / apoio</label><input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Ex.: Avós, ambos" /></div>
        <div className="field"><label>Notas</label><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar</button>
      </form>
    </Modal>
  );
}

function RecordsSubpage({ header, items, onSave, onDelete }: { header: React.ReactNode; items: ImportantRecord[]; onSave: (id: string | null, d: { title: string; kind: ImportantRecordKind; phone: string; reference: string; expiryDate: string; notes: string }) => Promise<void>; onDelete: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<{ item: ImportantRecord | null } | null>(null);
  return (
    <div className="page-container">
      {header}
      <Notice>Não guardes palavras-passe, códigos PIN ou números de cartão bancário completos neste espaço.</Notice>
      <button type="button" className="btn btn-primary btn-full" onClick={() => setEditing({ item: null })}>
        <Plus size={16} /> Novo contacto ou documento
      </button>
      {items.length === 0 ? (
        <EmptyState icon={<FileText size={28} />} title="Sem registos" description="Guarda pediatra, creche, assistência do seguro e datas de validade do CC ou passaporte." />
      ) : (
        items.map((rec) => (
          <div key={rec.id} className="card col" style={{ gap: 8 }}>
            <div className="row-between">
              <div className="col" style={{ gap: 3 }}>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <strong>{rec.title}</strong>
                  <span className="badge">{RECORD_LABELS[rec.kind]}</span>
                </div>
                <span className="small muted">
                  {[rec.reference ? `Ref.: ${rec.reference}` : '', rec.expiryDate ? `Validade: ${formatIsoToPt(rec.expiryDate)}` : ''].filter(Boolean).join(' · ')}
                </span>
              </div>
              <div className="row" style={{ gap: 2 }}>
                <button type="button" className="icon-btn" aria-label="Editar registo" onClick={() => setEditing({ item: rec })}><Pencil size={16} /></button>
                <button type="button" className="icon-btn" aria-label="Eliminar registo" onClick={() => onDelete(rec.id)}><Trash2 size={16} /></button>
              </div>
            </div>
            {rec.phone && (
              <a className="btn btn-secondary" href={`tel:${rec.phone.replace(/[^\d+]/g, '')}`} style={{ textDecoration: 'none', alignSelf: 'flex-start', minHeight: 40, padding: '8px 14px' }}>
                <Phone size={15} /> {rec.phone}
              </a>
            )}
            {rec.notes && <p className="small muted">{rec.notes}</p>}
          </div>
        ))
      )}
      {editing && <RecordModal initial={editing.item} onClose={() => setEditing(null)} onSave={async (d) => { await onSave(editing.item?.id ?? null, d); setEditing(null); }} />}
    </div>
  );
}

function RecordModal({ initial, onClose, onSave }: { initial: ImportantRecord | null; onClose: () => void; onSave: (d: { title: string; kind: ImportantRecordKind; phone: string; reference: string; expiryDate: string; notes: string }) => Promise<void> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [kind, setKind] = useState<ImportantRecordKind>(initial?.kind ?? 'CONTACTO');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [reference, setReference] = useState(initial?.reference ?? '');
  const [expiryDate, setExpiryDate] = useState(initial?.expiryDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={initial ? 'Editar registo' : 'Novo contacto ou documento'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; setBusy(true); try { await onSave({ title, kind, phone, reference, expiryDate, notes }); } finally { setBusy(false); } }}>
        <div className="field"><label>Título</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Pediatra, Cartão de Cidadão" required /></div>
        <div className="segmented">
          <button type="button" className={kind === 'CONTACTO' ? 'active' : ''} onClick={() => setKind('CONTACTO')}>Contacto</button>
          <button type="button" className={kind === 'DOCUMENTO' ? 'active' : ''} onClick={() => setKind('DOCUMENTO')}>Documento</button>
        </div>
        <div className="grid-2">
          <div className="field"><label>Telefone (opcional)</label><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+351 21..." /></div>
          <div className="field"><label>Validade (opcional)</label><input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
        </div>
        <div className="field"><label>Referência / apólice (sem PINs)</label><input value={reference} onChange={(e) => setReference(e.target.value)} /></div>
        <div className="field"><label>Notas</label><textarea rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar</button>
      </form>
    </Modal>
  );
}

function MaintenanceSubpage({ header, items, onSave, onToggle, onDelete }: { header: React.ReactNode; items: MaintenanceItem[]; onSave: (id: string | null, d: { title: string; kind: MaintenanceKind; dueDate: string; estimatedCost: number; completed: boolean; notes: string }) => Promise<void>; onToggle: (m: MaintenanceItem) => Promise<void>; onDelete: (id: string) => Promise<void> }) {
  const [editing, setEditing] = useState<{ item: MaintenanceItem | null } | null>(null);
  return (
    <div className="page-container">
      {header}
      <button type="button" className="btn btn-primary btn-full" onClick={() => setEditing({ item: null })}>
        <Plus size={16} /> Nova manutenção
      </button>
      {items.length === 0 ? (
        <EmptyState icon={<Wrench size={28} />} title="Sem manutenções registadas" description="Acompanha inspeção do carro, revisão, caldeira ou filtros da casa." />
      ) : (
        [...items].sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).map((m) => (
          <div key={m.id} className="card col" style={{ gap: 6 }}>
            <div className="row-between">
              <button type="button" className="row" style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', flex: 1, cursor: 'pointer', gap: 10 }} onClick={() => onToggle(m)}>
                {m.completed ? <CheckCircle2 size={20} /> : <Circle size={20} className="inactive" />}
                <div className="col" style={{ gap: 2 }}>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ textDecoration: m.completed ? 'line-through' : 'none', opacity: m.completed ? 0.6 : 1 }}>{m.title}</strong>
                    <span className="badge">{MAINT_LABELS[m.kind]}</span>
                  </div>
                  <span className="small muted">{[m.dueDate ? formatIsoToPt(m.dueDate) : 'Sem data', m.estimatedCost > 0 ? formatEur(m.estimatedCost) : ''].filter(Boolean).join(' · ')}</span>
                </div>
              </button>
              <div className="row" style={{ gap: 2 }}>
                <button type="button" className="icon-btn" aria-label="Editar manutenção" onClick={() => setEditing({ item: m })}><Pencil size={16} /></button>
                <button type="button" className="icon-btn" aria-label="Eliminar manutenção" onClick={() => onDelete(m.id)}><Trash2 size={16} /></button>
              </div>
            </div>
            {m.notes && <p className="small muted" style={{ paddingLeft: 30 }}>{m.notes}</p>}
          </div>
        ))
      )}
      {editing && <MaintenanceModal initial={editing.item} onClose={() => setEditing(null)} onSave={async (d) => { await onSave(editing.item?.id ?? null, d); setEditing(null); }} />}
    </div>
  );
}

function MaintenanceModal({ initial, onClose, onSave }: { initial: MaintenanceItem | null; onClose: () => void; onSave: (d: { title: string; kind: MaintenanceKind; dueDate: string; estimatedCost: number; completed: boolean; notes: string }) => Promise<void> }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [kind, setKind] = useState<MaintenanceKind>(initial?.kind ?? 'CARRO');
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '');
  const [cost, setCost] = useState(initial ? String(initial.estimatedCost) : '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={initial ? 'Editar manutenção' : 'Nova manutenção'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; setBusy(true); try { await onSave({ title, kind, dueDate, estimatedCost: parseEuro(cost), completed: initial?.completed ?? false, notes }); } finally { setBusy(false); } }}>
        <div className="field"><label>Descrição</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Inspeção periódica" required /></div>
        <div className="grid-2">
          <div className="field">
            <label>Categoria</label>
            <select value={kind} onChange={(e) => setKind(e.target.value as MaintenanceKind)}>
              {(Object.keys(MAINT_LABELS) as MaintenanceKind[]).map((k) => <option key={k} value={k}>{MAINT_LABELS[k]}</option>)}
            </select>
          </div>
          <div className="field"><label>Data prevista</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
        </div>
        <div className="field"><label>Custo estimado (€)</label><input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" /></div>
        <div className="field"><label>Notas</label><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !title.trim()}>Guardar</button>
      </form>
    </Modal>
  );
}

function ReviewSubpage({ header, reviews, onSave, onNotify }: { header: React.ReactNode; reviews: MonthlyReview[]; onSave: (ym: string, exists: boolean, well: string, adj: string) => Promise<void>; onNotify: (m: string) => void }) {
  const [month, setMonth] = useState(Math.max(1, Math.min(12, new Date().getMonth() + 1)));
  const ym = `2027-${String(month).padStart(2, '0')}`;
  const current = reviews.find((r) => r.yearMonth === ym) ?? null;
  const [wentWell, setWentWell] = useState(current?.wentWell ?? '');
  const [toAdjust, setToAdjust] = useState(current?.toAdjust ?? '');
  const [busy, setBusy] = useState(false);

  function selectMonth(next: number) {
    setMonth(next);
    const nextYm = `2027-${String(next).padStart(2, '0')}`;
    const found = reviews.find((r) => r.yearMonth === nextYm);
    setWentWell(found?.wentWell ?? '');
    setToAdjust(found?.toAdjust ?? '');
  }

  return (
    <div className="page-container">
      {header}
      <div className="chip-row">
        {MONTHS_PT.map((name, i) => (
          <button key={name} type="button" className={`chip ${month === i + 1 ? 'active' : ''}`} onClick={() => selectMonth(i + 1)}>
            {name}
          </button>
        ))}
      </div>
      <form className="card col" style={{ gap: 12 }} onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onSave(ym, Boolean(current), wentWell, toAdjust);
          onNotify(`Revisão de ${MONTHS_PT[month - 1]} guardada.`);
        } finally {
          setBusy(false);
        }
      }}>
        <h2 style={{ fontSize: 20 }}>{MONTHS_PT[month - 1]} 2027</h2>
        <div className="field">
          <label>O que correu bem este mês?</label>
          <textarea rows={4} value={wentWell} onChange={(e) => setWentWell(e.target.value)} placeholder="Momentos bons, hábitos que resultaram..." />
        </div>
        <div className="field">
          <label>O que queremos ajustar no próximo mês?</label>
          <textarea rows={4} value={toAdjust} onChange={(e) => setToAdjust(e.target.value)} placeholder="Um ajuste simples e realista..." />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={busy}>Guardar revisão</button>
      </form>
    </div>
  );
}

function SettingsSubpage({
  header,
  family,
  currentUid,
  invites,
  pinState,
  onUpdateFamily,
  onGenerateInvite,
  onRevokeInvite,
  onOpenPinSetup,
  onDisablePin,
  onExportCsv,
  onExportIcs,
  onPrintPdf,
  onSignOut,
  onNotify,
}: {
  header: React.ReactNode;
  family: Family;
  currentUid: string;
  invites: InviteCode[];
  pinState: PinLockState;
  onUpdateFamily: (name: string, babyName: string) => Promise<void>;
  onGenerateInvite: () => Promise<void>;
  onRevokeInvite: (code: string) => Promise<void>;
  onOpenPinSetup: () => void;
  onDisablePin: () => void;
  onExportCsv: () => void;
  onExportIcs: () => void;
  onPrintPdf: () => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}) {
  const [name, setName] = useState(family.name);
  const [babyName, setBabyName] = useState(family.babyName ?? '');
  const [busy, setBusy] = useState(false);
  const isOwner = family.ownerUid === currentUid;
  const activeInvite = invites.find((i) => !i.used);

  return (
    <div className="page-container">
      {header}

      <form className="card col" style={{ gap: 12 }} onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onUpdateFamily(name, babyName);
          onNotify('Dados da família atualizados.');
        } finally {
          setBusy(false);
        }
      }}>
        <div className="row" style={{ gap: 8 }}><Users size={18} /><h2 style={{ fontSize: 19 }}>Família</h2></div>
        <div className="field"><label>Nome da família</label><input value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="field"><label>Nome ou alcunha da bebé</label><input value={babyName} onChange={(e) => setBabyName(e.target.value)} /></div>
        <div className="small muted">Membros ({family.memberUids.length}/2): {family.ownerName}{family.partnerName ? ` e ${family.partnerName}` : ''}</div>
        <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>Guardar família</button>
      </form>

      {isOwner && family.memberUids.length < 2 && (
        <div className="card col" style={{ gap: 10 }}>
          <h2 style={{ fontSize: 19 }}>Convidar parceiro(a)</h2>
          {activeInvite ? (
            <div className="card-elevated col" style={{ gap: 8 }}>
              <div className="row-between">
                <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.16em' }}>{activeInvite.code}</span>
                <button type="button" className="btn btn-secondary" onClick={() => { navigator.clipboard?.writeText(activeInvite.code); onNotify('Código copiado.'); }}>
                  <Copy size={15} /> Copiar
                </button>
              </div>
              <span className="small muted">Código de utilização única. Limite de 2 membros por família.</span>
              <button type="button" className="btn btn-ghost" onClick={() => onRevokeInvite(activeInvite.code)}>Revogar código</button>
            </div>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={onGenerateInvite}>Gerar código de convite</button>
          )}
        </div>
      )}

      <div className="card col" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 8 }}><Lock size={18} /><h2 style={{ fontSize: 19 }}>Segurança neste dispositivo</h2></div>
        <p className="small muted">
          {pinState.enabled
            ? `Bloqueio rápido ativo para ${maskPhoneDisplay(pinState.normalizedPhone)} (PBKDF2-SHA256 com salt; bloqueio após 5 min em segundo plano).`
            : 'O acesso por telemóvel e PIN de 4 dígitos protege localmente a tua sessão Google neste browser.'}
        </p>
        <div className="grid-2">
          <button type="button" className="btn btn-secondary" onClick={onOpenPinSetup}>
            {pinState.enabled ? 'Alterar PIN' : 'Ativar PIN'}
          </button>
          {pinState.enabled && (
            <button type="button" className="btn btn-ghost" onClick={onDisablePin}>Desativar PIN</button>
          )}
        </div>
      </div>

      <div className="card col" style={{ gap: 10 }}>
        <h2 style={{ fontSize: 19 }}>Identidade visual</h2>
        <p className="small muted">
          Monochrome Dark permanente (#090909 · #141414 · #1E1E1E · #FFFFFF), conforme as Diretrizes Permanentes V2.0 da Machado&apos;s Family.
        </p>
      </div>

      <div className="card col" style={{ gap: 10 }}>
        <h2 style={{ fontSize: 19 }}>Exportar dados</h2>
        <p className="small muted">Os ficheiros incluem dados pessoais. Guarda-os em segurança. O CSV é um relatório dos módulos visíveis, não uma cópia integral da base de dados nem um ficheiro de restauro.</p>
        <button type="button" className="btn btn-secondary btn-full" onClick={onExportCsv}>
          <FileDown size={16} /> Exportar CSV (Excel / Sheets)
        </button>
        <button type="button" className="btn btn-secondary btn-full" onClick={onExportIcs}>
          <Download size={16} /> Exportar datas para Calendário (.ics)
        </button>
        <button type="button" className="btn btn-secondary btn-full" onClick={onPrintPdf}>
          <Printer size={16} /> Guardar Retrospetiva 2027 em PDF
        </button>
      </div>

      <div className="card col" style={{ gap: 8 }}>
        <h2 style={{ fontSize: 19 }}>Instalar no telemóvel (PWA)</h2>
        <p className="small muted"><strong>Android (Chrome):</strong> toca nos 3 pontos ⋮ → &quot;Adicionar ao ecrã principal&quot; / &quot;Instalar aplicação&quot;.</p>
        <p className="small muted"><strong>iPhone (Safari):</strong> toca em Partilhar → &quot;Adicionar ao ecrã principal&quot;.</p>
        <p className="small muted">Nota: a versão Web apresenta lembretes na aplicação e exporta eventos para o calendário (.ics) sem serviços pagos de push (orçamento 0 €).</p>
      </div>

      <button type="button" className="btn btn-secondary btn-full" onClick={onSignOut}>
        <LogOut size={16} /> Terminar sessão
      </button>
    </div>
  );
}
