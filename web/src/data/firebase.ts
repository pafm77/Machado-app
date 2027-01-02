import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential, signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence, connectFirestoreEmulator, initializeFirestore, persistentLocalCache,
  persistentMultipleTabManager, terminate, waitForPendingWrites,
} from 'firebase/firestore';

const env = import.meta.env;
const read = (value: string | undefined) => value?.trim() ?? '';

const config = {
  apiKey: read(env.VITE_FIREBASE_API_KEY),
  authDomain: read(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: read(env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: read(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: read(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: read(env.VITE_FIREBASE_APP_ID),
};
const databaseId = read(env.VITE_FIREBASE_DATABASE_ID) || 'ai-studio-android-2a596601-5f01-48b6-bcca-188a072e34fb';

export const missingConfig = (
  [['VITE_FIREBASE_API_KEY', config.apiKey], ['VITE_FIREBASE_AUTH_DOMAIN', config.authDomain],
    ['VITE_FIREBASE_PROJECT_ID', config.projectId], ['VITE_FIREBASE_APP_ID', config.appId]] as const
).filter(([, value]) => !value).map(([name]) => name);

function connect() {
  const app = initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'pt-PT';
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  }, databaseId);
  if (emulated) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8085);
  }
  return { auth, db };
}

// Só em testes: exige projeto "demo-", para nunca apontar emuladores a dados reais (ou o inverso).
const emulated = env.VITE_USE_EMULATORS === 'true' && config.projectId.startsWith('demo-');

const services = missingConfig.length === 0 ? connect() : null;

export function firebase() {
  if (!services) throw new Error('O Firebase não está configurado.');
  return services;
}

export async function signInWithGoogle(): Promise<void> {
  const { auth } = firebase();
  // Build de testes: identidade falsa aceite só pelo emulador (o popup real precisa de apis.google.com).
  // A condição é constante em produção, por isso este bloco não vai no bundle.
  if (import.meta.env.VITE_USE_EMULATORS === 'true' && emulated) {
    const name = localStorage.getItem('e2e_user') ?? 'Teste';
    const claims = { sub: name, name, email: `${name.toLowerCase()}@example.test`, email_verified: true };
    await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify(claims)));
    return;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    throw error;
  }
}

/** true se tudo o que foi escrito já chegou ao servidor (espera no máximo `ms`). */
export function writesSynced(ms = 3000): Promise<boolean> {
  return Promise.race([
    waitForPendingWrites(firebase().db).then(() => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), ms)),
  ]);
}

let leaving = false;
/** true entre o fecho de sessão e a recarga: o login só deve aparecer na página nova. */
export const isSigningOut = () => leaving;

/** Termina a sessão, apaga a cache local e recarrega, para não ficar nada em memória nem no dispositivo. */
export async function signOutAndClear(): Promise<void> {
  const { auth, db } = firebase();
  leaving = true;
  try {
    await signOut(auth);
  } catch (error) {
    leaving = false;
    throw error;
  }
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch {
    // Outro separador aberto mantém a cache; é apagada no próximo fecho de sessão.
  }
  window.location.replace('/');
}
