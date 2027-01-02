import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SHOTS = process.env.SHOTS_DIR;
const shot = async (page: Page, name: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };

async function login(page: Page, name: string) {
  await page.goto('/');
  await shot(page, 'login');
  await page.evaluate((user) => localStorage.setItem('e2e_user', user), name);
  await page.getByRole('button', { name: 'Entrar com Google', exact: true }).click();
}

const dialog = (page: Page) => page.getByRole('dialog').last();
const save = async (page: Page) => {
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Separadores' }).getByRole('link', { name }).click();
const section = async (page: Page, name: string) => {
  await tab(page, 'Mais');
  await page.getByRole('link', { name }).click();
};
const add = async (page: Page, noun: string, fields: Record<string, string>) => {
  await page.getByRole('button', { name: `Adicionar ${noun}`, exact: true }).click();
  for (const [label, value] of Object.entries(fields)) await dialog(page).getByLabel(label, { exact: true }).fill(value);
  await save(page);
};

test('percurso completo com os dois membros', async ({ page, browser }) => {
  const errors: string[] = [];
  const watch = (p: Page) => {
    p.on('pageerror', (e) => { errors.push(`EXCEÇÃO: ${e.message}`); });
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  };
  watch(page);

  await test.step('criar família', async () => {
    await login(page, 'Pedro');
    await page.getByLabel('Nome da família').fill('Família Teste');
    await page.getByLabel(/alcunha da bebé/i).fill('Bia');
    await page.getByRole('button', { name: 'Criar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible();
  });

  await test.step('lembretes e adição rápida', async () => {
    await add(page, 'lembrete', { Lembrete: 'Pagar creche', 'Data (opcional)': '15/01/2027' });
    await expect(page.getByText('15/01/2027 · Pedro').or(page.getByText('15/01/2027 · Ambos')).first()).toBeVisible();
    await page.getByRole('button', { name: 'Concluir: Pagar creche' }).or(page.getByRole('checkbox', { name: 'Concluir: Pagar creche' })).click();
    await expect(page.getByRole('checkbox', { name: 'Concluir: Pagar creche' })).toBeChecked();
    for (const [kind, label, value] of [
      ['Item de compras', 'Artigo', 'Leite'], ['Memória da bebé', 'Memória ou marco', 'Primeiro sorriso'], ['Grande despesa', 'Descrição', 'Férias'],
    ]) {
      await page.getByRole('button', { name: 'Adição rápida' }).click();
      await dialog(page).getByRole('button', { name: kind }).click();
      await dialog(page).getByLabel(label, { exact: true }).fill(value);
      await save(page);
    }
    await page.getByRole('button', { name: 'Adição rápida' }).click();
    await dialog(page).getByRole('button', { name: 'Lembrete' }).click();
    await dialog(page).getByLabel('Lembrete').fill('Inválido');
    await dialog(page).getByLabel('Data (opcional)').fill('31/02/2027');
    await dialog(page).getByRole('button', { name: 'Guardar' }).click();
    await expect(dialog(page).getByText('Data inválida. Usa DD/MM/AAAA.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  });

  await test.step('objetivo com subtarefas', async () => {
    await tab(page, 'Objetivos');
    await shot(page, 'objetivos');
    await page.getByRole('link', { name: /Saúde física/ }).click();
    await page.getByRole('button', { name: 'Que hábitos alimentares quero melhorar?' }).click();
    for (const title of ['Plano', 'Compras']) {
      await dialog(page).getByLabel('Nova subtarefa').fill(title);
      await dialog(page).getByRole('button', { name: 'Juntar' }).click();
    }
    await save(page);
    await page.getByRole('checkbox', { name: 'Concluir subtarefa: Plano' }).click();
    await expect(page.getByText(/50% · Ambos/)).toBeVisible();
    await add(page, 'sugestão', { Sugestão: 'Caminhar aos domingos' });
    await shot(page, 'area');
  });

  await test.step('finanças', async () => {
    await tab(page, 'Finanças');
    await page.getByRole('button', { name: 'Editar metas' }).click();
    await dialog(page).getByLabel('Poupança mensal alvo (€)').fill('300');
    await dialog(page).getByLabel('Meta final de 2027 (€)').fill('3.600,00');
    await save(page);
    await page.getByRole('button', { name: 'Mensal' }).click();
    await page.getByRole('button', { name: 'Editar Janeiro' }).click();
    await dialog(page).getByLabel('Poupado (€)').fill('350,50');
    await save(page);
    await expect(page.getByText(/Poupado\s350,50/)).toBeVisible();
    await shot(page, 'mensal');
    await page.getByRole('button', { name: 'Metas' }).click();
    await expect(page.getByText(/350,50\s€ de 3600,00\s€/)).toBeVisible();
    await page.getByRole('button', { name: 'Contratos' }).click();
    await add(page, 'contrato', { Nome: 'Seguro auto', 'Valor (€)': '25', 'Próxima renovação (opcional)': '01/03/2027' });
    await expect(page.getByText(/anualizado\s+300,00\s€/)).toBeVisible();
  });

  await test.step('bebé', async () => {
    await tab(page, 'Bebé');
    await expect(page.getByRole('heading', { name: 'Bia' })).toBeVisible();
    await page.getByRole('button', { name: 'Editar perfil' }).click();
    await dialog(page).getByLabel('Tamanho de fralda').fill('3');
    await save(page);
    await page.getByRole('button', { name: 'Saúde' }).click();
    await add(page, 'registo', { Descrição: 'Consulta dos 4 meses', 'Data (opcional)': '10/02/2027' });
    await page.getByRole('button', { name: 'Memórias' }).click();
    await expect(page.getByText('Primeiro sorriso')).toBeVisible();
    await page.getByRole('button', { name: 'Despesas' }).click();
    await add(page, 'despesa', { Artigo: 'Cadeira', 'Valor previsto (€)': '90' });
    await page.getByRole('button', { name: 'Mala' }).click();
    await add(page, 'artigo', { Artigo: 'Fraldas' });
    await shot(page, 'bebe');
    await page.getByRole('checkbox', { name: 'Pronto: Fraldas' }).click();
    await page.getByRole('button', { name: 'Reiniciar lista' }).click();
    await expect(page.getByRole('checkbox', { name: 'Pronto: Fraldas' })).not.toBeChecked();
  });

  await test.step('mais: listas, receitas e revisão', async () => {
    await tab(page, 'Mais');
    await shot(page, 'mais');
    await page.getByRole('button', { name: 'Adição rápida' }).click();
    await shot(page, 'rapida');
    await dialog(page).getByRole('button', { name: 'Fechar' }).click();
    await section(page, 'Receitas da família');
    await add(page, 'receita', { Receita: 'Sopa', 'Ingredientes (um por linha)': 'Cenoura\nBatata' });
    await page.getByRole('button', { name: 'Enviar ingredientes para Compras: Sopa' }).click();
    await page.getByRole('button', { name: 'Agendar na Ementa: Sopa' }).click();
    await dialog(page).getByRole('button', { name: 'Agendar' }).click();
    await section(page, 'Ementa semanal');
    await expect(page.getByText('Jantar: Sopa')).toBeVisible();
    await section(page, 'Lista de compras');
    await expect(page.getByText('Cenoura')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Riscar: Leite' }).click();
    await page.getByRole('button', { name: 'Limpar comprados' }).click();
    await dialog(page).getByRole('button', { name: 'Limpar' }).click({ delay: 1000 });
    await expect(page.getByText('Leite')).toHaveCount(0);
    for (const artigo of ['Pão', 'Arroz', 'Maçãs', 'Iogurtes']) await add(page, 'artigo', { Artigo: artigo });
    await page.getByRole('button', { name: 'Pesquisar: Compras' }).click();
    await page.getByRole('searchbox').fill('macas');
    await expect(page.getByText('Maçãs')).toBeVisible();
    await expect(page.getByText('Arroz')).toHaveCount(0);
    await shot(page, 'pesquisa');
    await page.getByRole('button', { name: 'Fechar pesquisa' }).click();
    await expect(page.getByText('Arroz')).toBeVisible();
    await section(page, 'Tarefas da casa');
    await add(page, 'tarefa', { Tarefa: 'Aspirar' });
    await page.getByRole('checkbox', { name: 'Concluir: Aspirar' }).click();
    await page.getByRole('button', { name: 'Reiniciar concluídas' }).click();
    await section(page, 'Agenda e rede de apoio');
    await add(page, 'marcação', { Título: 'Jantar a dois', 'Data (opcional)': '14/02/2027' });
    await section(page, 'Contactos e documentos');
    await add(page, 'registo', { Nome: 'Pediatra', Telefone: '+351 210 000 000' });
    await expect(page.getByRole('link', { name: 'Ligar a Pediatra' })).toHaveAttribute('href', 'tel:+351210000000');
    await section(page, 'Manutenção carro e casa');
    await add(page, 'manutenção', { Descrição: 'Revisão do carro', 'Custo estimado (€)': '150' });
    await section(page, 'Revisão mensal');
    await page.getByRole('button', { name: 'Editar revisão' }).click();
    await dialog(page).getByLabel('O que correu bem?').fill('Dormimos melhor');
    await save(page);
    await expect(page.getByText('Dormimos melhor')).toBeVisible();
    await shot(page, 'revisao');
  });

  let code = '';
  await test.step('convite e segundo membro em tempo real', async () => {
    await section(page, 'Definições e exportações');
    await page.getByRole('button', { name: 'Gerar código' }).click();
    code = (await page.getByTestId('invite-code').innerText()).trim();
    expect(code).toMatch(/^[A-Z0-9]{8}$/);
    await shot(page, 'definicoes');

    const second = await browser.newContext();
    const ana = await second.newPage();
    watch(ana);
    await login(ana, 'Ana');
    await ana.getByRole('button', { name: 'Tenho um código' }).click();
    await ana.getByLabel(/Código de convite/).fill(code.toLowerCase());
    await ana.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(ana.getByRole('heading', { name: 'Hoje' })).toBeVisible();
    await expect(ana.getByText('Pagar creche')).toBeVisible();
    await expect(page.getByText('Membros 2/2: Pedro e Ana')).toBeVisible();
    await tab(page, 'Hoje');
    await add(ana, 'lembrete', { Lembrete: 'Escrito pela Ana' });
    await expect(page.getByText('Escrito pela Ana')).toBeVisible();
    await shot(page, 'hoje');
    await second.close();
  });

  await test.step('exportações', async () => {
    await section(page, 'Definições e exportações');
    for (const [button, expected] of [['CSV', 'Seguro auto'], ['Calendário .ics', 'BEGIN:VCALENDAR']]) {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: button }).click();
      expect(readFileSync((await (await download).path()), 'utf8')).toContain(expected);
    }
    await page.getByRole('link', { name: 'Retrospetiva 2027 (PDF)' }).click();
    await expect(page.getByRole('heading', { name: 'Retrospetiva 2027' })).toBeVisible();
    await expect(page.getByText('Dormimos melhor', { exact: false })).toBeVisible();
    if (SHOTS) await page.pdf({ path: `${SHOTS}/retrospetiva.pdf`, printBackground: true, preferCSSPageSize: true });
    await page.getByRole('link', { name: 'Voltar' }).click();
  });

  await test.step('offline: abre sem rede, mostra os dados e sincroniza depois', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await tab(page, 'Hoje');
    await expect(page.getByText('Pagar creche')).toBeVisible();
    await page.context().setOffline(true);
    await page.reload();
    await expect(page.getByText('Sem ligação. As alterações')).toBeVisible();
    await expect(page.getByText('Pagar creche')).toBeVisible();
    await add(page, 'lembrete', { Lembrete: 'Criado sem rede' });
    await expect(page.getByText('Criado sem rede')).toBeVisible();
    await page.context().setOffline(false);
    await page.reload();
    await expect(page.getByText('Criado sem rede')).toBeVisible();
    await expect(page.getByText('A carregar…')).toHaveCount(0);
    await section(page, 'Definições e exportações');
  });

  await test.step('PIN: ativar, bloquear ao reabrir e desbloquear', async () => {
    await page.getByRole('button', { name: 'Ativar' }).click();
    await dialog(page).getByLabel('Telemóvel (+351)').fill('912 345 678');
    await dialog(page).getByLabel('Novo PIN (4 dígitos)').fill('2580');
    await dialog(page).getByRole('button', { name: 'Confirmar' }).click();
    await expect(page.getByText('Ativo neste dispositivo.')).toBeVisible();
    await page.reload();
    await page.getByLabel('Telemóvel (+351)').fill('912345678');
    await page.getByLabel('PIN de 4 dígitos').fill('1111');
    await page.getByRole('button', { name: 'Desbloquear' }).click();
    await expect(page.getByText(/Restam 4 tentativa/)).toBeVisible();
    await page.getByLabel('PIN de 4 dígitos').fill('2580');
    await shot(page, 'pin');
    await page.getByRole('button', { name: 'Desbloquear' }).click();
    await expect(page.getByRole('heading', { name: 'Definições e exportações' })).toBeVisible();
  });

  await test.step('PIN: bloqueia após 5 minutos em segundo plano; "Esqueci o PIN" exige novo login', async () => {
    await page.evaluate(() => {
      let state = 'hidden';
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      document.dispatchEvent(new Event('visibilitychange'));
      const real = Date.now.bind(Date);
      Date.now = () => real() + 5 * 60_000 + 1000;
      state = 'visible';
      document.dispatchEvent(new Event('visibilitychange'));
      Date.now = real;
    });
    await expect(page.getByRole('heading', { name: 'Desbloquear' })).toBeVisible();
    await page.getByRole('button', { name: /Esqueci o PIN/ }).click();
    await expect(page.getByRole('button', { name: 'Entrar com Google', exact: true })).toBeVisible();
    await page.evaluate(() => localStorage.setItem('e2e_user', 'Pedro'));
    await page.getByRole('button', { name: 'Entrar com Google', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Definições e exportações' }).or(page.getByRole('heading', { name: 'Hoje' }))).toBeVisible();
  });

  await test.step('tamanhos de toque, desktop e terminar sessão', async () => {
    const small = await page.locator('button:visible, a.btn:visible, nav a:visible').evaluateAll((els) =>
      els.map((e) => ({ t: e.getAttribute('aria-label') ?? e.textContent, r: e.getBoundingClientRect() }))
        .filter((x) => x.r.width < 47.5 || x.r.height < 47.5).map((x) => x.t));
    expect(small).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 800 });
    await tab(page, 'Hoje');
    await shot(page, 'desktop');
    await page.setViewportSize({ width: 360, height: 760 });
    for (const name of ['Hoje', 'Objetivos', 'Finanças', 'Bebé', 'Mais']) {
      await tab(page, name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), name).toBeLessThanOrEqual(0);
    }
    await section(page, 'Definições e exportações');
    await page.getByRole('button', { name: 'Terminar sessão' }).click();
    await dialog(page).getByRole('button', { name: 'Terminar sessão' }).click({ delay: 1000 });
    await expect(page.getByRole('button', { name: 'Entrar com Google', exact: true })).toBeVisible();
  });

  // Falhas de rede são esperadas (passo offline; hosts externos). Exceções e violações de CSP não.
  expect(errors.filter((e) => /EXCEÇÃO|Content Security Policy|unsafe-eval/i.test(e))).toEqual([]);
});
