import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { parseFamily, type Family } from '../data/family';
import { firebase } from '../data/firebase';

export type Session =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string }
  | { status: 'no-family'; user: User }
  | { status: 'ready'; user: User; family: Family };

export function useSession(): Session {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [familyId, setFamilyId] = useState<{ uid: string; id: string } | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');
  const uid = user?.uid;

  useEffect(() => onAuthStateChanged(firebase().auth, setUser), []);

  useEffect(() => {
    setError('');
    setFamilyId(null);
    if (!uid) return;
    return onSnapshot(
      doc(firebase().db, 'users', uid), { includeMetadataChanges: true },
      (snap) => {
        // Só avança quando o servidor confirmou a escrita: antes disso as regras ainda recusam a família.
        if (snap.metadata.hasPendingWrites) return;
        const id = (snap.data()?.familyId as string | undefined) ?? '';
        if (!id && snap.metadata.fromCache) {
          if (!navigator.onLine) setError('Sem ligação. Liga-te à internet para entrar pela primeira vez.');
          return;
        }
        setError('');
        setFamilyId({ uid, id });
      },
      () => setError('Não foi possível carregar o teu perfil.'),
    );
  }, [uid]);

  const id = familyId && familyId.uid === uid ? familyId.id : '';
  useEffect(() => {
    setFamily(null);
    if (!id) return;
    return onSnapshot(
      doc(firebase().db, 'families', id),
      (snap) => { if (snap.exists()) setFamily(parseFamily(snap.id, snap.data())); },
      () => setError('Não tens acesso a esta família.'),
    );
  }, [id]);

  if (user === undefined) return { status: 'loading' };
  if (user === null) return { status: 'signed-out' };
  if (error) return { status: 'error', message: error };
  if (!familyId || familyId.uid !== uid) return { status: 'loading' };
  if (!familyId.id) return { status: 'no-family', user };
  if (!family || family.id !== familyId.id) return { status: 'loading' };
  return { status: 'ready', user, family };
}
