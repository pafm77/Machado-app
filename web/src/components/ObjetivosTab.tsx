import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  GOAL_AREAS,
  OWNER_LABELS,
  STATUS_LABELS,
  formatEur,
  formatIsoToPt,
  getAreaMeta,
  parseEuro,
  type Goal,
  type GoalAreaId,
  type GoalStatus,
  type OwnerRole,
  type SubtaskItem,
  type SuggestionTemplate,
} from '../lib/types';
import { EmptyState, Modal, Notice, OwnerChips } from './Ui';

export function ObjetivosTab({
  goals,
  suggestions,
  onSaveGoal,
  onToggleSubtask,
  onDeleteGoal,
  onAddSuggestion,
}: {
  goals: Goal[];
  suggestions: SuggestionTemplate[];
  onSaveGoal: (existingId: string | null, data: {
    title: string;
    area: GoalAreaId;
    targetDate: string;
    estimatedCost: number;
    firstStep: string;
    owner: OwnerRole;
    progress: number;
    status: GoalStatus;
    subtasks: SubtaskItem[];
  }) => Promise<void>;
  onToggleSubtask: (goal: Goal, subtaskId: string) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAddSuggestion: (area: GoalAreaId, title: string, firstStep: string) => Promise<void>;
}) {
  const [selectedArea, setSelectedArea] = useState<GoalAreaId | 'ALL'>('ALL');
  const [editing, setEditing] = useState<{ goal: Goal | null; preset?: { area: GoalAreaId; title: string; firstStep: string } } | null>(null);
  const [showPrompts, setShowPrompts] = useState(false);

  const areaCounts = useMemo(() => {
    const map: Record<string, number> = {};
    goals.filter((g) => g.status === 'ACTIVE').forEach((g) => {
      map[g.area] = (map[g.area] ?? 0) + 1;
    });
    return map;
  }, [goals]);

  const overloadedAreas = GOAL_AREAS.filter((a) => (areaCounts[a.id] ?? 0) > 3);
  const visible = selectedArea === 'ALL' ? goals : goals.filter((g) => g.area === selectedArea);

  const activeAreaMeta = selectedArea === 'ALL' ? null : getAreaMeta(selectedArea);

  return (
    <div className="page-container">
      <div className="row-between">
        <div>
          <p className="label">11 áreas · 2027</p>
          <h1 style={{ fontSize: 32 }}>Objetivos</h1>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-secondary" style={{ minHeight: 40, padding: '6px 12px' }} onClick={() => setShowPrompts(true)}>
            <Sparkles size={15} /> Guiões
          </button>
          <button type="button" className="btn btn-primary" style={{ minHeight: 40, padding: '6px 14px' }} onClick={() => setEditing({ goal: null })}>
            <Plus size={16} /> Novo
          </button>
        </div>
      </div>

      {overloadedAreas.length > 0 && (
        <Notice>
          Nota gentil: há mais de 3 objetivos ativos em {overloadedAreas.map((a) => a.shortLabel).join(', ')}. Não é obrigatório usar todas as áreas — focar em menos coisas ajuda a concluir com calma.
        </Notice>
      )}

      <div className="chip-row">
        <button type="button" className={`chip ${selectedArea === 'ALL' ? 'active' : ''}`} onClick={() => setSelectedArea('ALL')}>
          Todas ({goals.length})
        </button>
        {GOAL_AREAS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`chip ${selectedArea === a.id ? 'active' : ''}`}
            onClick={() => setSelectedArea(a.id)}
          >
            {a.number} {a.shortLabel}
          </button>
        ))}
      </div>

      {activeAreaMeta && (
        <div className="card col" style={{ gap: 10 }}>
          <div className="row-between">
            <h3 style={{ fontSize: 18 }}>{activeAreaMeta.number} · {activeAreaMeta.label}</h3>
            <span className="small muted">{areaCounts[activeAreaMeta.id] ?? 0} ativos</span>
          </div>
          <p className="small muted">Sugestões rápidas (toca para transformar em objetivo):</p>
          <div className="col" style={{ gap: 6 }}>
            {activeAreaMeta.suggestions.map((s) => (
              <button
                key={s.goalTitle}
                type="button"
                className="card-elevated"
                style={{ padding: '10px 12px', textAlign: 'left', cursor: 'pointer', borderRadius: 12 }}
                onClick={() => setEditing({ goal: null, preset: { area: activeAreaMeta.id, title: s.goalTitle, firstStep: s.firstStep } })}
              >
                <div className="small" style={{ color: 'var(--mono-white)', fontWeight: 500 }}>{s.goalTitle}</div>
                <div className="small muted">{s.prompt}</div>
              </button>
            ))}
            {suggestions.filter((s) => s.area === activeAreaMeta.id && !s.hidden).map((s) => (
              <button
                key={s.id}
                type="button"
                className="card-elevated"
                style={{ padding: '10px 12px', textAlign: 'left', cursor: 'pointer', borderRadius: 12 }}
                onClick={() => setEditing({ goal: null, preset: { area: s.area, title: s.title, firstStep: s.firstStep || '' } })}
              >
                <div className="small" style={{ color: 'var(--mono-white)', fontWeight: 500 }}>{s.title}</div>
                {s.firstStep && <div className="small muted">{s.firstStep}</div>}
              </button>
            ))}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={28} />}
          title="Sem objetivos nesta vista"
          description="Escolhe um guião de reflexão ou cria um objetivo diretamente — não precisas de preencher todas as áreas."
        />
      ) : (
        <div className="col">
          {visible.map((g) => {
            const area = getAreaMeta(g.area);
            return (
              <div key={g.id} className="card col" style={{ gap: 10 }}>
                <div className="row-between">
                  <span className="badge">{area.number} · {area.shortLabel}</span>
                  <div className="row" style={{ gap: 6 }}>
                    <span className={`badge ${g.status === 'COMPLETED' ? 'badge-solid' : ''}`}>{STATUS_LABELS[g.status]}</span>
                    <button type="button" className="btn btn-ghost" style={{ minHeight: 34, padding: '4px 10px', fontSize: 12 }} onClick={() => setEditing({ goal: g })}>
                      Editar
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--mono-white)' }}>{g.title}</div>
                {g.firstStep && <p className="small muted">1.º passo: {g.firstStep}</p>}
                <div className="row small muted" style={{ flexWrap: 'wrap', gap: 12 }}>
                  <span>{OWNER_LABELS[g.owner]}</span>
                  {g.targetDate && <span>Até {formatIsoToPt(g.targetDate)}</span>}
                  {g.estimatedCost > 0 && <span>{formatEur(g.estimatedCost)}</span>}
                </div>
                <div className="col" style={{ gap: 4 }}>
                  <div className="row-between small muted"><span>Progresso</span><span>{g.progress}%</span></div>
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${g.progress}%` }} /></div>
                </div>
                {g.subtasks.length > 0 && (
                  <div className="col" style={{ gap: 6, paddingTop: 4 }}>
                    {g.subtasks.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        className="row"
                        style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                        onClick={() => onToggleSubtask(g, st.id)}
                      >
                        {st.done ? <CheckCircle2 size={16} /> : <Circle size={16} className="muted" />}
                        <span className="small" style={{ textDecoration: st.done ? 'line-through' : 'none', color: st.done ? 'var(--mono-muted)' : 'var(--mono-text)' }}>
                          {st.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <GoalModal
          initial={editing.goal}
          preset={editing.preset}
          onClose={() => setEditing(null)}
          onSave={async (data) => {
            await onSaveGoal(editing.goal?.id ?? null, data);
            setEditing(null);
          }}
          onDelete={editing.goal ? async () => {
            await onDeleteGoal(editing.goal!.id);
            setEditing(null);
          } : undefined}
        />
      )}

      {showPrompts && (
        <Modal title="Guiões de reflexão 2027" onClose={() => setShowPrompts(false)}>
          <p className="small muted">Agora, mãos à obra! Escolhe uma pergunta para transformar num objetivo concreto.</p>
          <div className="col" style={{ gap: 12 }}>
            {GOAL_AREAS.map((area) => (
              <div key={area.id} className="card-elevated col" style={{ gap: 8, padding: 14 }}>
                <div className="row-between">
                  <strong className="small">{area.number} · {area.label}</strong>
                </div>
                {area.suggestions.map((s) => (
                  <button
                    key={s.prompt}
                    type="button"
                    style={{ background: 'var(--mono-deep)', border: '1px solid var(--mono-outline)', borderRadius: 10, padding: '8px 10px', textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => {
                      setShowPrompts(false);
                      setEditing({ goal: null, preset: { area: area.id, title: s.goalTitle, firstStep: s.firstStep } });
                    }}
                  >
                    <div className="small" style={{ color: 'var(--mono-text)' }}>{s.prompt}</div>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-full" onClick={() => {
            const name = prompt('Nova sugestão personalizada (título):');
            if (name?.trim()) {
              onAddSuggestion(selectedArea === 'ALL' ? 'FAMILIA' : selectedArea, name.trim(), '');
            }
          }}>
            + Adicionar sugestão personalizada
          </button>
        </Modal>
      )}
    </div>
  );
}

function GoalModal({
  initial,
  preset,
  onClose,
  onSave,
  onDelete,
}: {
  initial: Goal | null;
  preset?: { area: GoalAreaId; title: string; firstStep: string };
  onClose: () => void;
  onSave: (data: {
    title: string;
    area: GoalAreaId;
    targetDate: string;
    estimatedCost: number;
    firstStep: string;
    owner: OwnerRole;
    progress: number;
    status: GoalStatus;
    subtasks: SubtaskItem[];
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? preset?.title ?? '');
  const [area, setArea] = useState<GoalAreaId>(initial?.area ?? preset?.area ?? 'FAMILIA');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [costText, setCostText] = useState(initial && initial.estimatedCost > 0 ? String(initial.estimatedCost) : '');
  const [firstStep, setFirstStep] = useState(initial?.firstStep ?? preset?.firstStep ?? '');
  const [owner, setOwner] = useState<OwnerRole>(initial?.owner ?? 'AMBOS');
  const [status, setStatus] = useState<GoalStatus>(initial?.status ?? 'ACTIVE');
  const [progress, setProgress] = useState<number>(initial?.progress ?? 0);
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(initial?.subtasks ?? []);
  const [newSub, setNewSub] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave({
      title,
      area,
      targetDate,
      estimatedCost: parseEuro(costText),
      firstStep,
      owner,
      progress,
      status,
      subtasks,
    });
  }

  return (
    <Modal title={initial ? 'Editar objetivo' : 'Agora, mãos à obra!'} onClose={onClose}>
      <form className="col" style={{ gap: 12 }} onSubmit={submit}>
        <div className="field">
          <label>O que quero alcançar?</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="field">
          <label>Área</label>
          <select value={area} onChange={(e) => setArea(e.target.value as GoalAreaId)}>
            {GOAL_AREAS.map((a) => (
              <option key={a.id} value={a.id}>{a.number} · {a.label}</option>
            ))}
          </select>
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Até quando?</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Quanto custa (€)?</label>
            <input inputMode="decimal" value={costText} onChange={(e) => setCostText(e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="field">
          <label>Primeiro passo</label>
          <input value={firstStep} onChange={(e) => setFirstStep(e.target.value)} />
        </div>
        <div className="field">
          <label>Responsável</label>
          <OwnerChips value={owner} onChange={setOwner} />
        </div>
        <div className="field">
          <label>Estado</label>
          <div className="chip-row">
            {(['ACTIVE', 'COMPLETED', 'PAUSED'] as GoalStatus[]).map((st) => (
              <button key={st} type="button" className={`chip ${status === st ? 'active' : ''}`} onClick={() => setStatus(st)}>
                {STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Progresso: {progress}%</label>
          <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} style={{ padding: 0 }} />
        </div>
        <div className="field">
          <label>Subtarefas ({subtasks.length})</label>
          <div className="row">
            <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Ex.: Pesquisar opções" />
            <button type="button" className="btn btn-secondary" onClick={() => {
              if (!newSub.trim()) return;
              setSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: newSub.trim(), done: false }]);
              setNewSub('');
            }}>+</button>
          </div>
          {subtasks.map((st) => (
            <div key={st.id} className="row-between small">
              <span>{st.done ? '✓ ' : '○ '}{st.title}</span>
              <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <button type="submit" className="btn btn-primary btn-full">Guardar objetivo</button>
        {onDelete && (
          <button type="button" className="btn btn-secondary btn-full" onClick={onDelete}>
            <Trash2 size={16} /> Apagar objetivo
          </button>
        )}
      </form>
    </Modal>
  );
}
