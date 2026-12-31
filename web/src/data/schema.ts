import { z } from 'zod';
import { isIsoDate } from '../lib/dates';
import { MAX_AMOUNT } from '../lib/money';

// A CSP da app não permite eval: desliga a compilação dinâmica do Zod.
z.config({ jitless: true });

/*
 * Fonte única de verdade para os dados. Os limites abaixo são iguais (ou inferiores) aos de
 * firestore.rules, e os nomes dos campos são os mesmos usados pela app Android.
 */

export const OWNERS = ['EU', 'ELA', 'AMBOS'] as const;
export type Owner = (typeof OWNERS)[number];

export const AREA_IDS = [
  'SAUDE', 'AUTOCUIDADO', 'DESENVOLVIMENTO', 'FAMILIA', 'VIDA_A_DOIS', 'AMIZADES',
  'LAZER', 'PROFISSIONAL', 'PROJETOS', 'FINANCAS', 'CASA',
] as const;
export type AreaId = (typeof AREA_IDS)[number];

export const GOAL_STATUS = { ACTIVE: 'Ativo', COMPLETED: 'Concluído', PAUSED: 'Em pausa' } as const;
export const CONTRACT_KINDS = { SEGURO: 'Seguro', CONTRATO: 'Contrato', SUBSCRICAO: 'Subscrição' } as const;
export const BILLING = { MENSAL: 'Mensal', ANUAL: 'Anual' } as const;
export const APPOINTMENT_KINDS = { CONSULTA: 'Consulta', VACINA: 'Vacina' } as const;
export const FREQUENCIES = { SEMANAL: 'Semanal', QUINZENAL: 'Quinzenal', MENSAL: 'Mensal', PONTUAL: 'Pontual' } as const;
export const AGENDA_KINDS = { A_DOIS: 'A dois', FOLGA: 'Folga', FERIAS: 'Férias', APOIO_BEBE: 'Apoio bebé' } as const;
export const BAG = { PASSEIO: 'Passeio', CRECHE: 'Creche', FARMACIA: 'Farmácia' } as const;
export const RECORD_KINDS = { CONTACTO: 'Contacto', DOCUMENTO: 'Documento' } as const;
export const MAINTENANCE_KINDS = { CARRO: 'Carro', CASA: 'Casa', ELETRODOMESTICO: 'Eletrodoméstico' } as const;

const keys = <T extends Record<string, string>>(record: T) => Object.keys(record) as [keyof T & string, ...(keyof T & string)[]];

// Construtores: cada campo valida na escrita e tolera dados em falta/antigos na leitura (ver parseDoc).
const required = (max: number) => z.string().trim().min(1, 'Campo obrigatório.').max(max, `Máximo de ${max} caracteres.`);
const optional = (max: number) => z.string().trim().max(max, `Máximo de ${max} caracteres.`);
const date = z.string().refine((v) => v === '' || isIsoDate(v), 'Data inválida. Usa DD/MM/AAAA.');
const amount = z.number('Valor inválido.').min(0, 'O valor não pode ser negativo.').max(MAX_AMOUNT, 'Valor demasiado alto.');
const month = z.number().int().min(1).max(12);
const owner = z.enum(OWNERS);
const bool = z.boolean();

const subtask = z.object({ id: z.string().max(40), title: required(100), done: bool });
export type Subtask = z.infer<typeof subtask>;

export const schemas = {
  goals: z.object({
    title: required(120), area: z.enum(AREA_IDS), targetDate: date, estimatedCost: amount,
    firstStep: optional(200), owner, progress: z.number().int('Usa um número inteiro.').min(0, 'Entre 0 e 100.').max(100, 'Entre 0 e 100.'),
    status: z.enum(keys(GOAL_STATUS)), subtasks: z.array(subtask).max(30, 'Máximo de 30 subtarefas.'),
  }),
  reminders: z.object({ title: required(120), dueDate: date, owner, done: bool }),
  finance_targets: z.object({
    year: z.number().int(), monthlySaving: amount, yearEndTotal: amount, emergencyFund: amount,
    investment: amount, debtPayoff: amount, currentSaved: amount, currentEmergencyFund: amount,
    currentInvestment: amount, currentDebtPaid: amount,
  }),
  monthly_savings: z.object({
    yearMonth: z.string().regex(/^20[2-9]\d-(0[1-9]|1[0-2])$/), saved: amount, invested: amount,
    debtPaid: amount, notes: optional(300),
  }),
  big_expenses: z.object({ title: required(120), month, amount, category: optional(60), paid: bool }),
  contracts: z.object({
    title: required(120), kind: z.enum(keys(CONTRACT_KINDS)), cost: amount,
    billingCycle: z.enum(keys(BILLING)), renewalDate: date, notes: optional(300),
  }),
  baby_profile: z.object({
    clothingSize: optional(60), diaperSize: optional(60), introducedFoods: optional(1000), allergiesNotes: optional(500),
  }),
  baby_appointments: z.object({
    title: required(120), kind: z.enum(keys(APPOINTMENT_KINDS)), date, notes: optional(300), completed: bool,
  }),
  baby_memories: z.object({ month, year: z.number().int().min(2026).max(2100), text: required(1000) }),
  baby_expenses: z.object({ title: required(120), month, amount, purchased: bool }),
  baby_checklist: z.object({ title: required(120), category: z.enum(keys(BAG)), packed: bool }),
  shopping: z.object({ name: required(120), quantity: optional(40), checked: bool }),
  meals: z.object({ dayIndex: z.number().int().min(0).max(6), lunch: optional(160), dinner: optional(160) }),
  family_recipes: z.object({
    title: required(120), freezable: bool,
    ingredients: z.array(required(80)).max(40, 'Máximo de 40 ingredientes.'), notes: optional(500),
  }),
  home_tasks: z.object({
    title: required(120), frequency: z.enum(keys(FREQUENCIES)), owner, room: optional(60), done: bool,
  }),
  couple_dates: z.object({
    title: required(120), kind: z.enum(keys(AGENDA_KINDS)), date, who: optional(80), notes: optional(300),
  }),
  important_records: z.object({
    title: required(120), kind: z.enum(keys(RECORD_KINDS)), phone: optional(40), reference: optional(80),
    expiryDate: date, notes: optional(300),
  }),
  maintenance_items: z.object({
    title: required(120), kind: z.enum(keys(MAINTENANCE_KINDS)), dueDate: date, estimatedCost: amount,
    completed: bool, notes: optional(300),
  }),
  monthly_reviews: z.object({
    yearMonth: z.string().regex(/^20[2-9]\d-(0[1-9]|1[0-2])$/), wentWell: optional(1500), toAdjust: optional(1500),
  }),
  suggestion_templates: z.object({ area: z.enum(AREA_IDS), title: required(120), firstStep: optional(200), hidden: bool }),
};

