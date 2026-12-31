import { collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { validate, type CollectionName, type Data, type Item } from './schema';

/** Contexto de escrita. Não depende do ambiente, para poder ser testado no emulador. */
export interface Ctx {
  db: Firestore;
  familyId: string;
  uid: string;
}

const BATCH_LIMIT = 400;

const col = (ctx: Ctx, name: CollectionName) => collection(ctx.db, 'families', ctx.familyId, name);
const ref = (ctx: Ctx, name: CollectionName, id: string) => doc(ctx.db, 'families', ctx.familyId, name, id);

const creation = (ctx: Ctx) => ({ createdByUid: ctx.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export async function create<N extends CollectionName>(ctx: Ctx, name: N, data: Data<N>, id?: string): Promise<void> {
  const clean = validate(name, data);
  await setDoc(id ? ref(ctx, name, id) : doc(col(ctx, name)), { ...clean, ...creation(ctx) });
}

export async function update<N extends CollectionName>(ctx: Ctx, name: N, id: string, data: Data<N>): Promise<void> {
  const clean = validate(name, data);
  await updateDoc(ref(ctx, name, id), { ...clean, updatedAt: serverTimestamp() });
}

/** Documentos com id fixo (metas, mês, dia da semana): cria ou atualiza conforme já exista. */
export function upsert<N extends CollectionName>(ctx: Ctx, name: N, id: string, data: Data<N>, exists: boolean): Promise<void> {
  return exists ? update(ctx, name, id, data) : create(ctx, name, data, id);
}

/** Altera apenas alguns campos (ex.: marcar como feito), sem reescrever o resto do documento. */
export async function patch<N extends CollectionName>(ctx: Ctx, name: N, id: string, changes: Partial<Data<N>>): Promise<void> {
  await updateDoc(ref(ctx, name, id), { ...changes, updatedAt: serverTimestamp() });
}

export async function remove(ctx: Ctx, name: CollectionName, id: string): Promise<void> {
  await deleteDoc(ref(ctx, name, id));
}

async function inBatches<T>(ctx: Ctx, items: readonly T[], apply: (batch: ReturnType<typeof writeBatch>, item: T) => void) {
  const commits: Promise<void>[] = [];
  for (let i = 0; i < items.length; i += BATCH_LIMIT) {
    const batch = writeBatch(ctx.db);
    items.slice(i, i + BATCH_LIMIT).forEach((item) => apply(batch, item));
    commits.push(batch.commit());
  }
  await Promise.all(commits);
}

export function patchMany<N extends CollectionName>(ctx: Ctx, name: N, items: readonly Item<N>[], changes: Partial<Data<N>>) {
  return inBatches(ctx, items, (batch, item) => batch.update(ref(ctx, name, item.id), { ...changes, updatedAt: serverTimestamp() }));
}

export function removeMany<N extends CollectionName>(ctx: Ctx, name: N, items: readonly Item<N>[]) {
  return inBatches(ctx, items, (batch, item) => batch.delete(ref(ctx, name, item.id)));
}

export async function createMany<N extends CollectionName>(ctx: Ctx, name: N, list: readonly Data<N>[]) {
  const clean = list.map((data) => validate(name, data));
  await inBatches(ctx, clean, (batch, data) => batch.set(doc(col(ctx, name)), { ...data, ...creation(ctx) }));
}
