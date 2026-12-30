import React, { useMemo, useState } from 'react';
import {
  Baby,
  CalendarHeart,
  CheckCircle2,
  Circle,
  FileText,
  Receipt,
  Settings,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  APPT_LABELS,
  COUPLE_LABELS,
  OWNER_LABELS,
  formatIsoToPt,
  getAreaMeta,
  todayIsoLisbon,
  yearProgress2027,
  type BabyAppointment,
  type ContractItem,
  type CoupleDate,
  type Family,
  type Goal,
  type ImportantRecord,
  type MaintenanceItem,
  type OwnerRole,
  type Reminder,
} from '../lib/types';
import { EmptyState, Modal, OwnerChips } from './Ui';

export function HojeTab({
  family,
  goals,
  reminders,
  contracts,
  babyAppointments,
  coupleDates,
  importantRecords,
  maintenanceItems,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onGoObjectives,
  onGoSettings,
}: {
  family: Family;
  goals: Goal[];
  reminders: Reminder[];
  contracts: ContractItem[];
  babyAppointments: BabyAppointment[];
  coupleDates: CoupleDate[];
  importantRecords: ImportantRecord[];
  maintenanceItems: MaintenanceItem[];
  onAddReminder: (title: string, dueDate: string, owner: OwnerRole) => Promise<void>;
  onToggleReminder: (r: Reminder) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
  onGoObjectives: () => void;
  onGoSettings: () => void;
}) {
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [owner, setOwner] = useState<OwnerRole>('AMBOS');

  const today = todayIsoLisbon();
  const yp = yearProgress2027();
  const activeGoals = goals.filter((g) => g.status === 'ACTIVE');
  const completedGoals = goals.filter((g) => g.status === 'COMPLETED');
  const pendingReminders = reminders.filter((r) => !r.done).sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const doneReminders = reminders.filter((r) => r.done);

  const horizon = useMemo(() => {
    const list: { key: string; date: string; label: string; meta: string; icon: React.ReactNode }[] = [];
    babyAppointments.filter((a) => !a.completed && a.date && a.date >= today).forEach((a) =>
      list.push({ key: `b_${a.id}`, date: a.date!, label: a.title, meta: `Bebé · ${APPT_LABELS[a.kind]}`, icon: <Baby size={16} /> }),
    );
    contracts.filter((c) => c.renewalDate && c.renewalDate >= today).forEach((c) =>
      list.push({ key: `c_${c.id}`, date: c.renewalDate!, label: c.title, meta: 'Renovação', icon: <Receipt size={16} /> }),
    );
    coupleDates.filter((d) => d.date && d.date >= today).forEach((d) =>
      list.push({ key: `d_${d.id}`, date: d.date!, label: d.title, meta: COUPLE_LABELS[d.kind], icon: <CalendarHeart size={16} /> }),
    );
    importantRecords.filter((r) => r.kind === 'DOCUMENTO' && r.expiryDate && r.expiryDate >= today).forEach((r) =>
      list.push({ key: `doc_${r.id}`, date: r.expiryDate!, label: r.title, meta: 'Validade documento', icon: <FileText size={16} /> }),
    );
    maintenanceItems.filter((m) => !m.completed && m.dueDate && m.dueDate >= today).forEach((m) =>
      list.push({ key: `m_${m.id}`, date: m.dueDate!, label: m.title, meta: 'Manutenção', icon: <Wrench size={16} /> }),
    );
    return list.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  }, [babyAppointments, contracts, coupleDates, importantRecords, maintenanceItems, today]);

  async function saveRem(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddReminder(title, dueDate, owner);
    setTitle('');
    setDueDate('');
    setOwner('AMBOS');
    setShowNew(false);
  }

  return (
    <div className="page-container">
      <div className="row-between">
        <div>
          <p className="label">{family.name}</p>
          <h1 style={{ fontSize: 32 }}>Hoje</h1>
        </div>
        <button type="button" className="icon-btn" onClick={onGoSettings} aria-label="Definições">
          <Settings size={20} />
        </button>
      </div>

      <div className="card col">
        <div className="row-between">
          <div>
            <p className="label">Progresso de 2027</p>
            <h2 style={{ fontSize: 22, marginTop: 4 }}>{yp.label}</h2>
          </div>
          <span className="badge badge-solid">{yp.pct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${yp.pct}%` }} />
        </div>
        <div className="row-between small muted" style={{ paddingTop: 4 }}>
          <span>{activeGoals.length} objetivos ativos · {completedGoals.length} concluídos</span>
          <button type="button" className="btn btn-ghost" style={{ padding: '4px 10px', minHeight: 36 }} onClick={onGoObjectives}>
            Ver objetivos
          </button>
        </div>
      </div>

      <div className="row-between" style={{ marginTop: 4 }}>
        <h2 style={{ fontSize: 22 }}>Lembretes</h2>
        <button type="button" className="btn btn-secondary" style={{ minHeight: 40, padding: '6px 14px' }} onClick={() => setShowNew(true)}>
          + Lembrete
        </button>
      </div>

      {pendingReminders.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 size={28} />}
          title="Tudo tranquilo por agora"
          description="Adiciona um próximo passo rápido para manter o vosso ano em movimento."
        />
      ) : (
        <div className="col">
          {pendingReminders.map((r) => (
            <div key={r.id} className="card row-between" style={{ padding: '12px 14px' }}>
              <button
                type="button"
                className="row"
                style={{ flex: 1, background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                onClick={() => onToggleReminder(r)}
              >
                <Circle size={20} className="muted" style={{ flexShrink: 0 }} />
                <div>
                  <div className="body" style={{ fontWeight: 500, color: 'var(--mono-white)' }}>{r.title}</div>
                  <div className="small muted">
                    {OWNER_LABELS[r.owner]}
                    {r.dueDate ? ` · ${formatIsoToPt(r.dueDate)}` : ''}
                  </div>
                </div>
              </button>
              <button type="button" className="icon-btn" onClick={() => onDeleteReminder(r.id)} aria-label="Apagar lembrete">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {doneReminders.length > 0 && (
        <details className="card" style={{ padding: '12px 16px' }}>
          <summary className="small muted" style={{ cursor: 'pointer' }}>
            Concluídos ({doneReminders.length})
          </summary>
          <div className="col" style={{ marginTop: 10 }}>
            {doneReminders.map((r) => (
              <div key={r.id} className="row-between">
                <button
                  type="button"
                  className="row"
                  style={{ flex: 1, background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                  onClick={() => onToggleReminder(r)}
                >
                  <CheckCircle2 size={18} className="muted" />
                  <span className="small muted" style={{ textDecoration: 'line-through' }}>{r.title}</span>
                </button>
                <button type="button" className="icon-btn" onClick={() => onDeleteReminder(r.id)} aria-label="Apagar">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </details>
      )}

      <h2 style={{ fontSize: 22, marginTop: 4 }}>No horizonte</h2>
      {horizon.length === 0 ? (
        <div className="card">
          <p className="small muted">Consultas da bebé, renovações, agenda do casal, validade de documentos e manutenções futuras aparecerão aqui automaticamente.</p>
        </div>
      ) : (
        <div className="col">
          {horizon.map((item) => (
            <div key={item.key} className="card row-between" style={{ padding: '12px 16px' }}>
              <div className="row" style={{ flex: 1 }}>
                <span className="muted">{item.icon}</span>
                <div>
                  <div className="body" style={{ fontWeight: 500, color: 'var(--mono-white)' }}>{item.label}</div>
                  <div className="small muted">{item.meta}</div>
                </div>
              </div>
              <span className="badge">{formatIsoToPt(item.date)}</span>
            </div>
          ))}
        </div>
      )}

      {activeGoals.length > 0 && (
        <>
          <h2 style={{ fontSize: 22, marginTop: 4 }}>Objetivos em curso</h2>
          <div className="col">
            {activeGoals.slice(0, 4).map((g) => (
              <div key={g.id} className="card card-interactive col" style={{ gap: 8 }} onClick={onGoObjectives}>
                <div className="row-between">
                  <span className="badge">{getAreaMeta(g.area).number} · {getAreaMeta(g.area).shortLabel}</span>
                  <span className="small muted">{g.progress}%</span>
                </div>
                <div className="body" style={{ fontWeight: 600, color: 'var(--mono-white)' }}>{g.title}</div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${g.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {showNew && (
        <Modal title="Novo lembrete" onClose={() => setShowNew(false)}>
          <form className="col" style={{ gap: 14 }} onSubmit={saveRem}>
            <div className="field">
              <label>O que precisa de ser feito?</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Marcar consulta de rotina" required />
            </div>
            <div className="field">
              <label>Data (opcional)</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="field">
              <label>Responsável</label>
              <OwnerChips value={owner} onChange={setOwner} />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={!title.trim()}>Guardar lembrete</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
