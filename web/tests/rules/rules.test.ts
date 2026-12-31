import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setLogLevel, type Firestore } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createFamily, createInvite, joinFamily, parseFamily, revokeInvite, updateFamily, type Family } from '../../src/data/family';
import { create, createMany, patch, patchMany, remove, removeMany, update, type Ctx } from '../../src/data/repo';
import { schemas, type CollectionName, type Data } from '../../src/data/schema';

setLogLevel('silent');
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-machados',
    firestore: { rules: readFileSync('../firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const dbOf = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const member = (uid: string) => ({ uid, email: `${uid}@example.test` });

async function family(db: Firestore, id: string): Promise<Family> {
  return parseFamily(id, (await getDoc(doc(db, 'families', id))).data()!);
}

async function couple() {
  const alice = dbOf('alice'), bob = dbOf('bob');
  const id = await createFamily(alice, member('alice'), { familyName: 'Teste', myName: 'A', babyName: 'B' });
  const code = await createInvite(alice, await family(alice, id), 'alice', []);
  await joinFamily(bob, member('bob'), { code, myName: 'C' });
  return { id, code, alice: { db: alice, familyId: id, uid: 'alice' } as Ctx, bob: { db: bob, familyId: id, uid: 'bob' } as Ctx };
}

/** Constrói um documento com todos os textos, listas e números no máximo que o esquema permite. */
function biggest(schema: z.ZodType, key = ''): unknown {
  if (schema instanceof z.ZodObject) {
    return Object.fromEntries(Object.entries(schema.shape).map(([k, v]) => [k, biggest(v as z.ZodType, k)]));
  }
  if (schema instanceof z.ZodArray) {
    const max = (schema.def.checks?.[0] as unknown as { _zod: { def: { maximum: number } } })._zod.def.maximum;
    return Array.from({ length: max }, () => biggest(schema.element as z.ZodType, key));
  }
  if (schema instanceof z.ZodEnum) return schema.options[schema.options.length - 1];
  if (schema instanceof z.ZodBoolean) return true;
  if (schema instanceof z.ZodNumber) return schema.maxValue !== null && Number.isFinite(schema.maxValue) && schema.maxValue < 1e9 ? schema.maxValue : 2027;
  if (key === 'yearMonth') return '2027-12';
  if (schema.safeParse('2027-12-31').success === false) return '2027-12';
  if (schema.safeParse('não é data').success === false) return '2027-12-31';
  const max = (schema as z.ZodString).maxLength!;
  return 'ç'.repeat(max);
}

const FIXED_IDS: Partial<Record<CollectionName, string>> = {
  finance_targets: '2027', monthly_savings: '2027-12', monthly_reviews: '2027-12', meals: 'DOM', baby_profile: 'current',
};

describe('todas as coleções, com o código de escrita da app', () => {
  it.each(Object.keys(schemas) as CollectionName[])('%s: os 2 membros escrevem no limite; um estranho não', async (name) => {
    const { alice, bob, id } = await couple();
    const data = biggest(schemas[name]) as Data<typeof name>;
    const docId = FIXED_IDS[name] ?? 'x1';

    await assertSucceeds(create(alice, name, data, docId));
    await assertSucceeds(update(bob, name, docId, data));
    await assertSucceeds(getDocs(collection(bob.db, 'families', id, name)));

    const eve: Ctx = { db: dbOf('eve'), familyId: id, uid: 'eve' };
    await assertFails(getDocs(collection(eve.db, 'families', id, name)));
    await assertFails(update(eve, name, docId, data));
    await assertFails(create(eve, name, data, FIXED_IDS[name] ? docId : 'x2'));
    await assertFails(remove(eve, name, docId));
    await assertSucceeds(remove(bob, name, docId));
  });

  it('operações parciais e em lote', async () => {
    const { alice, bob } = await couple();
    const item = { name: 'Leite', quantity: '', checked: false };
    await assertSucceeds(createMany(alice, 'shopping', [item, item]));
    const list = (await getDocs(collection(bob.db, 'families', bob.familyId, 'shopping'))).docs.map((d) => ({ ...item, id: d.id }));
    await assertSucceeds(patch(bob, 'shopping', list[0].id, { checked: true }));
    await assertSucceeds(patchMany(bob, 'shopping', list, { checked: false }));
    await assertSucceeds(removeMany(alice, 'shopping', list));
  });
});

describe('famílias privadas', () => {
  it('convite de utilização única: entra a segunda pessoa e mais ninguém', async () => {
    const { id, code, alice } = await couple();
    expect((await family(alice.db, id)).memberUids).toEqual(['alice', 'bob']);
    await expect(joinFamily(dbOf('carol'), member('carol'), { code, myName: 'D' })).rejects.toThrow('já foi utilizado');
    await assertFails(getDoc(doc(dbOf('carol'), 'families', id)));
  });

  it('um convite novo revoga o anterior, e o revogado não funciona', async () => {
    const alice = dbOf('alice');
    const id = await createFamily(alice, member('alice'), { familyName: 'T', myName: 'A', babyName: '' });
    const first = await createInvite(alice, await family(alice, id), 'alice', []);
    const second = await createInvite(alice, await family(alice, id), 'alice', [{ code: first, familyId: id, used: false, createdByUid: 'alice' }]);
    await expect(joinFamily(dbOf('bob'), member('bob'), { code: first, myName: 'B' })).rejects.toThrow('não encontrado');
    await assertSucceeds(revokeInvite(alice, second));
  });

  it('os membros atualizam os nomes; um estranho não', async () => {
    const { id, bob } = await couple();
    const names = { name: 'Nova', ownerName: 'A', partnerName: 'C', babyName: '' };
    await assertSucceeds(updateFamily(bob.db, id, names));
    await assertFails(updateFamily(dbOf('eve'), id, names));
  });
});
