import { collection, onSnapshot } from 'firebase/firestore';
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { firebase } from './firebase';
import type { Family } from './family';
import type { Ctx } from './repo';
import { parseDoc, type CollectionName, type Item, type Owner } from './schema';

export interface Snapshot<N extends CollectionName> {
  items: Item<N>[];
  loading: boolean;
  error: string;
}

interface Entry {
  value: Snapshot<CollectionName>;
  listeners: Set<() => void>;
  stop: () => void;
  idle?: ReturnType<typeof setTimeout>;
}

// Uma única subscrição Firestore por coleção, partilhada por todos os componentes que a usam.
const entries = new Map<string, Entry>();
const LOADING: Snapshot<CollectionName> = { items: [], loading: true, error: '' };

function subscribe(familyId: string, name: CollectionName, listener: () => void): () => void {
  const key = `${familyId}/${name}`;
  let entry = entries.get(key);
  if (!entry) {
    const created: Entry = { value: LOADING, listeners: new Set(), stop: () => {} };
    entries.set(key, created);
    const emit = (value: Snapshot<CollectionName>) => {
      created.value = value;
      created.listeners.forEach((l) => l());
    };
    let signature = '';
    created.stop = onSnapshot(
      collection(firebase().db, 'families', familyId, name),
      { includeMetadataChanges: true },
      (snap) => {
        // Uma cache vazia não prova que não há dados: espera pelo servidor, se houver rede.
        const loading = snap.empty && snap.metadata.fromCache && navigator.onLine;
        const next = `${loading}:${JSON.stringify(snap.docs.map((d) => [d.id, d.data()]))}`;
        if (next === signature) return; // mudaram só metadados
        signature = next;
        emit({ items: snap.docs.map((d) => parseDoc(name, d.id, d.data())), loading, error: '' });
      },
      () => {
        emit({ items: [], loading: false, error: 'Não foi possível carregar estes dados.' });
        entries.delete(key);
      },
    );
    entry = created;
  }
  const current = entry;
  clearTimeout(current.idle);
  current.listeners.add(listener);
  return () => {
    current.listeners.delete(listener);
    if (current.listeners.size > 0) return;
    // Mantém a subscrição durante um minuto, para mudar de separador sem voltar a carregar.
    current.idle = setTimeout(() => {
      current.stop();
      if (entries.get(key) === current) entries.delete(key);
    }, 60_000);
  };
}

export interface FamilyContextValue {
  family: Family;
  ctx: Ctx;
  ownerLabel: (owner: Owner) => string;
  ownerOptions: [Owner, string][];
}

export const FamilyContext = createContext<FamilyContextValue | null>(null);

export function useFamily(): FamilyContextValue {
  const value = useContext(FamilyContext);
  if (!value) throw new Error('Fora do contexto da família.');
  return value;
}

export function familyValue(family: Family, uid: string): FamilyContextValue {
  // Os dados guardam EU/ELA (compatível com Android): EU = quem criou a família, ELA = segundo membro.
  const names: Record<Owner, string> = { EU: family.ownerName || 'Eu', ELA: family.partnerName || 'Ela', AMBOS: 'Ambos' };
  return {
    family,
    ctx: { db: firebase().db, familyId: family.id, uid },
    ownerLabel: (owner) => names[owner],
    ownerOptions: [['EU', names.EU], ['ELA', names.ELA], ['AMBOS', names.AMBOS]],
  };
}

export function useCollection<N extends CollectionName>(name: N): Snapshot<N> {
  const { family } = useFamily();
  const sub = useCallback((listener: () => void) => subscribe(family.id, name, listener), [family.id, name]);
  const snapshot = useSyncExternalStore(sub, () => entries.get(`${family.id}/${name}`)?.value ?? LOADING);
  return useMemo(() => snapshot as unknown as Snapshot<N>, [snapshot]);
}
