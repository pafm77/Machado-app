import {
  collection, deleteDoc, doc, getDocFromServer, serverTimestamp, updateDoc, writeBatch, type Firestore,
} from 'firebase/firestore';

export interface Family {
  id: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  partnerUid: string;
  partnerName: string;
  memberUids: string[];
  babyName: string;
}

export interface Invite {
  code: string;
  familyId: string;
  used: boolean;
  createdByUid: string;
}

export interface Member {
  uid: string;
  email: string;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 símbolos: sem enviesamento

export function randomInviteCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

export const normalizeCode = (raw: string): string => raw.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function parseFamily(id: string, raw: Record<string, unknown>): Family {
  const text = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : '');
  return {
    id,
    name: text('name'),
    ownerUid: text('ownerUid'),
    ownerName: text('ownerName'),
    partnerUid: text('partnerUid'),
    partnerName: text('partnerName'),
    memberUids: Array.isArray(raw.memberUids) ? (raw.memberUids as string[]) : [],
    babyName: text('babyName'),
  };
}

function need(value: string, max: number, message: string): string {
  const clean = value.trim().slice(0, max);
  if (!clean) throw new Error(message);
  return clean;
}

function profileWrite(member: Member, displayName: string, familyId: string, exists: boolean) {
  const base = { displayName, familyId, updatedAt: serverTimestamp() };
  if (exists) return base;
  return {
    ...base,
    userId: member.uid,
    createdAt: serverTimestamp(),
    ...(member.email ? { email: member.email.slice(0, 160) } : {}),
  };
}

export async function createFamily(
  db: Firestore, member: Member, input: { familyName: string; myName: string; babyName: string },
): Promise<string> {
  const name = need(input.familyName, 60, 'Indica o nome da família.');
  const ownerName = need(input.myName, 80, 'Indica o teu nome.');
  const babyName = input.babyName.trim().slice(0, 60);
  const userRef = doc(db, 'users', member.uid);
  const user = await getDocFromServer(userRef);
  const familyRef = doc(collection(db, 'families'));
  const batch = writeBatch(db);
  batch.set(familyRef, {
    name, ownerName, ownerUid: member.uid, memberUids: [member.uid],
    ...(babyName ? { babyName } : {}),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  batch.set(userRef, profileWrite(member, ownerName, familyRef.id, user.exists()), { merge: true });
  await batch.commit();
  return familyRef.id;
}

export async function joinFamily(db: Firestore, member: Member, input: { code: string; myName: string }): Promise<string> {
  const code = normalizeCode(input.code);
  if (code.length !== 8) throw new Error('O código tem 8 letras ou números.');
  const myName = need(input.myName, 80, 'Indica o teu nome.');
  const inviteRef = doc(db, 'invites', code);
  const invite = await getDocFromServer(inviteRef);
  if (!invite.exists()) throw new Error('Código de convite não encontrado.');
  const { used, createdByUid, familyId } = invite.data() as Invite;
  if (used) throw new Error('Este código já foi utilizado.');
  if (createdByUid === member.uid) throw new Error('Este código foi criado por ti. Envia-o à outra pessoa.');

  const userRef = doc(db, 'users', member.uid);
  const user = await getDocFromServer(userRef);
  const memberUids = [createdByUid, member.uid];
  const batch = writeBatch(db);
  batch.update(inviteRef, { used: true, usedByUid: member.uid, memberUids, updatedAt: serverTimestamp() });
  batch.update(doc(db, 'families', familyId), {
    memberUids, partnerUid: member.uid, partnerName: myName, lastInviteCode: code, updatedAt: serverTimestamp(),
  });
  batch.set(userRef, profileWrite(member, myName, familyId, user.exists()), { merge: true });
  await batch.commit();
  return familyId;
}

/** Cria um novo convite e revoga, na mesma operação, os que ainda estavam por usar. */
export async function createInvite(db: Firestore, family: Family, uid: string, previous: readonly Invite[]): Promise<string> {
  if (family.ownerUid !== uid) throw new Error('Só quem criou a família pode gerar convites.');
  if (family.memberUids.length >= 2) throw new Error('A família já tem os 2 membros.');
  const code = randomInviteCode();
  const batch = writeBatch(db);
  previous.filter((i) => !i.used).forEach((i) => batch.delete(doc(db, 'invites', i.code)));
  batch.set(doc(db, 'invites', code), {
    code, familyId: family.id, familyName: family.name.slice(0, 60), createdByUid: uid,
    memberUids: [uid], used: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return code;
}

export const revokeInvite = (db: Firestore, code: string) => deleteDoc(doc(db, 'invites', code));

export async function updateFamily(
  db: Firestore, familyId: string,
  input: { name: string; ownerName: string; partnerName: string; babyName: string },
): Promise<void> {
  await updateDoc(doc(db, 'families', familyId), {
    name: need(input.name, 60, 'O nome da família é obrigatório.'),
    ownerName: need(input.ownerName, 80, 'O nome é obrigatório.'),
    ...(input.partnerName.trim() ? { partnerName: input.partnerName.trim().slice(0, 80) } : {}),
    babyName: input.babyName.trim().slice(0, 60),
    updatedAt: serverTimestamp(),
  });
}
