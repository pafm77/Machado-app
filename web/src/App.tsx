import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Baby,
  Bell,
  Home,
  LayoutGrid,
  PiggyBank,
  Plus,
  ShoppingCart,
  Target,
  Wallet,
} from 'lucide-react';
import {
  addBabyChecklistItem,
  addBabyExpense,
  addBabyMemory,
  addReminder,
  addShoppingItem,
  clearCheckedShopping,
  createFamily,
  deleteItem,
  ensureUserProfile,
  generateInviteCode,
  joinFamilyWithCode,
  resetBabyChecklist,
  resetDoneHomeTasks,
  revokeInvite,
  saveBabyAppointment,
  saveBabyProfile,
  saveBigExpense,
  saveContract,
  saveCoupleDate,
  saveFamilyRecipe,
  saveFinanceTargets,
  saveGoal,
  saveHomeTask,
  saveImportantRecord,
  saveMaintenanceItem,
  saveMealDay,
  saveMonthlyReview,
  saveMonthlySaving,
  saveSuggestion,
  sendRecipeIngredientsToShopping,
  subscribeFamily,
  subscribeBabyProfile,
  subscribeMyInvites,
  subscribeSingleton,
  subscribeSubcollection,
  subscribeUserProfile,
  toggleBabyAppointment,
  toggleBabyChecklistItem,
  toggleBabyExpense,
  toggleBigExpense,
  toggleGoalSubtask,
  toggleHomeTask,
  toggleMaintenanceItem,
  toggleReminder,
  toggleShoppingItem,
  updateFamilyDetails,
} from './lib/repositories';
import { auth, isFirebaseConfigured, signOutAccount } from './lib/firebase';
import {
  clearPinLock,
  configurePinLock,
  disablePinLock,
  loadPinState,
  skipPinLock,
  verifyPinLock,
  type PinLockState,
} from './lib/pinLock';
import { exportCsv, exportIcs } from './lib/exports';
import {
  MONTHS_PT,
  OWNER_LABELS,
  STATUS_LABELS,
  formatEur,
  formatIsoToPt,
  getAreaMeta,
  parseEuro,
  todayIsoLisbon,
  type BabyAppointment,
  type BabyChecklistItem,
  type BabyExpense,
  type BabyMemory,
  type BabyProfile,
  type BigExpense,
  type ContractItem,
  type CoupleDate,
  type Family,
  type FamilyRecipe,
  type FinanceTargets,
  type Goal,
  type HomeTask,
  type ImportantRecord,
  type InviteCode,
  type MaintenanceItem,
  type MealDay,
  type MonthlyReview,
  type MonthlySaving,
  type OwnerRole,
  type Reminder,
  type ShoppingItem,
  type SuggestionTemplate,
  type UserProfile,
} from './lib/types';
import {
  ConfigMissingScreen,
  FamilySetupView,
  LoginScreen,
  PinSetupView,
  PinUnlockView,
} from './components/AuthViews';
import { HojeTab } from './components/HojeTab';
import { ObjetivosTab } from './components/ObjetivosTab';
import { FinancasTab } from './components/FinancasTab';
import { BebeTab } from './components/BebeTab';
import { MaisTab, type MaisSubpage } from './components/MaisTab';
import { Modal, Notice, OwnerChips } from './components/Ui';

type MainTab = 'HOJE' | 'OBJETIVOS' | 'FINANCAS' | 'BEBE' | 'MAIS';
const AUTO_LOCK_MS = 5 * 60 * 1000;

export default function App() {
  if (!isFirebaseConfigured || !auth) {
    return <ConfigMissingScreen />;
  }
  return <AuthenticatedApp />;
}

function LoadingScreen() {
  return <div className="page-container" style={{ minHeight: '100dvh', justifyContent: 'center', alignItems: 'center' }}><span className="spinner" /> <span className="small muted">A carregar…</span></div>;
}

function AuthenticatedApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => onAuthStateChanged(auth!, (nextUser) => {
    setUser(nextUser);
    setAuthReady(true);
  }), []);
  if (!authReady) return <LoadingScreen />;
  if (!user) return <LoginScreen />;
  // Remount all session-local state when the authenticated account changes.
  return <FamilySession key={user.uid} user={user} />;
}

