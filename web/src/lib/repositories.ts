import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { babyProfileWriteTarget, selectBabyProfile } from './babyProfile';
import type {
  AppointmentKind,
  BabyAppointment,
  BabyBagCategory,
  BabyChecklistItem,
  BabyExpense,
  BabyMemory,
  BabyProfile,
  BigExpense,
  BillingCycle,
  ContractItem,
  ContractKind,
  CoupleDate,
  CoupleDateKind,
  Family,
  FamilyRecipe,
  FinanceTargets,
  Goal,
  GoalAreaId,
  GoalStatus,
  HomeTask,
  ImportantRecord,
  ImportantRecordKind,
  InviteCode,
  MaintenanceItem,
  MaintenanceKind,
  MealDay,
  MonthlyReview,
  MonthlySaving,
  OwnerRole,
  Reminder,
  ShoppingItem,
  SubtaskItem,
  SuggestionTemplate,
  TaskFrequency,
  UserProfile,
} from './types';

function requireDb() {
  if (!db) throw new Error('Firebase não está configurado.');
  return db;
}

function requireUid(): string {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('Sessão Google obrigatória.');
  return uid;
}

function cleanStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function randomInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

// --- Session / Family ---
export function subscribeUserProfile(uid: string, cb: (p: UserProfile | null) => void, onErr: (e: Error) => void): Unsubscribe {
  return onSnapshot(
    doc(requireDb(), 'users', uid),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.exists() && snap.metadata.fromCache) return;
      cb(snap.exists() ? ({ ...snap.data(), id: snap.id } as UserProfile) : null);
    },
    (e) => onErr(e),
  );
}

export function subscribeFamily(familyId: string, cb: (f: Family | null) => void, onErr: (e: Error) => void): Unsubscribe {
  return onSnapshot(
    doc(requireDb(), 'families', familyId),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.exists() && snap.metadata.fromCache) return;
      cb(snap.exists() ? ({ ...snap.data(), id: snap.id } as Family) : null);
    },
    (e) => onErr(e),
  );
}

export function subscribeMyInvites(uid: string, cb: (items: InviteCode[]) => void): Unsubscribe {
  const q = query(collection(requireDb(), 'invites'), where('memberUids', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...d.data(), id: d.id } as InviteCode))
        .filter((i) => !i.used);
      cb(list);
    },
    () => cb([]),
  );
}

