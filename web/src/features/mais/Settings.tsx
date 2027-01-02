import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Copy, Download, LogOut } from 'lucide-react';
import { createInvite, revokeInvite, updateFamily, type Invite } from '../../data/family';
import { firebase, signOutAndClear, writesSynced } from '../../data/firebase';
import { useFamily } from '../../data/store';
import { toCsv } from '../../lib/csv';
import { todayIso } from '../../lib/dates';
import { download } from '../../lib/download';
import { toIcs } from '../../lib/ics';
import { clearPin, enablePin, loadPin, verifyPin } from '../../lib/pin';
import { Field } from '../../ui/forms';
import { Button, Dialog, Section } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';
import { calendarEvents } from './calendar';
import { buildReport, reportToRows } from './report';
import { useAllData } from './useAllData';

export function Settings() {
  return (
    <>
      <FamilyCard />
      <InviteCard />
      <PinCard />
      <Section title="Aparência"><p>Tema <strong>Monochrome Dark</strong>, permanente.</p></Section>
      <ExportCard />
      <InstallCard />
      <LogoutCard />
    </>
  );
}

function FamilyCard() {
  const { family, ctx } = useFamily();
  const { run, fail } = useFeedback();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', ownerName: '', partnerName: '', babyName: '' });
  const open = () => { setForm({ name: family.name, ownerName: family.ownerName, partnerName: family.partnerName, babyName: family.babyName }); setEditing(true); };
  const fields = [['name', 'Nome da família', 60], ['ownerName', 'Primeiro membro', 80], ['partnerName', 'Segundo membro', 80], ['babyName', 'Nome ou alcunha da bebé', 60]] as const;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.ownerName.trim()) return fail(new Error('Preenche o nome da família e do primeiro membro.'));
    run(updateFamily(ctx.db, family.id, form), 'Guardado.');
    setEditing(false);
  };

  return (
    <Section title="Família" action={<Button variant="secondary" onClick={open}>Editar</Button>}>
      <p><strong>{family.name}</strong></p>
      <p className="muted">Membros {family.memberUids.length}/2: {[family.ownerName, family.partnerName].filter(Boolean).join(' e ')}</p>
      {family.babyName && <p className="muted">Bebé: {family.babyName}</p>}
      {editing && (
        <Dialog title="Editar família" onClose={() => setEditing(false)}>
          <form onSubmit={submit}>
            {fields.filter(([key]) => key !== 'partnerName' || family.memberUids.length === 2).map(([key, label, max]) => (
              <Field key={key} label={label}>{(id) => <input id={id} maxLength={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}</Field>
            ))}
            <div className="actions">
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancelar</Button>
              <Button type="submit">Guardar</Button>
            </div>
          </form>
        </Dialog>
      )}
    </Section>
  );
}

function InviteCard() {
  const { family, ctx } = useFamily();
  const { run, fail, notify, confirm } = useFeedback();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [busy, setBusy] = useState(false);
  const canInvite = family.memberUids.length < 2 && family.ownerUid === ctx.uid;

  useEffect(() => {
    if (!canInvite) return;
    return onSnapshot(
      query(collection(firebase().db, 'invites'), where('memberUids', 'array-contains', ctx.uid)),
      (snap) => setInvites(snap.docs.map((d) => d.data() as Invite).filter((i) => !i.used && i.familyId === family.id)),
      fail,
    );
  }, [canInvite, ctx.uid, family.id, fail]);

  if (!canInvite) return null;
  const invite = invites[0];
  const generate = async () => {
    setBusy(true);
    try { await createInvite(ctx.db, family, ctx.uid, invites); } catch (error) { fail(error); } finally { setBusy(false); }
  };
  const copy = () => navigator.clipboard.writeText(invite.code).then(() => notify('Código copiado.'), () => fail(new Error('Não foi possível copiar. Seleciona o código.')));
  const revoke = async () => {
    if (await confirm({ title: 'Revogar convite', message: 'O código deixa de funcionar.', action: 'Revogar' })) run(revokeInvite(ctx.db, invite.code), 'Convite revogado.');
  };

  return (
    <Section title="Convite">
      <p className="muted">Código de utilização única para a segunda pessoa.</p>
      {invite ? (
        <>
          <p className="code" data-testid="invite-code">{invite.code}</p>
          <div className="row-actions">
            <Button onClick={copy}><Copy aria-hidden size={18} /> Copiar</Button>
            <Button variant="secondary" onClick={revoke}>Revogar</Button>
          </div>
        </>
      ) : <Button disabled={busy} onClick={generate}>Gerar código</Button>}
    </Section>
  );
}

