import React, { useEffect, useState } from 'react';
import { Delete, Lock, LogOut, Smartphone, UserPlus, Home } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { formatPhoneDisplay, isValidPhone, normalizePhone, type PinVerifyOutcome } from '../lib/pinLock';
import { LogoMark, Notice } from './Ui';

export function ConfigMissingScreen() {
  return (
    <div className="page-container" style={{ minHeight: '100dvh', justifyContent: 'center', maxWidth: 520 }}>
      <div className="card col" style={{ alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <LogoMark size={96} />
        <h1 style={{ fontSize: 28 }}>Machado&apos;s Family</h1>
        <p className="body muted">
          Falta ligar as variáveis de ambiente do Firebase na Vercel (ou no ficheiro <code>.env.local</code>) para ativar a sincronização em tempo real com a app Android.
        </p>
        <div className="card-elevated" style={{ width: '100%', textAlign: 'left', fontSize: 12, lineHeight: 1.7 }}>
          <div><code>VITE_FIREBASE_API_KEY</code></div>
          <div><code>VITE_FIREBASE_AUTH_DOMAIN</code></div>
          <div><code>VITE_FIREBASE_PROJECT_ID</code></div>
          <div><code>VITE_FIREBASE_STORAGE_BUCKET</code></div>
          <div><code>VITE_FIREBASE_MESSAGING_SENDER_ID</code></div>
          <div><code>VITE_FIREBASE_APP_ID</code></div>
          <div><code>VITE_FIREBASE_DATABASE_ID</code></div>
        </div>
        <p className="small muted">
          Consulta o ficheiro <code>web/README.md</code> para os passos completos de publicação na Vercel e autorização do domínio no Firebase Authentication.
        </p>
      </div>
    </div>
  );
}

export function LoginScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Não foi possível iniciar sessão com Google.';
      setError(msg);
      setBusy(false);
    }
  }

  return (
    <div className="page-container" style={{ minHeight: '100dvh', justifyContent: 'center', maxWidth: 460 }}>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 18 }}>
        <LogoMark size={136} />
        <div className="col" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 36 }}>Machado&apos;s Family</h1>
          <p className="body muted" style={{ fontSize: 16 }}>O nosso 2027, a três</p>
        </div>
        <p className="body muted" style={{ maxWidth: 380 }}>
          Um espaço sereno e privado para planear o ano em conjunto — objetivos, finanças em euros, memórias da bebé e rotina da casa.
        </p>
        <button type="button" className="btn btn-primary btn-full" onClick={handleLogin} disabled={busy}>
          {busy ? <span className="spinner" style={{ width: 18, height: 18, borderTopColor: '#090909' }} /> : 'Continuar com Google'}
        </button>
        {error && <Notice>{error}</Notice>}
        <div className="card" style={{ padding: '12px 14px', width: '100%' }}>
          <div className="row" style={{ gap: 10, textAlign: 'left' }}>
            <Lock size={16} className="muted" style={{ flexShrink: 0 }} />
            <span className="small muted">
              Entra com a conta Google para sincronizar com a app Android; depois podes ativar o bloqueio rápido por telemóvel e PIN de 4 dígitos neste dispositivo.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PinDots({ count, loading }: { count: number; loading: boolean }) {
  if (loading) {
    return (
      <div style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" />
      </div>
    );
  }
  return (
    <div className="pin-dots">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`pin-dot ${i < count ? 'filled' : ''}`}>
          {i < count && <div className="pin-dot-core" />}
        </div>
      ))}
    </div>
  );
}

function PinPad({
  disabled,
  onDigit,
  onClear,
  onBackspace,
}: {
  disabled: boolean;
  onDigit: (d: string) => void;
  onClear: () => void;
  onBackspace: () => void;
}) {
  return (
    <div className="pin-pad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" className="pin-key" disabled={disabled} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <button type="button" className="pin-key pin-key-subtle" disabled={disabled} onClick={onClear} aria-label="Limpar">
        C
      </button>
      <button type="button" className="pin-key" disabled={disabled} onClick={() => onDigit('0')}>
        0
      </button>
      <button type="button" className="pin-key pin-key-subtle" disabled={disabled} onClick={onBackspace} aria-label="Apagar">
        <Delete size={20} />
      </button>
    </div>
  );
}

