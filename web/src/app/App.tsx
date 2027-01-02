import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router';
import { Baby, House, LayoutGrid, PiggyBank, Target } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import type { User } from 'firebase/auth';
import type { Family } from '../data/family';
import { isSigningOut, missingConfig, signOutAndClear } from '../data/firebase';
import { FamilyContext, familyValue } from '../data/store';
import { FamilySetup, Centered, Login, PinLock } from '../features/auth/Screens';
import { Button, Note } from '../ui/kit';
import { useFeedback } from '../ui/feedback';
import { QuickAdd } from './QuickAdd';
import { usePinGate } from './usePinGate';
import { useSession } from './useSession';
import { usePointerLight } from '../ui/effects';

const HojePage = lazy(() => import('../features/hoje/HojePage'));
const ObjetivosPage = lazy(() => import('../features/objetivos/ObjetivosPage'));
const FinancasPage = lazy(() => import('../features/financas/FinancasPage'));
const BebePage = lazy(() => import('../features/bebe/BebePage'));
const MaisPage = lazy(() => import('../features/mais/MaisPage'));
const PrintPage = lazy(() => import('../features/mais/PrintPage'));

const TABS = [
  ['/', 'Hoje', House], ['/objetivos', 'Objetivos', Target], ['/financas', 'Finanças', PiggyBank],
  ['/bebe', 'Bebé', Baby], ['/mais', 'Mais', LayoutGrid],
] as const;

export function App() {
  usePointerLight();
  return (
    <>
      <UpdateBanner />
      {missingConfig.length ? (
        <Centered>
          <h1>Falta configurar</h1>
          <Note>Define as variáveis de ambiente: {missingConfig.join(', ')}.</Note>
        </Centered>
      ) : <Gate />}
    </>
  );
}

const Loading = () => <Centered><p className="muted" role="status">A carregar…</p></Centered>;

function Gate() {
  const session = useSession();
  const user = session.status === 'ready' || session.status === 'no-family' ? session.user : undefined;
  const { locked, unlock } = usePinGate(user?.uid);
  const { fail } = useFeedback();

  if (session.status === 'loading' || (session.status === 'signed-out' && isSigningOut())) return <Loading />;
  if (session.status === 'signed-out') return <Login />;
  if (session.status === 'error') {
    return (
      <Centered>
        <Note>{session.message}</Note>
        <Button onClick={() => window.location.reload()}>Tentar de novo</Button>
        <Button variant="secondary" onClick={() => signOutAndClear().catch(fail)}>Terminar sessão</Button>
      </Centered>
    );
  }
  if (locked) return <PinLock uid={session.user.uid} onUnlock={unlock} />;
  if (session.status === 'no-family') {
    return <FamilySetup member={{ uid: session.user.uid, email: session.user.email ?? '' }} googleName={session.user.displayName ?? ''} />;
  }
  return <Home user={session.user} family={session.family} />;
}

function Home({ user, family }: { user: User; family: Family }) {
  const value = useMemo(() => familyValue(family, user.uid), [family, user.uid]);
  return (
    <FamilyContext.Provider value={value}>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/retrospetiva" element={<PrintPage />} />
            <Route path="*" element={<Shell />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </FamilyContext.Provider>
  );
}

function Shell() {
  const online = useOnline();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="shell">
      {!online && <div className="banner" role="status">Sem ligação. As alterações sincronizam quando voltar a rede.</div>}
      <main className="content">
        <Suspense fallback={<p className="muted" role="status">A carregar…</p>}>
          <Routes>
            <Route path="/" element={<HojePage />} />
            <Route path="/objetivos/:areaId?" element={<ObjetivosPage />} />
            <Route path="/financas" element={<FinancasPage />} />
            <Route path="/bebe" element={<BebePage />} />
            <Route path="/mais/:section?" element={<MaisPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <QuickAdd />
      <nav className="nav" aria-label="Separadores">
        <span className="brand" aria-hidden="true">Machado's Family</span>
        {TABS.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'}><i><Icon aria-hidden size={22} /></i>{label}</NavLink>)}
      </nav>
    </div>
  );
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return online;
}

function UpdateBanner() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div className="banner">
      Há uma versão nova. <Button variant="secondary" onClick={() => updateServiceWorker(true)}>Atualizar</Button>
    </div>
  );
}
