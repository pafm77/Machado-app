import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { OWNER_LABELS, type OwnerRole } from '../lib/types';

export function LogoMark({ size = 128 }: { size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        border: '1px solid var(--mono-outline)',
        background: '#0e0e0e',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <img
        src="/icons/machados-logo.jpg"
        alt="Logótipo Machado's Family"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  );
}

export function Notice({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="notice-box" role="alert">
      <span style={{ flexShrink: 0, marginTop: 1 }}>{icon ?? <AlertCircle size={16} />}</span>
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="muted">{icon}</div>
      <h3 style={{ fontSize: 18 }}>{title}</h3>
      <p className="body muted" style={{ maxWidth: 360 }}>{description}</p>
      {action}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <h2 style={{ fontSize: 22 }}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function OwnerChips({
  value,
  onChange,
}: {
  value: OwnerRole;
  onChange: (next: OwnerRole) => void;
}) {
  return (
    <div className="chip-row">
      {(['EU', 'ELA', 'AMBOS'] as OwnerRole[]).map((role) => (
        <button
          key={role}
          type="button"
          className={`chip ${value === role ? 'active' : ''}`}
          onClick={() => onChange(role)}
        >
          {OWNER_LABELS[role]}
        </button>
      ))}
    </div>
  );
}
