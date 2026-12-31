import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarDateSpan, calendarText, foldCalendarLine } from '../src/lib/exportFormat.ts';

test('calendar spans reject impossible dates and handle year and leap-day boundaries', () => {
  assert.equal(calendarDateSpan('2027-02-29'), null);
  assert.equal(calendarDateSpan('2027-04-31'), null);
  assert.equal(calendarDateSpan('31/12/2027'), null);
  assert.deepEqual(calendarDateSpan('2027-12-31'), { start: '20271231', end: '20280101' });
  assert.deepEqual(calendarDateSpan('2028-02-29'), { start: '20280229', end: '20280301' });
});

test('calendar text preserves accented characters and normalizes line breaks', () => {
  assert.equal(calendarText('Família, João;\r\nOlá'), 'Família\\, João\\;\\nOlá');
});

test('calendar line wrapping preserves UTF-8 and fits 75 bytes per line', () => {
  const original = 'SUMMARY:' + 'Olá, bebé 😊 '.repeat(30);
  const folded = foldCalendarLine(original);
  assert.ok(folded.includes('\r\n '));
  for (const line of folded.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), original);
});

// Exercise the actual exported file with a synthetic browser download.
// Vite's locked esbuild dependency resolves the same TS imports as the app.
test('CSV includes previously omitted modules and ICS reports actual exported count', async () => {
  const { build } = await import('esbuild');
  const bundled = await build({ entryPoints: ['src/lib/exports.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
  const { exportCsv, exportIcs } = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  let file;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const originalDocument = globalThis.document;
  try {
    URL.createObjectURL = (blob) => { file = blob; return 'blob:synthetic'; };
    URL.revokeObjectURL = () => {};
    globalThis.document = { createElement: () => ({ click() {} }), body: { appendChild() {}, removeChild() {} } };
    const shared = { familyName: 'Família fictícia', goals: [], reminders: [], contracts: [], babyAppointments: [],
      coupleDates: [], importantRecords: [], maintenanceItems: [] };
    exportCsv({ ...shared, monthlySavings: [], bigExpenses: [], babyMemories: [], babyExpenses: [],
      homeTasks: [], reviews: [], financeTargets: null, babyProfile: { id: 'current', clothingSize: 'Tamanho X' },
      babyChecklist: [{ id: 'one', title: 'Mala de teste', packed: false }],
      meals: [{ id: 'SEG', dayIndex: 0, lunch: 'Sopa fictícia', dinner: 'Arroz fictício' }],
      recipes: [{ id: 'r', title: 'Receita teste', ingredients: ['Ingrediente teste'] }],
      shopping: [{ id: 's', name: 'Compra teste' }],
      suggestions: [{ id: 'g', title: 'Sugestão teste', area: 'CASA' }] });
    const csv = await file.text();
    for (const text of ['Tamanho X', 'Mala de teste', 'Sopa fictícia', 'Arroz fictício', 'Receita teste', 'Compra teste', 'Sugestão teste']) assert.ok(csv.includes(text));
    file = undefined;
    assert.equal(exportIcs({ ...shared, reminders: [{ id: 'a', title: 'Inválido', dueDate: '2027-02-29', done: false }] }), 0);
    assert.equal(file, undefined);
    assert.equal(exportIcs({ ...shared, reminders: [
      { id: 'a', title: 'Inválido', dueDate: '2027-02-29', done: false },
      { id: 'b', title: 'Válido', dueDate: '2027-12-31', done: false },
    ] }), 1);
    const ics = await file.text();
    assert.match(ics, /DTSTAMP:\d{8}T\d{6}Z/);
    assert.match(ics, /DTEND;VALUE=DATE:20280101/);
    assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 1);
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});