function PinCard() {
  const { ctx } = useFamily();
  const { notify, fail } = useFeedback();
  const [state, setState] = useState(() => loadPin(ctx.uid));
  const [mode, setMode] = useState<'enable' | 'change' | 'disable' | null>(null);
  const [phone, setPhone] = useState('');
  const [current, setCurrent] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => { setMode(null); setPhone(''); setCurrent(''); setPin(''); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode !== 'enable') {
        const result = await verifyPin(ctx.uid, state.normalizedPhone, current);
        if (!result.ok) throw new Error(result.lockedSeconds ? `Demasiadas tentativas. Espera ${result.lockedSeconds} s.` : 'PIN atual incorreto.');
      }
      if (mode === 'disable') clearPin(ctx.uid);
      else await enablePin(ctx.uid, phone, pin);
      setState(loadPin(ctx.uid));
      notify(mode === 'disable' ? 'Bloqueio desativado.' : 'Bloqueio guardado neste dispositivo.');
      close();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const digits = (set: (v: string) => void) => (e: { target: { value: string } }) => set(e.target.value.replace(/\D/g, '').slice(0, 4));

  return (
    <Section title="Bloqueio por PIN">
      <p>{state.enabled ? 'Ativo neste dispositivo.' : 'Desativado.'}</p>
      <p className="muted">Pede o telemóvel e o PIN ao abrir a app e após 5 minutos em segundo plano. É um bloqueio de ecrã: não cifra os dados do dispositivo.</p>
      <div className="row-actions">
        {state.enabled ? (
          <>
            <Button variant="secondary" onClick={() => setMode('change')}>Alterar</Button>
            <Button variant="secondary" onClick={() => setMode('disable')}>Desativar</Button>
          </>
        ) : <Button onClick={() => setMode('enable')}>Ativar</Button>}
      </div>
      {mode && (
        <Dialog title={mode === 'disable' ? 'Desativar bloqueio' : mode === 'change' ? 'Alterar PIN' : 'Ativar bloqueio'} onClose={close}>
          <form onSubmit={submit}>
            {mode !== 'enable' && <Field label="PIN atual">{(id) => <input id={id} type="password" inputMode="numeric" autoComplete="off" value={current} onChange={digits(setCurrent)} />}</Field>}
            {mode !== 'disable' && (
              <>
                <Field label="Telemóvel (+351)">{(id) => <input id={id} type="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
                <Field label="Novo PIN (4 dígitos)">{(id) => <input id={id} type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={digits(setPin)} />}</Field>
              </>
            )}
            <div className="actions">
              <Button variant="secondary" onClick={close}>Cancelar</Button>
              <Button type="submit" disabled={busy}>Confirmar</Button>
            </div>
          </form>
        </Dialog>
      )}
    </Section>
  );
}

function ExportCard() {
  const { ownerLabel } = useFamily();
  const { data, ready } = useAllData();
  const { notify, fail } = useFeedback();
  const csv = () => {
    download(`machados-2027-${todayIso()}.csv`, toCsv(reportToRows(buildReport(data, ownerLabel))), 'text/csv');
    notify('CSV exportado.');
  };
  const ics = () => {
    const events = calendarEvents(data);
    if (!events.length) return fail(new Error('Não há eventos com data para exportar.'));
    download('machados-calendario.ics', toIcs(events), 'text/calendar');
    notify(`Calendário com ${events.length} evento(s) exportado.`);
  };
  return (
    <Section title="Exportar">
      <p className="muted">O CSV abre no Excel ou no Sheets. O ficheiro .ics junta lembretes e datas ao calendário do telemóvel, que trata dos alertas. Contém os dados da família: guarda-o com cuidado.</p>
      <div className="row-actions">
        <Button variant="secondary" disabled={!ready} onClick={csv}><Download aria-hidden size={18} /> CSV</Button>
        <Button variant="secondary" disabled={!ready} onClick={ics}><Download aria-hidden size={18} /> Calendário .ics</Button>
        <Link className="btn btn-secondary" to="/retrospetiva">Retrospetiva 2027 (PDF)</Link>
      </div>
    </Section>
  );
}

const InstallCard = () => (
  <Section title="Instalar no telemóvel">
    <p><strong>Android (Chrome):</strong> menu ⋮ → “Instalar aplicação” ou “Adicionar ao ecrã principal”.</p>
    <p><strong>iPhone (Safari):</strong> botão Partilhar → “Adicionar ao ecrã principal”.</p>
  </Section>
);

function LogoutCard() {
  const { confirm, fail } = useFeedback();
  const logout = async () => {
    try {
      const synced = await writesSynced();
      const message = synced
        ? 'Os dados guardados neste dispositivo serão apagados.'
        : 'Há alterações por sincronizar que se vão PERDER. Liga-te à internet antes de sair, se quiseres mantê-las.';
      if (await confirm({ title: 'Terminar sessão', message, action: 'Terminar sessão' })) await signOutAndClear();
    } catch (error) {
      fail(error);
    }
  };
  return <Section><Button variant="secondary" onClick={logout}><LogOut aria-hidden size={18} /> Terminar sessão</Button></Section>;
}
