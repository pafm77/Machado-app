import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { Button, Dialog, HoldButton, IconButton } from './kit';

interface Toast { id: number; text: string; error: boolean }
interface ConfirmOptions { title: string; message: string; action: string }

interface Feedback {
  notify: (text: string) => void;
  fail: (error: unknown) => void;
  /** Lança a escrita sem bloquear o ecrã (offline só é confirmada quando houver rede). */
  run: (work: Promise<unknown>, success?: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const Context = createContext<Feedback | null>(null);

export function errorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (code === 'permission-denied') return 'Sem permissão para esta operação.';
  if (code === 'unavailable' || code === 'auth/network-request-failed') return 'Sem ligação à internet. Tenta de novo.';
  if (code === 'auth/unauthorized-domain') return 'Este domínio não está autorizado no Firebase Authentication.';
  if (code) return 'Não foi possível concluir a operação.';
  return error instanceof Error && error.message ? error.message : 'Ocorreu um erro inesperado.';
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const nextId = useRef(0);

  const dismiss = (id: number) => setToasts((list) => list.filter((t) => t.id !== id));
  const push = useCallback((text: string, error: boolean) => {
    const id = ++nextId.current;
    // Um único aviso de sucesso de cada vez; os erros acumulam até 3.
    setToasts((list) => [...list.filter((t) => t.error).slice(-2), { id, text, error }]);
    setTimeout(() => dismiss(id), error ? 7000 : 3000);
  }, []);

  const value = useMemo<Feedback>(() => {
    const fail = (error: unknown) => push(errorMessage(error), true);
    return {
      notify: (text) => push(text, false),
      fail,
      run: (work, success) => {
        work.catch(fail);
        if (success) push(success, false);
      },
      confirm: (options) => new Promise((resolve) => setPending({ ...options, resolve })),
    };
  }, [push]);

  const answer = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <Context.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={t.error ? 'toast toast-error' : 'toast'} role={t.error ? 'alert' : 'status'}>
            {t.error ? <CircleAlert aria-hidden /> : <CircleCheck aria-hidden />}
            <span>{t.error ? `Erro: ${t.text}` : t.text}</span>
            <IconButton label="Fechar aviso" onClick={() => dismiss(t.id)}><X aria-hidden /></IconButton>
          </div>
        ))}
      </div>
      {pending && (
        <Dialog title={pending.title} onClose={() => answer(false)}>
          <p>{pending.message}</p>
          <div className="actions">
            <Button variant="secondary" onClick={() => answer(false)}>Cancelar</Button>
            <HoldButton onConfirm={() => answer(true)}>{pending.action}</HoldButton>
          </div>
        </Dialog>
      )}
    </Context.Provider>
  );
}

export function useFeedback(): Feedback {
  const value = useContext(Context);
  if (!value) throw new Error('Fora do FeedbackProvider.');
  return value;
}