export type CollectionName = keyof typeof schemas;
export type Data<N extends CollectionName> = z.infer<(typeof schemas)[N]>;
export type Item<N extends CollectionName> = Data<N> & { id: string };

const emptyGoal: Data<'goals'> = {
  title: '', area: 'SAUDE', targetDate: '', estimatedCost: 0, firstStep: '', owner: 'AMBOS', progress: 0, status: 'ACTIVE', subtasks: [],
};

export const defaults: { [N in CollectionName]: Data<N> } = {
  goals: emptyGoal,
  reminders: { title: '', dueDate: '', owner: 'AMBOS', done: false },
  finance_targets: {
    year: 2027, monthlySaving: 0, yearEndTotal: 0, emergencyFund: 0, investment: 0, debtPayoff: 0,
    currentSaved: 0, currentEmergencyFund: 0, currentInvestment: 0, currentDebtPaid: 0,
  },
  monthly_savings: { yearMonth: '2027-01', saved: 0, invested: 0, debtPaid: 0, notes: '' },
  big_expenses: { title: '', month: 1, amount: 0, category: '', paid: false },
  contracts: { title: '', kind: 'SEGURO', cost: 0, billingCycle: 'MENSAL', renewalDate: '', notes: '' },
  baby_profile: { clothingSize: '', diaperSize: '', introducedFoods: '', allergiesNotes: '' },
  baby_appointments: { title: '', kind: 'CONSULTA', date: '', notes: '', completed: false },
  baby_memories: { month: 1, year: 2027, text: '' },
  baby_expenses: { title: '', month: 1, amount: 0, purchased: false },
  baby_checklist: { title: '', category: 'PASSEIO', packed: false },
  shopping: { name: '', quantity: '', checked: false },
  meals: { dayIndex: 0, lunch: '', dinner: '' },
  family_recipes: { title: '', freezable: false, ingredients: [], notes: '' },
  home_tasks: { title: '', frequency: 'SEMANAL', owner: 'AMBOS', room: '', done: false },
  couple_dates: { title: '', kind: 'A_DOIS', date: '', who: '', notes: '' },
  important_records: { title: '', kind: 'CONTACTO', phone: '', reference: '', expiryDate: '', notes: '' },
  maintenance_items: { title: '', kind: 'CARRO', dueDate: '', estimatedCost: 0, completed: false, notes: '' },
  monthly_reviews: { yearMonth: '2027-01', wentWell: '', toAdjust: '' },
  suggestion_templates: { area: 'SAUDE', title: '', firstStep: '', hidden: false },
};

/** Leitura tolerante: mantém o que existe na base de dados (sem truncar) e preenche o que falta. */
export function parseDoc<N extends CollectionName>(name: N, id: string, raw: Record<string, unknown>): Item<N> {
  const base = defaults[name] as Record<string, unknown>;
  const out: Record<string, unknown> = { id };
  for (const [key, fallback] of Object.entries(base)) {
    const value = raw[key];
    const sameType = Array.isArray(fallback) ? Array.isArray(value) : typeof value === typeof fallback;
    out[key] = sameType ? value : fallback;
  }
  return out as Item<N>;
}

export class ValidationError extends Error {
  constructor(readonly fields: Record<string, string>) {
    super(Object.values(fields)[0] ?? 'Dados inválidos.');
    this.name = 'ValidationError';
  }
}

/** Escrita estrita: só passam os campos do esquema, já aparados e validados. */
export function validate<N extends CollectionName>(name: N, data: Data<N>): Data<N> {
  const result = schemas[name].safeParse(data);
  if (result.success) return result.data as Data<N>;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[String(issue.path[0] ?? '')] ??= issue.message;
  throw new ValidationError(fields);
}
