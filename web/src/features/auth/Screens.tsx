import { getRedirectResult } from 'firebase/auth';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createFamily, joinFamily, normalizeCode, type Member } from '../../data/family';
import { firebase, signInWithGoogle, signOutAndClear } from '../../data/firebase';
import { loadPin, requestPinReset, verifyPin } from '../../lib/pin';
import { Field } from '../../ui/forms';
import { Button, Tabs } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';

export function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="center">
      <div>
        <img className="logo lit" src="/icons/logo.png" alt="Machado's Family" width={112} height={112} />
        {children}
      </div>
    </main>
  );
}

export function Login() {
  const { fail } = useFeedback();
  const [busy, setBusy] = useState(false);
  useEffect(() => { getRedirectResult(firebase().auth).catch(fail); }, [fail]);
  const login = async () => {
    setBusy(true);
    try { await signInWithGoogle(); } catch (error) { fail(error); } finally { setBusy(false); }
  };
  return (
    <Centered>
      <p className="eyebrow">Planeador privado · 2027</p>
      <h1>Machado's Family</h1>
      <p className="muted">O vosso ano, num só lugar.</p>
      <Button disabled={busy} onClick={login}>Entrar com Google</Button>
    </Centered>
  );
}

export function FamilySetup({ member, googleName }: { member: Member; googleName: string }) {
  const { fail } = useFeedback();
  const [mode, setMode] = useState<'criar' | 'entrar'>('criar');
  const [familyName, setFamilyName] = useState('');
  const [myName, setMyName] = useState(googleName.split(' ')[0] ?? '');
  const [babyName, setBabyName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { db } = firebase();
      if (mode === 'criar') await createFamily(db, member, { familyName, myName, babyName });
      else await joinFamily(db, member, { code, myName });
    } catch (error) {
      fail(error);
      setBusy(false);
    }
  };
  const text = (label: string, value: string, set: (v: string) => void, max: number) => (
    <Field label={label}>{(id) => <input id={id} value={value} maxLength={max} onChange={(e) => set(e.target.value)} />}</Field>
  );

  return (
    <Centered>
      <h1>A vossa família</h1>
      <p className="muted">Privada, para duas pessoas.</p>
      <Tabs label="Criar ou entrar" value={mode} onChange={setMode} options={[['criar', 'Criar família'], ['entrar', 'Tenho um código']]} />
      <div className="panel">
        <form onSubmit={submit}>
          {mode === 'criar' ? text('Nome da família', familyName, setFamilyName, 60) : text('Código de convite (8 caracteres)', code, (v) => setCode(normalizeCode(v).slice(0, 8)), 16)}
          {text('O meu nome', myName, setMyName, 80)}
          {mode === 'criar' && text('Nome ou alcunha da bebé (opcional)', babyName, setBabyName, 60)}
          <Button type="submit" disabled={busy}>{mode === 'criar' ? 'Criar' : 'Entrar'}</Button>
        </form>
      </div>
      <Button variant="secondary" onClick={() => signOutAndClear().catch(fail)}>Usar outra conta</Button>
    </Centered>
  );
}

export function PinLock({ uid, onUnlock }: { uid: string; onUnlock: () => void }) {
  const { fail } = useFeedback();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [until, setUntil] = useState(() => loadPin(uid).lockedUntilMs);
  const [now, setNow] = useState(Date.now);
  const wait = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (until <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [until]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await verifyPin(uid, phone, pin);
      if (result.ok) return onUnlock();
      setPin('');
      setNow(Date.now());
      setUntil(loadPin(uid).lockedUntilMs);
      setMessage(result.lockedSeconds ? '' : `Telemóvel ou PIN incorretos. Restam ${result.remaining} tentativa(s).`);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };
  const forgot = async () => {
    requestPinReset(uid);
    await signOutAndClear().catch(fail);
  };

  return (
    <Centered>
      <h1>Desbloquear</h1>
      <div className="panel">
        <form onSubmit={submit}>
          <Field label="Telemóvel (+351)">{(id) => <input id={id} type="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
          <Field label="PIN de 4 dígitos">{(id) => <input id={id} type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />}</Field>
          <p role="alert">{wait > 0 ? `Demasiadas tentativas. Espera ${wait} s.` : message}</p>
          <Button type="submit" disabled={busy || wait > 0 || pin.length !== 4}>Desbloquear</Button>
        </form>
      </div>
      <Button variant="secondary" onClick={forgot}>Esqueci o PIN · Entrar com Google</Button>
    </Centered>
  );
}