export function PinSetupView({
  initialPhone = '',
  isChanging = false,
  onSave,
  onSkipOrCancel,
}: {
  initialPhone?: string;
  isChanging?: boolean;
  onSave: (phone: string, pin: string) => Promise<void>;
  onSkipOrCancel: () => void;
}) {
  const [phone, setPhone] = useState(initialPhone);
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleDigit(d: string) {
    if (saving) return;
    setError('');
    if (!confirming) {
      if (firstPin.length >= 4) return;
      const next = firstPin + d;
      setFirstPin(next);
      if (next.length === 4) {
        if (!isValidPhone(normalizePhone(phone))) {
          setError('Primeiro escreve o teu número de telemóvel (9 dígitos).');
          setFirstPin('');
        } else {
          setConfirming(true);
        }
      }
    } else {
      if (confirmPin.length >= 4) return;
      const next = confirmPin + d;
      setConfirmPin(next);
      if (next.length === 4) {
        if (next !== firstPin) {
          setError('Os dois PINs não coincidem. Tenta novamente.');
          setFirstPin('');
          setConfirmPin('');
          setConfirming(false);
          return;
        }
        setSaving(true);
        try {
          await onSave(phone, next);
        } catch (e: unknown) {
          setError(e instanceof Error ? e.message : 'Não foi possível guardar o PIN.');
          setFirstPin('');
          setConfirmPin('');
          setConfirming(false);
        } finally {
          setSaving(false);
        }
      }
    }
  }

  return (
    <div className="page-container" style={{ minHeight: '100dvh', maxWidth: 440, justifyContent: 'center' }}>
      <div className="row-between">
        <span className="muted small">Machado&apos;s Family</span>
        <button type="button" className="btn btn-ghost" onClick={onSkipOrCancel}>
          {isChanging ? 'Cancelar' : 'Agora não'}
        </button>
      </div>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <div className="card-elevated" style={{ width: 56, height: 56, borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Smartphone size={24} />
        </div>
        <h1 style={{ fontSize: 26 }}>{confirming ? 'Confirma o PIN' : 'Telemóvel e PIN'}</h1>
        <p className="body muted">
          {confirming
            ? 'Introduz novamente os 4 dígitos para confirmar.'
            : 'Proteção local adicional neste dispositivo com o teu número (+351) e PIN de 4 dígitos.'}
        </p>
        <div className="field" style={{ width: '100%', textAlign: 'left' }}>
          <label htmlFor="pin-phone">Número de telemóvel (+351)</label>
          <input
            id="pin-phone"
            type="tel"
            value={phone}
            disabled={confirming || saving}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s]/g, '').slice(0, 18))}
            placeholder="912 345 678"
          />
        </div>
        <PinDots count={(confirming ? confirmPin : firstPin).length} loading={saving} />
        {error && <Notice>{error}</Notice>}
        <PinPad
          disabled={saving}
          onDigit={handleDigit}
          onClear={() => {
            setFirstPin('');
            setConfirmPin('');
            setConfirming(false);
            setError('');
          }}
          onBackspace={() => {
            if (confirming) {
              if (confirmPin.length > 0) setConfirmPin((p) => p.slice(0, -1));
              else {
                setConfirming(false);
                setFirstPin((p) => p.slice(0, -1));
              }
            } else {
              setFirstPin((p) => p.slice(0, -1));
            }
          }}
        />
      </div>
    </div>
  );
}