export async function ensureUserProfile(): Promise<void> {
  const database = requireDb();
  const user = auth?.currentUser;
  if (!user) throw new Error('Sem sessão.');
  const ref = doc(database, 'users', user.uid);
  const snap = await getDoc(ref);
  if (auth?.currentUser?.uid !== user.uid) return;
  const displayName = cleanStr(user.displayName || 'Membro', 80) || 'Membro';
  const email = cleanStr(user.email || '', 160);
  const photoUrl = cleanStr(user.photoURL || '', 500);
  if (!snap.exists()) {
    const payload: Record<string, unknown> = {
      userId: user.uid,
      displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (email) payload.email = email;
    if (photoUrl) payload.photoUrl = photoUrl;
    await runTransaction(database, async (tx) => {
      const existing = await tx.get(ref);
      if (auth?.currentUser?.uid !== user.uid) throw new Error('Sessão alterada.');
      if (!existing.exists()) tx.set(ref, payload);
    });
  } else {
    // Keep the family-specific name chosen by the user. Avoid a write on every login.
    const existing = snap.data();
    const patch: Record<string, unknown> = {};
    if (!existing.displayName) patch.displayName = displayName;
    if (email && email !== existing.email) patch.email = email;
    if (photoUrl && photoUrl !== existing.photoUrl) patch.photoUrl = photoUrl;
    if (Object.keys(patch).length) {
      if (auth?.currentUser?.uid !== user.uid) return;
      await updateDoc(ref, { ...patch, updatedAt: serverTimestamp() });
    }
  }
}

export async function createFamily(familyName: string, ownerName: string, babyName: string): Promise<string> {
  const database = requireDb();
  const uid = requireUid();
  const name = cleanStr(familyName, 60);
  const owner = cleanStr(ownerName, 80);
  const baby = cleanStr(babyName, 60);
  if (!name) throw new Error('Indica o nome da família.');
  if (!owner) throw new Error('Indica o teu nome.');

  const famRef = doc(collection(database, 'families'));
  const userRef = doc(database, 'users', uid);
  const userSnap = await getDoc(userRef);

  const batch = writeBatch(database);
  const famData: Record<string, unknown> = {
    name,
    ownerUid: uid,
    ownerName: owner,
    memberUids: [uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (baby) famData.babyName = baby;
  batch.set(famRef, famData);

  if (userSnap.exists()) {
    batch.update(userRef, { displayName: owner, familyId: famRef.id, updatedAt: serverTimestamp() });
  } else {
    const uData: Record<string, unknown> = {
      userId: uid,
      displayName: owner,
      familyId: famRef.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const email = cleanStr(auth?.currentUser?.email || '', 160);
    if (email) uData.email = email;
    batch.set(userRef, uData);
  }
  await batch.commit();
  return famRef.id;
}

export async function generateInviteCode(family: Family): Promise<string> {
  const database = requireDb();
  const uid = requireUid();
  if (family.ownerUid !== uid) throw new Error('Apenas quem criou a família pode gerar convites.');
  if (family.memberUids.length >= 2) throw new Error('A família já tem os 2 membros.');
  const code = randomInviteCode();
  await setDoc(doc(database, 'invites', code), {
    code,
    familyId: family.id,
    familyName: cleanStr(family.name, 60),
    createdByUid: uid,
    memberUids: [uid],
    used: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return code;
}

export async function revokeInvite(code: string): Promise<void> {
  requireUid();
  await deleteDoc(doc(requireDb(), 'invites', code));
}

export async function joinFamilyWithCode(rawCode: string, myName: string): Promise<string> {
  const database = requireDb();
  const uid = requireUid();
  const code = rawCode.trim().toUpperCase().replace(/[\s-]/g, '');
  const cleanName = cleanStr(myName, 80);
  if (!/^[A-Z0-9]{8}$/.test(code)) throw new Error('O código deve ter 8 letras ou números.');
  if (!cleanName) throw new Error('Indica o teu nome.');

  const inviteRef = doc(database, 'invites', code);
  const inviteSnap = await getDoc(inviteRef);
  if (!inviteSnap.exists()) throw new Error('Código de convite não encontrado.');
  const invite = inviteSnap.data() as InviteCode;
  if (invite.used) throw new Error('Este código já foi utilizado.');
  if (invite.createdByUid === uid) throw new Error('Este código pertence à tua própria família.');

  const familyRef = doc(database, 'families', invite.familyId);
  const userRef = doc(database, 'users', uid);
  const userSnap = await getDoc(userRef);

  const batch = writeBatch(database);
  batch.update(inviteRef, {
    used: true,
    usedByUid: uid,
    memberUids: [invite.createdByUid, uid],
    updatedAt: serverTimestamp(),
  });
  batch.update(familyRef, {
    memberUids: [invite.createdByUid, uid],
    partnerUid: uid,
    partnerName: cleanName,
    lastInviteCode: code,
    updatedAt: serverTimestamp(),
  });
  if (userSnap.exists()) {
    batch.update(userRef, { displayName: cleanName, familyId: invite.familyId, updatedAt: serverTimestamp() });
  } else {
    batch.set(userRef, {
      userId: uid,
      displayName: cleanName,
      familyId: invite.familyId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return invite.familyId;
}

export async function updateFamilyDetails(familyId: string, name: string, babyName: string): Promise<void> {
  requireUid();
  const cleanName = cleanStr(name, 60);
  if (!cleanName) throw new Error('O nome da família é obrigatório.');
  await updateDoc(doc(requireDb(), 'families', familyId), {
    name: cleanName,
    babyName: cleanStr(babyName, 60),
    updatedAt: serverTimestamp(),
  });
}

// --- Subcollection Observers ---
export function subscribeSubcollection<T>(
  familyId: string,
  sub: string,
  cb: (items: T[]) => void,
  onErr: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(requireDb(), 'families', familyId, sub),
    (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id } as T))),
    onErr,
  );
}

export function subscribeSingleton<T>(
  familyId: string,
  sub: string,
  docId: string,
  cb: (item: T | null) => void,
  onErr: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(requireDb(), 'families', familyId, sub, docId),
    (snap) => cb(snap.exists() ? ({ ...snap.data(), id: snap.id } as T) : null),
    onErr,
  );
}

// Android historically used current; the first Web version used main.
// Retain both documents and read the canonical one first. No migration or deletion.
export function subscribeBabyProfile(familyId: string, cb: (item: BabyProfile | null) => void, onErr: (e: Error) => void): Unsubscribe {
  return subscribeSubcollection<BabyProfile>(familyId, 'baby_profile', (profiles) => {
    cb(selectBabyProfile(profiles));
  }, onErr);
}

// --- CRUD Helpers ---
function subRef(familyId: string, sub: string) {
  return collection(requireDb(), 'families', familyId, sub);
}
function docRef(familyId: string, sub: string, id: string) {
  return doc(requireDb(), 'families', familyId, sub, id);
}

export async function saveGoal(
  familyId: string,
  existingId: string | null,
  input: {
    title: string;
    area: GoalAreaId;
    targetDate: string;
    estimatedCost: number;
    firstStep: string;
    owner: OwnerRole;
    progress: number;
    status: GoalStatus;
    subtasks: SubtaskItem[];
  },
) {
  const uid = requireUid();
  const cleanSubtasks = input.subtasks
    .filter((s) => s.title.trim())
    .slice(0, 30)
    .map((s) => ({ id: s.id, title: cleanStr(s.title, 100), done: Boolean(s.done) }));
  const common: Record<string, unknown> = {
    title: cleanStr(input.title, 120),
    area: input.area,
    targetDate: cleanStr(input.targetDate, 20),
    estimatedCost: Math.max(0, Math.min(10_000_000, input.estimatedCost)),
    firstStep: cleanStr(input.firstStep, 200),
    owner: input.owner,
    progress: Math.round(Math.max(0, Math.min(100, input.progress))),
    status: input.status,
    subtasks: cleanSubtasks,
    updatedAt: serverTimestamp(),
  };
  if (existingId) {
    await updateDoc(docRef(familyId, 'goals', existingId), common);
  } else {
    await addDoc(subRef(familyId, 'goals'), { ...common, createdByUid: uid, createdAt: serverTimestamp() });
  }
}

export const deleteItem = (familyId: string, sub: string, id: string) =>
  deleteDoc(docRef(familyId, sub, id));

export async function toggleGoalSubtask(familyId: string, goal: Goal, subtaskId: string) {
  const next = goal.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
  const doneCount = next.filter((s) => s.done).length;
  const pct = next.length > 0 ? Math.round((doneCount / next.length) * 100) : goal.progress;
  await updateDoc(docRef(familyId, 'goals', goal.id), {
    subtasks: next,
    progress: pct,
    status: pct >= 100 ? 'COMPLETED' : goal.status === 'COMPLETED' ? 'ACTIVE' : goal.status,
    updatedAt: serverTimestamp(),
  });
}

export async function addReminder(familyId: string, title: string, dueDate: string, owner: OwnerRole) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'reminders'), {
    title: cleanStr(title, 120),
    dueDate: cleanStr(dueDate, 20),
    owner,
    done: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export const toggleReminder = (familyId: string, r: Reminder) =>
  updateDoc(docRef(familyId, 'reminders', r.id), { done: !r.done, updatedAt: serverTimestamp() });

export async function saveFinanceTargets(
  familyId: string,
  exists: boolean,
  data: Omit<FinanceTargets, 'id' | 'year'>,
) {
  const uid = requireUid();
  const payload = {
    year: 2027,
    monthlySaving: Math.max(0, data.monthlySaving),
    yearEndTotal: Math.max(0, data.yearEndTotal),
    emergencyFund: Math.max(0, data.emergencyFund),
    investment: Math.max(0, data.investment),
    debtPayoff: Math.max(0, data.debtPayoff),
    currentSaved: Math.max(0, data.currentSaved),
    currentEmergencyFund: Math.max(0, data.currentEmergencyFund),
    currentInvestment: Math.max(0, data.currentInvestment),
    currentDebtPaid: Math.max(0, data.currentDebtPaid),
    updatedAt: serverTimestamp(),
  };
  if (exists) {
    await updateDoc(docRef(familyId, 'finance_targets', '2027'), payload);
  } else {
    await setDoc(docRef(familyId, 'finance_targets', '2027'), {
      ...payload,
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  }
}

export async function saveMonthlySaving(
  familyId: string,
  yearMonth: string,
  exists: boolean,
  saved: number,
  invested: number,
  debtPaid: number,
  notes: string,
) {
  const uid = requireUid();
  const payload = {
    yearMonth,
    saved: Math.max(0, saved),
    invested: Math.max(0, invested),
    debtPaid: Math.max(0, debtPaid),
    notes: cleanStr(notes, 300),
    updatedAt: serverTimestamp(),
  };
  if (exists) {
    await updateDoc(docRef(familyId, 'monthly_savings', yearMonth), payload);
  } else {
    await setDoc(docRef(familyId, 'monthly_savings', yearMonth), {
      ...payload,
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  }
}

export async function saveBigExpense(
  familyId: string,
  existingId: string | null,
  input: { title: string; month: number; amount: number; category: string; paid: boolean },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 100),
    month: Math.max(1, Math.min(12, Math.round(input.month))),
    amount: Math.max(0, input.amount),
    category: cleanStr(input.category, 60),
    paid: Boolean(input.paid),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'big_expenses', existingId), payload);
  else await addDoc(subRef(familyId, 'big_expenses'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export const toggleBigExpense = (familyId: string, e: BigExpense) =>
  updateDoc(docRef(familyId, 'big_expenses', e.id), { paid: !e.paid, updatedAt: serverTimestamp() });

export async function saveContract(
  familyId: string,
  existingId: string | null,
  input: { title: string; kind: ContractKind; cost: number; billingCycle: BillingCycle; renewalDate: string; notes: string },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 100),
    kind: input.kind,
    cost: Math.max(0, input.cost),
    billingCycle: input.billingCycle,
    renewalDate: cleanStr(input.renewalDate, 20),
    notes: cleanStr(input.notes, 300),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'contracts', existingId), payload);
  else await addDoc(subRef(familyId, 'contracts'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function saveBabyAppointment(
  familyId: string,
  existingId: string | null,
  input: { title: string; kind: AppointmentKind; date: string; notes: string; completed: boolean },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 120),
    kind: input.kind,
    date: cleanStr(input.date, 20),
    notes: cleanStr(input.notes, 300),
    completed: Boolean(input.completed),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'baby_appointments', existingId), payload);
  else await addDoc(subRef(familyId, 'baby_appointments'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export const toggleBabyAppointment = (familyId: string, a: BabyAppointment) =>
  updateDoc(docRef(familyId, 'baby_appointments', a.id), { completed: !a.completed, updatedAt: serverTimestamp() });

export async function addBabyMemory(familyId: string, month: number, year: number, text: string) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'baby_memories'), {
    month: Math.max(1, Math.min(12, Math.round(month))),
    year: Math.max(2026, Math.min(2100, Math.round(year))),
    text: cleanStr(text, 1000),
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function addBabyExpense(familyId: string, title: string, month: number, amount: number) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'baby_expenses'), {
    title: cleanStr(title, 100),
    month: Math.max(1, Math.min(12, Math.round(month))),
    amount: Math.max(0, amount),
    purchased: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export const toggleBabyExpense = (familyId: string, e: BabyExpense) =>
  updateDoc(docRef(familyId, 'baby_expenses', e.id), { purchased: !e.purchased, updatedAt: serverTimestamp() });

export async function saveBabyProfile(
  familyId: string,
  _exists: boolean,
  data: Omit<BabyProfile, 'id'>,
) {
  const uid = requireUid();
  const payload = {
    clothingSize: cleanStr(data.clothingSize, 60),
    diaperSize: cleanStr(data.diaperSize, 60),
    introducedFoods: cleanStr(data.introducedFoods, 1000),
    allergiesNotes: cleanStr(data.allergiesNotes, 500),
    updatedAt: serverTimestamp(),
  };
  const current = docRef(familyId, 'baby_profile', 'current');
  const legacy = docRef(familyId, 'baby_profile', 'main');
  await runTransaction(requireDb(), async (tx) => {
    const currentSnap = await tx.get(current);
    const legacySnap = await tx.get(legacy);
    const target = babyProfileWriteTarget(currentSnap.exists(), legacySnap.exists());
    if (auth?.currentUser?.uid !== uid) throw new Error('Sessão alterada.');
    if (target === 'main') tx.update(legacy, payload);
    else if (currentSnap.exists()) tx.update(current, payload);
    else tx.set(current, { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
  });
}

export async function addBabyChecklistItem(familyId: string, title: string, category: BabyBagCategory) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'baby_checklist'), {
    title: cleanStr(title, 100),
    category,
    packed: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export const toggleBabyChecklistItem = (familyId: string, item: BabyChecklistItem) =>
  updateDoc(docRef(familyId, 'baby_checklist', item.id), { packed: !item.packed, updatedAt: serverTimestamp() });

export async function resetBabyChecklist(familyId: string, items: BabyChecklistItem[]) {
  const packed = items.filter((i) => i.packed);
  if (packed.length === 0) return;
  const batch = writeBatch(requireDb());
  packed.forEach((i) => batch.update(docRef(familyId, 'baby_checklist', i.id), { packed: false, updatedAt: serverTimestamp() }));
  await batch.commit();
}

export async function saveMealDay(familyId: string, dayKey: string, dayIndex: number, exists: boolean, lunch: string, dinner: string) {
  const uid = requireUid();
  const payload = {
    dayIndex,
    lunch: cleanStr(lunch, 120),
    dinner: cleanStr(dinner, 120),
    updatedAt: serverTimestamp(),
  };
  if (exists) await updateDoc(docRef(familyId, 'meals', dayKey), payload);
  else await setDoc(docRef(familyId, 'meals', dayKey), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function addShoppingItem(familyId: string, name: string, quantity: string) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'shopping'), {
    name: cleanStr(name, 100),
    quantity: cleanStr(quantity, 40),
    checked: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export const toggleShoppingItem = (familyId: string, item: ShoppingItem) =>
  updateDoc(docRef(familyId, 'shopping', item.id), { checked: !item.checked, updatedAt: serverTimestamp() });

export async function clearCheckedShopping(familyId: string, items: ShoppingItem[]) {
  const checked = items.filter((i) => i.checked);
  if (checked.length === 0) return;
  const batch = writeBatch(requireDb());
  checked.forEach((i) => batch.delete(docRef(familyId, 'shopping', i.id)));
  await batch.commit();
}

export async function saveHomeTask(
  familyId: string,
  existingId: string | null,
  input: { title: string; frequency: TaskFrequency; owner: OwnerRole; room: string; done: boolean },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 100),
    frequency: input.frequency,
    owner: input.owner,
    room: cleanStr(input.room, 60),
    done: Boolean(input.done),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'home_tasks', existingId), payload);
  else await addDoc(subRef(familyId, 'home_tasks'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export const toggleHomeTask = (familyId: string, t: HomeTask) =>
  updateDoc(docRef(familyId, 'home_tasks', t.id), { done: !t.done, updatedAt: serverTimestamp() });

export async function resetDoneHomeTasks(familyId: string, items: HomeTask[]) {
  const done = items.filter((t) => t.done);
  if (done.length === 0) return;
  const batch = writeBatch(requireDb());
  done.forEach((t) => batch.update(docRef(familyId, 'home_tasks', t.id), { done: false, updatedAt: serverTimestamp() }));
  await batch.commit();
}

export async function saveCoupleDate(
  familyId: string,
  existingId: string | null,
  input: { title: string; kind: CoupleDateKind; date: string; who: string; notes: string },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 120),
    kind: input.kind,
    date: cleanStr(input.date, 20),
    who: cleanStr(input.who, 80),
    notes: cleanStr(input.notes, 300),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'couple_dates', existingId), payload);
  else await addDoc(subRef(familyId, 'couple_dates'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function saveFamilyRecipe(
  familyId: string,
  existingId: string | null,
  input: { title: string; freezable: boolean; ingredients: string[]; notes: string },
) {
  const uid = requireUid();
  const cleanIngs = input.ingredients.map((s) => cleanStr(s, 80)).filter(Boolean).slice(0, 40);
  const payload = {
    title: cleanStr(input.title, 120),
    freezable: Boolean(input.freezable),
    ingredients: cleanIngs,
    notes: cleanStr(input.notes, 500),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'family_recipes', existingId), payload);
  else await addDoc(subRef(familyId, 'family_recipes'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function sendRecipeIngredientsToShopping(familyId: string, recipe: FamilyRecipe) {
  const uid = requireUid();
  const cleanIngs = recipe.ingredients.map((s) => cleanStr(s, 100)).filter(Boolean).slice(0, 30);
  if (cleanIngs.length === 0) return;
  const batch = writeBatch(requireDb());
  cleanIngs.forEach((name) => {
    batch.set(doc(subRef(familyId, 'shopping')), {
      name,
      quantity: '',
      checked: false,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function saveImportantRecord(
  familyId: string,
  existingId: string | null,
  input: { title: string; kind: ImportantRecordKind; phone: string; reference: string; expiryDate: string; notes: string },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 120),
    kind: input.kind,
    phone: cleanStr(input.phone, 40),
    reference: cleanStr(input.reference, 80),
    expiryDate: cleanStr(input.expiryDate, 20),
    notes: cleanStr(input.notes, 300),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'important_records', existingId), payload);
  else await addDoc(subRef(familyId, 'important_records'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function saveMaintenanceItem(
  familyId: string,
  existingId: string | null,
  input: { title: string; kind: MaintenanceKind; dueDate: string; estimatedCost: number; completed: boolean; notes: string },
) {
  const uid = requireUid();
  const payload = {
    title: cleanStr(input.title, 120),
    kind: input.kind,
    dueDate: cleanStr(input.dueDate, 20),
    estimatedCost: Math.max(0, input.estimatedCost),
    completed: Boolean(input.completed),
    notes: cleanStr(input.notes, 300),
    updatedAt: serverTimestamp(),
  };
  if (existingId) await updateDoc(docRef(familyId, 'maintenance_items', existingId), payload);
  else await addDoc(subRef(familyId, 'maintenance_items'), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export const toggleMaintenanceItem = (familyId: string, m: MaintenanceItem) =>
  updateDoc(docRef(familyId, 'maintenance_items', m.id), { completed: !m.completed, updatedAt: serverTimestamp() });

export async function saveMonthlyReview(
  familyId: string,
  yearMonth: string,
  exists: boolean,
  wentWell: string,
  toAdjust: string,
) {
  const uid = requireUid();
  const payload = {
    yearMonth,
    wentWell: cleanStr(wentWell, 1500),
    toAdjust: cleanStr(toAdjust, 1500),
    updatedAt: serverTimestamp(),
  };
  if (exists) await updateDoc(docRef(familyId, 'monthly_reviews', yearMonth), payload);
  else await setDoc(docRef(familyId, 'monthly_reviews', yearMonth), { ...payload, createdByUid: uid, createdAt: serverTimestamp() });
}

export async function saveSuggestion(familyId: string, area: GoalAreaId, title: string, firstStep: string) {
  const uid = requireUid();
  await addDoc(subRef(familyId, 'suggestion_templates'), {
    area,
    title: cleanStr(title, 120),
    firstStep: cleanStr(firstStep, 200),
    hidden: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export type {
  BabyAppointment,
  BabyChecklistItem,
  BabyExpense,
  BabyMemory,
  BabyProfile,
  BigExpense,
  ContractItem,
  CoupleDate,
  FamilyRecipe,
  FinanceTargets,
  Goal,
  HomeTask,
  ImportantRecord,
  MaintenanceItem,
  MealDay,
  MonthlyReview,
  MonthlySaving,
  Reminder,
  ShoppingItem,
  SuggestionTemplate,
};
