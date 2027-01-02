import { matches } from '../../src/lib/search';
import { describe, expect, it } from 'vitest';
import { financeTotals } from '../../src/features/financas/calc';
import { pickBabyProfile } from '../../src/features/bebe/profile';
import { buildHorizon, nextRenewal } from '../../src/features/hoje/horizon';
import { deriveGoal, toggleSubtask } from '../../src/features/objetivos/derive';
import { AREAS } from '../../src/features/objetivos/areas';
import { defaults, parseDoc, validate } from '../../src/data/schema';
import { toCsv } from '../../src/lib/csv';
import { addMonths, parseDate, progress2027, todayIso } from '../../src/lib/dates';
import { toIcs } from '../../src/lib/ics';
import { parseEur } from '../../src/lib/money';
import { clearPin, enablePin, loadPin, normalizePhone, verifyPin } from '../../src/lib/pin';

describe('datas e valores', () => {
  it('lê DD/MM/AAAA e recusa datas inexistentes', () => {
    expect(parseDate('31/12/2027')).toBe('2027-12-31');
    expect(parseDate('29/02/2027')).toBeNull();
    expect(parseDate('2027-01-01')).toBeNull();
  });
  it('usa o fuso de Lisboa (verão: UTC+1)', () => {
    expect(todayIso(new Date('2027-06-30T23:30:00Z'))).toBe('2027-07-01');
  });
  it('progresso de 2027', () => {
    expect(progress2027('2026-12-31').label).toBe('Falta 1 dia para 2027');
    expect(progress2027('2027-07-02').percent).toBe(50);
    expect(progress2027('2028-01-01').percent).toBe(100);
  });
  it('soma meses sem transbordar', () => expect(addMonths('2027-01-31', 1)).toBe('2027-02-28'));
  it('interpreta valores em formato português sem transformar erros em zero', () => {
    expect(parseEur('1.234,56 €')).toBe(1234.56);
    expect(parseEur('1.500')).toBe(1500);
    expect(parseEur('12.5')).toBe(12.5);
    expect(parseEur('')).toBe(0);
    expect(parseEur('abc')).toBeNull();
    expect(parseEur('-5')).toBeNull();
  });
});

describe('PIN local', () => {
  const memory = (): Storage => {
    const map = new Map<string, string>();
    return {
      getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k),
      clear: () => map.clear(), key: () => null, get length() { return map.size; },
    };
  };
  it('normaliza o indicativo', () => expect(normalizePhone('+351 912 345 678')).toBe('912345678'));
  it('nunca guarda o PIN, bloqueia 30 s após 5 falhas e depois aceita o correto', async () => {
    const store = memory();
    let now = 1_000_000;
    await enablePin('u1', '912345678', '4821', store);
    expect(store.getItem('machados_pin_v1_u1')).not.toContain('4821');
    for (let i = 1; i <= 4; i += 1) {
      expect(await verifyPin('u1', '912345678', '0000', store, () => now)).toEqual({ ok: false, lockedSeconds: 0, remaining: 5 - i });
    }
    expect(await verifyPin('u1', '912345678', '0000', store, () => now)).toMatchObject({ ok: false, lockedSeconds: 30 });
    expect(await verifyPin('u1', '912345678', '4821', store, () => now)).toMatchObject({ ok: false });
    now += 30_001;
    expect(await verifyPin('u1', '+351 912 345 678', '4821', store, () => now)).toEqual({ ok: true });
    clearPin('u1', store);
    expect(loadPin('u1', store).enabled).toBe(false);
  });
});

describe('exportações', () => {
  it('CSV com BOM, vírgula decimal, aspas e sem fórmulas', () => {
    const csv = toCsv([['=HYPERLINK("x")', 12.5, 'a;"b"']]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(`"'=HYPERLINK(""x"")";"12,50";"a;""b"""`);
  });
  it('ICS de dia inteiro, com texto escapado e linhas até 75 octetos', () => {
    const ics = toIcs([{ uid: 'a', date: '2027-12-31', title: `Seguro; casa, ${'ção '.repeat(40)}` }]);
    expect(ics).toContain('DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101');
    expect(ics).toContain('SUMMARY:Seguro\\; casa\\,');
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});

describe('regras de negócio', () => {
  it('subtarefas recalculam progresso e estado', () => {
    const goal = { ...defaults.goals, title: 'x', subtasks: [{ id: '1', title: 'a', done: true }, { id: '2', title: 'b', done: false }] };
    expect(deriveGoal(goal).progress).toBe(50);
    const done = toggleSubtask(goal, '2');
    expect(done).toMatchObject({ progress: 100, status: 'COMPLETED' });
    expect(toggleSubtask(done, '2')).toMatchObject({ progress: 50, status: 'ACTIVE' });
  });
  it('soma os registos mensais de 2027 aos saldos de partida', () => {
    const month = { ...defaults.monthly_savings, id: '2027-01', yearMonth: '2027-01', saved: 100.1, invested: 50, debtPaid: 25 };
    const totals = financeTotals({ ...defaults.finance_targets, currentSaved: 200.2 }, [month, { ...month, id: '2026-12', yearMonth: '2026-12' }]);
    expect(totals.goals.map((g) => g.current)).toEqual([300.3, 0, 50, 25]);
  });
  it('avança renovações passadas pelo ciclo', () => {
    expect(nextRenewal('2027-01-31', 'MENSAL', '2027-03-15')).toBe('2027-03-31');
    expect(nextRenewal('2025-05-10', 'ANUAL', '2027-03-15')).toBe('2027-05-10');
  });
  it('horizonte: ordena, assinala atrasos e omite o concluído', () => {
    const events = buildHorizon({
      appointments: [{ ...defaults.baby_appointments, id: 'a', title: 'feita', date: '2027-02-01', completed: true }],
      contracts: [], records: [],
      agenda: [{ ...defaults.couple_dates, id: 'b', title: 'passada', date: '2027-01-01' }, { ...defaults.couple_dates, id: 'c', title: 'jantar', date: '2027-04-01' }],
      maintenance: [{ ...defaults.maintenance_items, id: 'd', title: 'revisão', dueDate: '2027-02-01' }],
    }, '2027-03-01');
    expect(events.map((e) => [e.title, e.overdue])).toEqual([['revisão', true], ['jantar', false]]);
  });
  it('perfil da bebé: "current" (Android) tem prioridade sobre "main" (Web antiga)', () => {
    const main = { ...defaults.baby_profile, id: 'main', diaperSize: '3' };
    expect(pickBabyProfile([main])).toMatchObject({ hasCurrent: false, data: { diaperSize: '3' } });
    expect(pickBabyProfile([main, { ...main, id: 'current', diaperSize: '4' }])).toMatchObject({ hasCurrent: true, data: { diaperSize: '4' } });
  });
  it('leitura tolera campos em falta; escrita remove campos estranhos', () => {
    expect(parseDoc('reminders', 'r', { title: 'x', done: 'sim' })).toMatchObject({ title: 'x', done: false, dueDate: '' });
    expect(validate('shopping', { ...defaults.shopping, name: ' Leite ', extra: 1 } as never)).toEqual({ name: 'Leite', quantity: '', checked: false });
  });
  it('11 áreas numeradas de 01 a 11', () => {
    expect(AREAS.map((a) => a.number)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11']);
  });
});

describe('pesquisa', () => {
  it('ignora maiúsculas e acentos e exige todas as palavras', () => {
    expect(matches('Maçãs Gala 2 kg', 'macas gala')).toBe(true);
    expect(matches('Maçãs Gala', 'macas pera')).toBe(false);
  });
});