export function PinUnlockView({
  defaultPhone,
  initialLockedSeconds = 0,
  onVerify,
  onResetAndSignOut,
}: {
  defaultPhone: string;
  initialLockedSeconds?: number;
  onVerify: (phone: string, pin: string) => Promise<PinVerifyOutcome>;
  onResetAndSignOut: () => Promise<void>;
}) {
  const [phone, setPhone] = useState(formatPhoneDisplay(defaultPhone));
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [lockedSecs, setLockedSecs] = useState(initialLockedSeconds);

  useEffect(() => {
    if (lockedSecs <= 0) return;
    const t = window.setTimeout(() => setLockedSecs((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [lockedSecs]);

  async function handleDigit(d: string) {
    if (checking || lockedSecs > 0 || pin.length >= 4) return;
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      setChecking(true);
      try {
        const res = await onVerify(phone, next);
        if (!res.ok) {
          setPin('');
          if (res.lockedSeconds > 0) {
            setLockedSecs(res.lockedSeconds);
            setError(`Acesso pausado por segurança. Aguarda ${res.lockedSeconds}s.`);
          } else {
            setError(`Telemóvel ou PIN incorreto. Restam ${res.remainingAttempts ?? 0} tentativas.`);
          }
        }
      } catch {
        setPin('');
        setError('Não foi possível verificar o PIN. Tenta novamente ou entra com Google.');
      } finally {
        setChecking(false);
      }
    }
  }

  return (
    <div className="page-container" style={{ minHeight: '100dvh', maxWidth: 440, justifyContent: 'center' }}>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <LogoMark size={80} />
        <h1 style={{ fontSize: 28 }}>Machado&apos;s Family</h1>
        <p className="body muted">Entra com o teu telemóvel e PIN de 4 dígitos</p>
        <div className="field" style={{ width: '100%', textAlign: 'left' }}>
          <label htmlFor="unlock-phone">Telemóvel (+351)</label>
          <input
            id="unlock-phone"
            type="tel"
            value={phone}
            disabled={checking || lockedSecs > 0}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s]/g, '').slice(0, 18))}
          />
        </div>
        <PinDots count={pin.length} loading={checking} />
        {lockedSecs > 0 ? (
          <Notice icon={<Lock size={16} />}>Acesso pausado por segurança. Tenta novamente em {lockedSecs}s.</Notice>
        ) : (
          error && <Notice>{error}</Notice>
        )}
        <PinPad
          disabled={checking || lockedSecs > 0}
          onDigit={handleDigit}
          onClear={() => {
            setPin('');
            setError('');
          }}
          onBackspace={() => setPin((p) => p.slice(0, -1))}
        />
        <button type="button" className="btn btn-ghost" disabled={checking} onClick={async () => {
          setChecking(true);
          try { await onResetAndSignOut(); }
          catch { setError('Não foi possível terminar sessão. Tenta novamente.'); }
          finally { setChecking(false); }
        }}>
          Esqueci o PIN · Entrar com Google
        </button>
      </div>
    </div>
  );
}

export function FamilySetupView({
  defaultName,
  onCreate,
  onJoin,
  onSignOut,
}: {
  defaultName: string;
  onCreate: (familyName: string, myName: string, babyName: string) => Promise<void>;
  onJoin: (code: string, myName: string) => Promise<void>;
  onSignOut: () => void;
}) {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [myName, setMyName] = useState(defaultName);
  const [familyName, setFamilyName] = useState("Machado's Family");
  const [babyName, setBabyName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'create') await onCreate(familyName, myName, babyName);
      else await onJoin(code, myName);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operação não concluída.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-container" style={{ minHeight: '100dvh', maxWidth: 480, justifyContent: 'center' }}>
      <div className="row-between">
        <h2 style={{ fontSize: 22 }}>Machado&apos;s Family</h2>
        <button type="button" className="btn btn-ghost" onClick={onSignOut}>
          <LogOut size={16} /> Sair
        </button>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <h1 style={{ fontSize: 30 }}>Vamos criar o vosso espaço</h1>
        <p className="body muted">Um cria a família e partilha um código único com o outro. Apenas os 2 têm acesso aos dados.</p>
      </div>
      <div className="segmented">
        <button type="button" className={mode === 'create' ? 'active' : ''} onClick={() => setMode('create')}>
          <span className="row" style={{ justifyContent: 'center', gap: 6 }}><Home size={14} /> Criar família</span>
        </button>
        <button type="button" className={mode === 'join' ? 'active' : ''} onClick={() => setMode('join')}>
          <span className="row" style={{ justifyContent: 'center', gap: 6 }}><UserPlus size={14} /> Tenho código</span>
        </button>
      </div>
      <form className="card col" onSubmit={submit} style={{ gap: 14 }}>
        <div className="field">
          <label>O teu nome</label>
          <input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Ex.: Pedro ou Inês" required />
        </div>
        {mode === 'create' ? (
          <>
            <div className="field">
              <label>Nome da família</label>
              <input value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Machado's Family" required />
            </div>
            <div className="field">
              <label>Nome ou alcunha da bebé (opcional)</label>
              <input value={babyName} onChange={(e) => setBabyName(e.target.value)} />
            </div>
          </>
        ) : (
          <div className="field">
            <label>Código de convite (8 caracteres)</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
              placeholder="AB7K9M2X"
              required
            />
          </div>
        )}
        {error && <Notice>{error}</Notice>}
        <button type="submit" className="btn btn-primary btn-full" disabled={busy || !myName.trim() || (mode === 'create' ? !familyName.trim() : code.length !== 8)}>
          {busy ? <span className="spinner" style={{ width: 18, height: 18, borderTopColor: '#090909' }} /> : mode === 'create' ? 'Criar a nossa família' : 'Entrar na família'}
        </button>
      </form>
    </div>
  );
}