function FamilySession({ user }: { user: User }) {
  const [profileReady, setProfileReady] = useState(false);
  const [retry, setRetry] = useState(0);
  const [dataReadyFamily, setDataReadyFamily] = useState('');
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [loadingFamily, setLoadingFamily] = useState(true);
  const [invites, setInvites] = useState<InviteCode[]>([]);

  // Local PIN lock state
  const [pinState, setPinState] = useState<PinLockState>(() => loadPinState(user.uid));
  const [unlocked, setUnlocked] = useState(() => pinState.configured && !pinState.enabled);
  const [editingPin, setEditingPin] = useState(false);
  const lastHiddenAtRef = useRef<number | null>(null);

  // Navigation
  const [tab, setTab] = useState<MainTab>('HOJE');
  const [maisSubpage, setMaisSubpage] = useState<MaisSubpage>('MENU');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Family data collections
  const [goals, setGoals] = useState<Goal[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [financeTargets, setFinanceTargets] = useState<FinanceTargets | null>(null);
  const [monthlySavings, setMonthlySavings] = useState<MonthlySaving[]>([]);
  const [bigExpenses, setBigExpenses] = useState<BigExpense[]>([]);
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [babyAppointments, setBabyAppointments] = useState<BabyAppointment[]>([]);
  const [babyMemories, setBabyMemories] = useState<BabyMemory[]>([]);
  const [babyExpenses, setBabyExpenses] = useState<BabyExpense[]>([]);
  const [babyProfile, setBabyProfile] = useState<BabyProfile | null>(null);
  const [babyChecklist, setBabyChecklist] = useState<BabyChecklistItem[]>([]);
  const [meals, setMeals] = useState<MealDay[]>([]);
  const [recipes, setRecipes] = useState<FamilyRecipe[]>([]);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [homeTasks, setHomeTasks] = useState<HomeTask[]>([]);
  const [coupleDates, setCoupleDates] = useState<CoupleDate[]>([]);
  const [importantRecords, setImportantRecords] = useState<ImportantRecord[]>([]);
  const [maintenanceItems, setMaintenanceItems] = useState<MaintenanceItem[]>([]);
  const [reviews, setReviews] = useState<MonthlyReview[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionTemplate[]>([]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const runAction = useCallback(async (fn: () => Promise<unknown>, okMsg?: string) => {
    try {
      await fn();
      if (okMsg) showToast(okMsg);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Ocorreu um erro ao guardar.');
    }
  }, [showToast]);

  // Auto-lock after 5 minutes in background when PIN lock is enabled
  useEffect(() => {
    function handleVisibility() {
      if (!pinState?.enabled) return;
      if (document.hidden) {
        lastHiddenAtRef.current = Date.now();
      } else {
        if (lastHiddenAtRef.current && Date.now() - lastHiddenAtRef.current >= AUTO_LOCK_MS) {
          setDataReadyFamily('');
          setEditingPin(false);
          setUnlocked(false);
        }
        lastHiddenAtRef.current = null;
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [pinState?.enabled]);

  // Do not display family setup or start listeners before the session is unlocked
  // and the profile has been successfully prepared.
  useEffect(() => {
    if (!unlocked) return;
    let active = true;
    let stop: (() => void) | undefined;
    let stopInvites: (() => void) | undefined;
    setProfileReady(false);
    setLoadError('');
    ensureUserProfile().then(() => {
      if (!active || auth?.currentUser?.uid !== user.uid) return;
      stop = subscribeUserProfile(user.uid, (p) => {
        if (!active || auth?.currentUser?.uid !== user.uid) return;
        if (!p) { setProfileReady(false); setLoadError('Não foi possível confirmar o teu perfil. Tenta novamente.'); return; }
        setProfile(p);
        setProfileReady(true);
      }, (e) => { if (active) setLoadError(e.message); });
      stopInvites = subscribeMyInvites(user.uid, (items) => { if (active) setInvites(items); });
    }).catch((e: unknown) => {
      if (active) setLoadError(e instanceof Error ? e.message : 'Erro ao preparar perfil.');
    });
    return () => { active = false; stop?.(); stopInvites?.(); };
  }, [user.uid, unlocked, retry]);

  const familyId = profile?.familyId ?? '';
  useEffect(() => {
    if (!unlocked || !profileReady || !familyId) {
      setFamily(null);
      setLoadingFamily(false);
      return;
    }
    let active = true;
    setLoadingFamily(true);
    setFamily(null);
    const unsub = subscribeFamily(familyId, (f) => {
      if (!active || auth?.currentUser?.uid !== user.uid) return;
      if (!f || !f.memberUids.includes(user.uid)) {
        setFamily(null);
        setLoadError('Não foi possível confirmar a tua família. Tenta novamente.');
      } else {
        setFamily(f);
      }
      setLoadingFamily(false);
    }, (e) => {
      if (!active) return;
      setFamily(null);
      setLoadError(e.message);
      setLoadingFamily(false);
    });
    return () => { active = false; unsub(); };
  }, [familyId, profileReady, unlocked, user.uid, retry]);
  const confirmedFamilyId = family?.id === familyId && family.memberUids.includes(user.uid) ? familyId : '';

  // Wait for the first successful result from every collection. Never interpret
  // a permission/network error as an empty collection or allow writes while loading.
  useEffect(() => {
    setDataReadyFamily('');
    setGoals([]);
    setReminders([]);
    setFinanceTargets(null);
    setMonthlySavings([]);
    setBigExpenses([]);
    setContracts([]);
    setBabyAppointments([]);
    setBabyMemories([]);
    setBabyExpenses([]);
    setBabyProfile(null);
    setBabyChecklist([]);
    setMeals([]);
    setRecipes([]);
    setShopping([]);
    setHomeTasks([]);
    setCoupleDates([]);
    setImportantRecords([]);
    setMaintenanceItems([]);
    setReviews([]);
    setSuggestions([]);
    if (!confirmedFamilyId || !unlocked || !profileReady) return;
    let active = true;
    let hasFailed = false;
    const pending = new Set(['goals', 'reminders', 'finance_targets', 'monthly_savings', 'big_expenses', 'contracts', 'baby_appointments', 'baby_memories', 'baby_expenses', 'baby_profile', 'baby_checklist', 'meals', 'family_recipes', 'shopping', 'home_tasks', 'couple_dates', 'important_records', 'maintenance_items', 'monthly_reviews', 'suggestion_templates']);
    function received<T>(name: string, update: (value: T) => void) {
      return (value: T) => {
        if (!active || auth?.currentUser?.uid !== user.uid) return;
        update(value);
        pending.delete(name);
        if (!hasFailed && pending.size === 0) setDataReadyFamily(confirmedFamilyId);
      };
    }
    const failed = (e: Error) => {
      if (!active) return;
      hasFailed = true;
      setDataReadyFamily('');
      setLoadError(e.message || 'Não foi possível sincronizar os dados.');
    };
    const unsubs = [
      subscribeSubcollection<Goal>(confirmedFamilyId, 'goals', received('goals', setGoals), failed),
      subscribeSubcollection<Reminder>(confirmedFamilyId, 'reminders', received('reminders', setReminders), failed),
      subscribeSingleton<FinanceTargets>(confirmedFamilyId, 'finance_targets', '2027', received('finance_targets', setFinanceTargets), failed),
      subscribeSubcollection<MonthlySaving>(confirmedFamilyId, 'monthly_savings', received('monthly_savings', setMonthlySavings), failed),
      subscribeSubcollection<BigExpense>(confirmedFamilyId, 'big_expenses', received('big_expenses', setBigExpenses), failed),
      subscribeSubcollection<ContractItem>(confirmedFamilyId, 'contracts', received('contracts', setContracts), failed),
      subscribeSubcollection<BabyAppointment>(confirmedFamilyId, 'baby_appointments', received('baby_appointments', setBabyAppointments), failed),
      subscribeSubcollection<BabyMemory>(confirmedFamilyId, 'baby_memories', received('baby_memories', setBabyMemories), failed),
      subscribeSubcollection<BabyExpense>(confirmedFamilyId, 'baby_expenses', received('baby_expenses', setBabyExpenses), failed),
      subscribeBabyProfile(confirmedFamilyId, received('baby_profile', setBabyProfile), failed),
      subscribeSubcollection<BabyChecklistItem>(confirmedFamilyId, 'baby_checklist', received('baby_checklist', setBabyChecklist), failed),
      subscribeSubcollection<MealDay>(confirmedFamilyId, 'meals', received('meals', setMeals), failed),
      subscribeSubcollection<FamilyRecipe>(confirmedFamilyId, 'family_recipes', received('family_recipes', setRecipes), failed),
      subscribeSubcollection<ShoppingItem>(confirmedFamilyId, 'shopping', received('shopping', setShopping), failed),
      subscribeSubcollection<HomeTask>(confirmedFamilyId, 'home_tasks', received('home_tasks', setHomeTasks), failed),
      subscribeSubcollection<CoupleDate>(confirmedFamilyId, 'couple_dates', received('couple_dates', setCoupleDates), failed),
      subscribeSubcollection<ImportantRecord>(confirmedFamilyId, 'important_records', received('important_records', setImportantRecords), failed),
      subscribeSubcollection<MaintenanceItem>(confirmedFamilyId, 'maintenance_items', received('maintenance_items', setMaintenanceItems), failed),
      subscribeSubcollection<MonthlyReview>(confirmedFamilyId, 'monthly_reviews', received('monthly_reviews', setReviews), failed),
      subscribeSubcollection<SuggestionTemplate>(confirmedFamilyId, 'suggestion_templates', received('suggestion_templates', setSuggestions), failed),
    ];

    return () => { active = false; unsubs.forEach((u) => u()); };
  }, [confirmedFamilyId, unlocked, profileReady, user.uid, retry]);

  async function handleSignOut() {
    await signOutAccount();
  }

  async function handleResetPinAndSignOut() {
    await handleSignOut();
    clearPinLock(user.uid);
  }

  const initialLockedSeconds = useMemo(() => {
    if (!pinState || pinState.lockedUntilMs <= Date.now()) return 0;
    return Math.ceil((pinState.lockedUntilMs - Date.now()) / 1000);
  }, [pinState]);

  if (pinState && !pinState.configured) {
    return (
      <PinSetupView
        onSave={async (phone, pin) => {
          const next = await configurePinLock(user.uid, phone, pin);
          setPinState(next);
          setUnlocked(true);
          showToast('PIN configurado neste dispositivo.');
        }}
        onSkipOrCancel={() => {
          const next = skipPinLock(user.uid);
          setPinState(next);
          setUnlocked(true);
        }}
      />
    );
  }

  if (pinState?.enabled && !unlocked) {
    return (
      <PinUnlockView
        defaultPhone={pinState.normalizedPhone}
        initialLockedSeconds={initialLockedSeconds}
        onVerify={async (phone, pin) => {
          const outcome = await verifyPinLock(user.uid, phone, pin);
          setPinState(loadPinState(user.uid));
          if (outcome.ok) setUnlocked(true);
          return outcome;
        }}
        onResetAndSignOut={handleResetPinAndSignOut}
      />
    );
  }

  if (editingPin && pinState) {
    return (
      <PinSetupView
        initialPhone={pinState.normalizedPhone}
        isChanging={pinState.enabled}
        onSave={async (phone, pin) => {
          const next = await configurePinLock(user.uid, phone, pin);
          setPinState(next);
          setEditingPin(false);
          showToast('PIN atualizado.');
        }}
        onSkipOrCancel={() => setEditingPin(false)}
      />
    );
  }

  if (loadError) {
    return <div className="page-container" style={{ minHeight: '100dvh', justifyContent: 'center' }}>
      <Notice>Não foi possível carregar os dados familiares. {loadError}</Notice>
      <button className="btn btn-primary" onClick={() => { setLoadError(''); setProfileReady(false); setDataReadyFamily(''); setRetry((n) => n + 1); }}>Tentar novamente</button>
      <button className="btn btn-secondary" onClick={() => { void handleSignOut().catch(() => setLoadError('Não foi possível terminar sessão.')); }}>Terminar sessão</button>
    </div>;
  }
  if (!profileReady) return <LoadingScreen />;

  if (!familyId) {
    return (
      <FamilySetupView
        defaultName={profile?.displayName || user.displayName || ''}
        onCreate={async (fName, myName, babyName) => {
          await createFamily(fName, myName, babyName);
          showToast('Família criada.');
        }}
        onJoin={async (code, myName) => {
          await joinFamilyWithCode(code, myName);
          showToast('Ligação à família concluída.');
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!family || !confirmedFamilyId || loadingFamily || dataReadyFamily !== confirmedFamilyId) return <LoadingScreen />;

  const totalSavedYear = (financeTargets?.currentSaved ?? 0) + monthlySavings.filter((m) => m.yearMonth.startsWith('2027-')).reduce((s, m) => s + m.saved, 0);
  const totalInvestedYear = (financeTargets?.currentInvestment ?? 0) + monthlySavings.filter((m) => m.yearMonth.startsWith('2027-')).reduce((s, m) => s + m.invested, 0);

  return (
    <>
      <div className="app-shell no-print">

        {tab === 'HOJE' && (
          <HojeTab
            family={family}
            goals={goals}
            reminders={reminders}
            contracts={contracts}
            babyAppointments={babyAppointments}
            coupleDates={coupleDates}
            importantRecords={importantRecords}
            maintenanceItems={maintenanceItems}
            onAddReminder={(t, d, o) => runAction(() => addReminder(family.id, t, d, o), 'Lembrete criado.')}
            onToggleReminder={(r) => runAction(() => toggleReminder(family.id, r))}
            onDeleteReminder={(id) => runAction(() => deleteItem(family.id, 'reminders', id), 'Lembrete removido.')}
            onGoObjectives={() => setTab('OBJETIVOS')}
            onGoSettings={() => { setTab('MAIS'); setMaisSubpage('DEFINICOES'); }}
          />
        )}

        {tab === 'OBJETIVOS' && (
          <ObjetivosTab
            goals={goals}
            suggestions={suggestions}
            onSaveGoal={(id, d) => runAction(() => saveGoal(family.id, id, d), id ? 'Objetivo atualizado.' : 'Objetivo criado.')}
            onToggleSubtask={(g, sid) => runAction(() => toggleGoalSubtask(family.id, g, sid))}
            onDeleteGoal={(id) => runAction(() => deleteItem(family.id, 'goals', id), 'Objetivo eliminado.')}
            onAddSuggestion={(area, title, step) => runAction(() => saveSuggestion(family.id, area, title, step), 'Sugestão guardada.')}
          />
        )}

        {tab === 'FINANCAS' && (
          <FinancasTab
            targets={financeTargets}
            monthlySavings={monthlySavings}
            bigExpenses={bigExpenses}
            contracts={contracts}
            onSaveTargets={(exists, data) => runAction(() => saveFinanceTargets(family.id, exists, data), 'Metas guardadas.')}
            onSaveMonthlySaving={(ym, exists, s, inv, debt, n) => runAction(() => saveMonthlySaving(family.id, ym, exists, s, inv, debt, n), 'Mês guardado.')}
            onSaveBigExpense={(id, d) => runAction(() => saveBigExpense(family.id, id, d), 'Despesa guardada.')}
            onToggleBigExpense={(e) => runAction(() => toggleBigExpense(family.id, e))}
            onDeleteBigExpense={(id) => runAction(() => deleteItem(family.id, 'big_expenses', id), 'Despesa removida.')}
            onSaveContract={(id, d) => runAction(() => saveContract(family.id, id, d), 'Contrato guardado.')}
            onDeleteContract={(id) => runAction(() => deleteItem(family.id, 'contracts', id), 'Contrato removido.')}
          />
        )}

        {tab === 'BEBE' && (
          <BebeTab
            babyName={family.babyName}
            profile={babyProfile}
            appointments={babyAppointments}
            memories={babyMemories}
            expenses={babyExpenses}
            checklist={babyChecklist}
            onSaveProfile={async (exists, d) => { await saveBabyProfile(family.id, exists, d); showToast('Perfil atualizado.'); }}
            onSaveAppointment={(id, d) => runAction(() => saveBabyAppointment(family.id, id, d), 'Registo guardado.')}
            onToggleAppointment={(a) => runAction(() => toggleBabyAppointment(family.id, a))}
            onDeleteAppointment={(id) => runAction(() => deleteItem(family.id, 'baby_appointments', id), 'Registo removido.')}
            onAddMemory={(m, y, t) => runAction(() => addBabyMemory(family.id, m, y, t), 'Memória guardada.')}
            onDeleteMemory={(id) => runAction(() => deleteItem(family.id, 'baby_memories', id), 'Memória removida.')}
            onAddExpense={(t, m, a) => runAction(() => addBabyExpense(family.id, t, m, a), 'Despesa adicionada.')}
            onToggleExpense={(e) => runAction(() => toggleBabyExpense(family.id, e))}
            onDeleteExpense={(id) => runAction(() => deleteItem(family.id, 'baby_expenses', id), 'Despesa removida.')}
            onAddChecklistItem={(t, c) => runAction(() => addBabyChecklistItem(family.id, t, c))}
            onToggleChecklistItem={(i) => runAction(() => toggleBabyChecklistItem(family.id, i))}
            onResetChecklist={() => runAction(() => resetBabyChecklist(family.id, babyChecklist), 'Checklist pronta para nova saída.')}
            onDeleteChecklistItem={(id) => runAction(() => deleteItem(family.id, 'baby_checklist', id))}
          />
        )}

        {tab === 'MAIS' && (
          <MaisTab
            subpage={maisSubpage}
            onNavigate={setMaisSubpage}
            family={family}
            currentUid={user.uid}
            invites={invites}
            pinState={pinState ?? loadPinState(user.uid)}
            meals={meals}
            recipes={recipes}
            shopping={shopping}
            homeTasks={homeTasks}
            coupleDates={coupleDates}
            importantRecords={importantRecords}
            maintenanceItems={maintenanceItems}
            reviews={reviews}
            onSaveMeal={(k, i, ex, l, d) => runAction(() => saveMealDay(family.id, k, i, ex, l, d), 'Ementa guardada.')}
            onSaveRecipe={(id, d) => runAction(() => saveFamilyRecipe(family.id, id, d), 'Receita guardada.')}
            onDeleteRecipe={(id) => runAction(() => deleteItem(family.id, 'family_recipes', id), 'Receita eliminada.')}
            onSendRecipeToShopping={(r) => runAction(() => sendRecipeIngredientsToShopping(family.id, r))}
            onAddShopping={(n, q) => runAction(() => addShoppingItem(family.id, n, q))}
            onToggleShopping={(i) => runAction(() => toggleShoppingItem(family.id, i))}
            onClearCheckedShopping={() => runAction(() => clearCheckedShopping(family.id, shopping), 'Itens comprados removidos.')}
            onDeleteShopping={(id) => runAction(() => deleteItem(family.id, 'shopping', id))}
            onSaveHomeTask={(id, d) => runAction(() => saveHomeTask(family.id, id, d), 'Tarefa guardada.')}
            onToggleHomeTask={(t) => runAction(() => toggleHomeTask(family.id, t))}
            onResetHomeTasks={() => runAction(() => resetDoneHomeTasks(family.id, homeTasks), 'Tarefas reiniciadas.')}
            onDeleteHomeTask={(id) => runAction(() => deleteItem(family.id, 'home_tasks', id))}
            onSaveCoupleDate={(id, d) => runAction(() => saveCoupleDate(family.id, id, d), 'Evento guardado.')}
            onDeleteCoupleDate={(id) => runAction(() => deleteItem(family.id, 'couple_dates', id))}
            onSaveRecord={(id, d) => runAction(() => saveImportantRecord(family.id, id, d), 'Registo guardado.')}
            onDeleteRecord={(id) => runAction(() => deleteItem(family.id, 'important_records', id))}
            onSaveMaintenance={(id, d) => runAction(() => saveMaintenanceItem(family.id, id, d), 'Manutenção guardada.')}
            onToggleMaintenance={(m) => runAction(() => toggleMaintenanceItem(family.id, m))}
            onDeleteMaintenance={(id) => runAction(() => deleteItem(family.id, 'maintenance_items', id))}
            onSaveReview={(ym, ex, w, a) => runAction(() => saveMonthlyReview(family.id, ym, ex, w, a))}
            onUpdateFamily={(n, b) => runAction(() => updateFamilyDetails(family.id, n, b))}
            onGenerateInvite={() => runAction(() => generateInviteCode(family), 'Código de convite gerado.')}
            onRevokeInvite={(code) => runAction(() => revokeInvite(code), 'Convite revogado.')}
            onOpenPinSetup={() => setEditingPin(true)}
            onDisablePin={() => {
              const next = disablePinLock(user.uid);
              setPinState(next);
              showToast('Bloqueio por PIN desativado neste browser.');
            }}
            onExportCsv={() => {
              exportCsv({
                familyName: family.name,
                goals,
                reminders,
                monthlySavings,
                bigExpenses,
                contracts,
                babyAppointments,
                babyMemories,
                babyExpenses,
                homeTasks,
                coupleDates,
                importantRecords,
                maintenanceItems,
                reviews,
                financeTargets,
                babyProfile,
                babyChecklist,
                meals,
                recipes,
                shopping,
                suggestions,
              });
              showToast('Ficheiro CSV descarregado.');
            }}
            onExportIcs={() => {
              const count = exportIcs({
                familyName: family.name,
                goals,
                reminders,
                contracts,
                babyAppointments,
                coupleDates,
                importantRecords,
                maintenanceItems,
              });
              showToast(count > 0 ? `${count} datas exportadas para .ics.` : 'Sem datas válidas para exportar.');
            }}
            onPrintPdf={() => window.print()}
            onSignOut={handleSignOut}
            onNotify={showToast}
          />
        )}

        <button type="button" className="fab" onClick={() => setQuickAddOpen(true)} aria-label="Adicionar rapidamente">
          <Plus size={24} />
        </button>

        <nav className="bottom-nav" aria-label="Navegação principal">
          <div className="bottom-nav-inner">
            {([
              ['HOJE', 'Hoje', <Home key="h" size={20} />],
              ['OBJETIVOS', 'Objetivos', <Target key="o" size={20} />],
              ['FINANCAS', 'Finanças', <PiggyBank key="f" size={20} />],
              ['BEBE', 'Bebé', <Baby key="b" size={20} />],
              ['MAIS', 'Mais', <LayoutGrid key="m" size={20} />],
            ] as [MainTab, string, React.ReactNode][]).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                className={`nav-item ${tab === id ? 'active' : ''}`}
                onClick={() => {
                  setTab(id);
                  if (id === 'MAIS' && tab === 'MAIS') setMaisSubpage('MENU');
                }}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </nav>

        {toast && <div className="toast" role="status">{toast}</div>}

        {quickAddOpen && (
          <QuickAddModal
            onClose={() => setQuickAddOpen(false)}
            onAddReminder={async (t, d, o) => {
              await runAction(() => addReminder(family.id, t, d, o), 'Lembrete adicionado.');
              setQuickAddOpen(false);
            }}
            onAddShopping={async (n, q) => {
              await runAction(() => addShoppingItem(family.id, n, q), 'Adicionado às compras.');
              setQuickAddOpen(false);
            }}
            onAddMemory={async (m, y, t) => {
              await runAction(() => addBabyMemory(family.id, m, y, t), 'Memória guardada.');
              setQuickAddOpen(false);
            }}
            onAddExpense={async (t, m, a) => {
              await runAction(() => saveBigExpense(family.id, null, { title: t, month: m, amount: a, category: 'Geral', paid: false }), 'Despesa registada.');
              setQuickAddOpen(false);
            }}
          />
        )}
      </div>

      {/* Print-only Monochrome Dark PDF Retrospective 2027 */}
      <div className="print-only" style={{ padding: 28, background: '#141414', color: '#e5e5e5' }}>
        <h1 style={{ fontSize: 30, marginBottom: 4 }}>{family.name} — Retrospetiva 2027</h1>
        <p style={{ fontSize: 13, color: '#a3a3a3', marginBottom: 20 }}>
          Gerado em {formatIsoToPt(todayIsoLisbon())} · {family.ownerName}{family.partnerName ? ` e ${family.partnerName}` : ''}{family.babyName ? ` · Bebé: ${family.babyName}` : ''}
        </p>

        <h2 style={{ fontSize: 20, margin: '18px 0 8px' }}>Finanças 2027</h2>
        <p style={{ fontSize: 13 }}>
          Poupança acumulada: <strong>{formatEur(totalSavedYear)}</strong> (Meta: {formatEur(financeTargets?.yearEndTotal ?? 0)}) ·
          Investimentos: <strong>{formatEur(totalInvestedYear)}</strong> (Meta: {formatEur(financeTargets?.investment ?? 0)})
        </p>

        <h2 style={{ fontSize: 20, margin: '18px 0 8px' }}>Objetivos ({goals.length})</h2>
        {goals.map((g) => (
          <div key={g.id} style={{ padding: '6px 0', borderBottom: '1px solid #404040', fontSize: 12 }}>
            <strong>{g.title}</strong> — {getAreaMeta(g.area).label} · {OWNER_LABELS[g.owner]} · {STATUS_LABELS[g.status]} ({g.progress}%)
          </div>
        ))}

        <h2 style={{ fontSize: 20, margin: '18px 0 8px' }}>Memórias da bebé ({babyMemories.length})</h2>
        {babyMemories.map((m) => (
          <div key={m.id} style={{ padding: '6px 0', borderBottom: '1px solid #404040', fontSize: 12 }}>
            <strong>{MONTHS_PT[Math.max(0, Math.min(11, m.month - 1))]} {m.year}:</strong> {m.text}
          </div>
        ))}

        <h2 style={{ fontSize: 20, margin: '18px 0 8px' }}>Revisões mensais ({reviews.length})</h2>
        {reviews.map((r) => (
          <div key={r.id} style={{ padding: '6px 0', borderBottom: '1px solid #404040', fontSize: 12 }}>
            <strong>{r.yearMonth}:</strong> {r.wentWell || '—'} | A ajustar: {r.toAdjust || '—'}
          </div>
        ))}
      </div>
    </>
  );
}

function QuickAddModal({
  onClose,
  onAddReminder,
  onAddShopping,
  onAddMemory,
  onAddExpense,
}: {
  onClose: () => void;
  onAddReminder: (title: string, date: string, owner: OwnerRole) => Promise<void>;
  onAddShopping: (name: string, qty: string) => Promise<void>;
  onAddMemory: (month: number, year: number, text: string) => Promise<void>;
  onAddExpense: (title: string, month: number, amount: number) => Promise<void>;
}) {
  const [kind, setKind] = useState<'REM' | 'SHOP' | 'MEM' | 'EXP'>('REM');
  const [text, setText] = useState('');
  const [extra, setExtra] = useState('');
  const [owner, setOwner] = useState<OwnerRole>('AMBOS');
  const [month, setMonth] = useState(new Date().getMonth() + 1);

  return (
    <Modal title="Adição rápida" onClose={onClose}>
      <div className="segmented">
        <button type="button" className={kind === 'REM' ? 'active' : ''} onClick={() => setKind('REM')}>
          <span className="row" style={{ justifyContent: 'center', gap: 4 }}><Bell size={13} /> Lembrete</span>
        </button>
        <button type="button" className={kind === 'SHOP' ? 'active' : ''} onClick={() => setKind('SHOP')}>
          <span className="row" style={{ justifyContent: 'center', gap: 4 }}><ShoppingCart size={13} /> Compra</span>
        </button>
        <button type="button" className={kind === 'MEM' ? 'active' : ''} onClick={() => setKind('MEM')}>
          <span className="row" style={{ justifyContent: 'center', gap: 4 }}><Baby size={13} /> Memória</span>
        </button>
        <button type="button" className={kind === 'EXP' ? 'active' : ''} onClick={() => setKind('EXP')}>
          <span className="row" style={{ justifyContent: 'center', gap: 4 }}><Wallet size={13} /> Despesa</span>
        </button>
      </div>

      <form
        className="col"
        style={{ gap: 12 }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          if (kind === 'REM') await onAddReminder(text.trim(), extra, owner);
          if (kind === 'SHOP') await onAddShopping(text.trim(), extra.trim());
          if (kind === 'MEM') await onAddMemory(month, Math.max(2026, new Date().getFullYear()), text.trim());
          if (kind === 'EXP') await onAddExpense(text.trim(), month, parseEuro(extra));
        }}
      >
        {kind === 'MEM' ? (
          <>
            <div className="field">
              <label>Mês</label>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS_PT.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Memória da bebé</label>
              <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="O que aconteceu hoje?" required />
            </div>
          </>
        ) : (
          <div className="field">
            <label>{kind === 'REM' ? 'Lembrete' : kind === 'SHOP' ? 'Produto' : 'Despesa'}</label>
            <input value={text} onChange={(e) => setText(e.target.value)} required />
          </div>
        )}

        {kind === 'REM' && (
          <>
            <div className="field"><label>Data (opcional)</label><input type="date" value={extra} onChange={(e) => setExtra(e.target.value)} /></div>
            <div className="field"><label>Responsável</label><OwnerChips value={owner} onChange={setOwner} /></div>
          </>
        )}
        {kind === 'SHOP' && (
          <div className="field"><label>Quantidade (opcional)</label><input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ex.: 2 un" /></div>
        )}
        {kind === 'EXP' && (
          <div className="grid-2">
            <div className="field">
              <label>Mês</label>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS_PT.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
              </select>
            </div>
            <div className="field"><label>Valor (€)</label><input inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="0" /></div>
          </div>
        )}
        <button type="submit" className="btn btn-primary btn-full" disabled={!text.trim()}>Guardar</button>
      </form>
    </Modal>
  );
}
