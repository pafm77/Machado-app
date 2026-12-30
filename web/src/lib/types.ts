export type OwnerRole = 'EU' | 'ELA' | 'AMBOS';
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED';
export type GoalAreaId =
  | 'SAUDE'
  | 'AUTOCUIDADO'
  | 'DESENVOLVIMENTO'
  | 'FAMILIA'
  | 'VIDA_A_DOIS'
  | 'AMIZADES'
  | 'LAZER'
  | 'PROFISSIONAL'
  | 'PROJETOS'
  | 'FINANCAS'
  | 'CASA';

export type ContractKind = 'SEGURO' | 'CONTRATO' | 'SUBSCRICAO';
export type BillingCycle = 'MENSAL' | 'ANUAL';
export type AppointmentKind = 'CONSULTA' | 'VACINA';
export type TaskFrequency = 'SEMANAL' | 'QUINZENAL' | 'MENSAL' | 'PONTUAL';
export type CoupleDateKind = 'FOLGA' | 'FERIAS' | 'APOIO_BEBE' | 'A_DOIS';
export type BabyBagCategory = 'PASSEIO' | 'CRECHE' | 'FARMACIA';
export type ImportantRecordKind = 'CONTACTO' | 'DOCUMENTO';
export type MaintenanceKind = 'CARRO' | 'CASA' | 'ELETRODOMESTICO';

export const OWNER_LABELS: Record<OwnerRole, string> = {
  EU: 'Eu',
  ELA: 'Ela',
  AMBOS: 'Ambos',
};

export const STATUS_LABELS: Record<GoalStatus, string> = {
  ACTIVE: 'Ativo',
  COMPLETED: 'Concluído',
  PAUSED: 'Em pausa',
};

export const CONTRACT_LABELS: Record<ContractKind, string> = {
  SEGURO: 'Seguro',
  CONTRATO: 'Contrato',
  SUBSCRICAO: 'Subscrição',
};

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  MENSAL: 'Mensal',
  ANUAL: 'Anual',
};

export const APPT_LABELS: Record<AppointmentKind, string> = {
  CONSULTA: 'Consulta',
  VACINA: 'Vacina',
};

export const FREQ_LABELS: Record<TaskFrequency, string> = {
  SEMANAL: 'Semanal',
  QUINZENAL: 'Quinzenal',
  MENSAL: 'Mensal',
  PONTUAL: 'Pontual',
};

export const COUPLE_LABELS: Record<CoupleDateKind, string> = {
  FOLGA: 'Folga',
  FERIAS: 'Férias',
  APOIO_BEBE: 'Apoio bebé',
  A_DOIS: 'A dois',
};

export const BAG_LABELS: Record<BabyBagCategory, string> = {
  PASSEIO: 'Passeio',
  CRECHE: 'Creche',
  FARMACIA: 'Farmácia',
};

export const RECORD_LABELS: Record<ImportantRecordKind, string> = {
  CONTACTO: 'Contacto',
  DOCUMENTO: 'Documento',
};

export const MAINT_LABELS: Record<MaintenanceKind, string> = {
  CARRO: 'Carro',
  CASA: 'Casa',
  ELETRODOMESTICO: 'Eletrodoméstico',
};

export interface GoalPromptMeta {
  prompt: string;
  goalTitle: string;
  firstStep: string;
}

export interface GoalAreaMeta {
  id: GoalAreaId;
  number: string;
  label: string;
  shortLabel: string;
  suggestions: GoalPromptMeta[];
}

export const GOAL_AREAS: GoalAreaMeta[] = [
  {
    id: 'SAUDE',
    number: '01',
    label: 'Saúde física e mental',
    shortLabel: 'Saúde',
    suggestions: [
      { prompt: 'Quantas vezes por semana quero fazer exercício?', goalTitle: 'Definir rotina semanal de exercício', firstStep: 'Escolher quantos dias por semana e bloquear o horário' },
      { prompt: 'Que hábitos alimentares quero melhorar?', goalTitle: 'Melhorar hábitos alimentares', firstStep: 'Escolher 1 a 2 hábitos simples para mudar já esta semana' },
      { prompt: 'Que consultas e exames tenho pendentes?', goalTitle: 'Marcar consultas e exames pendentes', firstStep: 'Confirmar contacto do centro de saúde ou clínica' },
      { prompt: 'Tenho algum mau hábito de sono que queira eliminar?', goalTitle: 'Melhorar a higiene do sono', firstStep: 'Definir hora para pousar o telemóvel fora da cama' },
      { prompt: 'Preciso de acompanhamento psicológico?', goalTitle: 'Avaliar acompanhamento psicológico', firstStep: 'Pesquisar profissionais ou marcar primeira sessão' },
    ],
  },
  {
    id: 'AUTOCUIDADO',
    number: '02',
    label: 'Autocuidado',
    shortLabel: 'Autocuidado',
    suggestions: [
      { prompt: 'Que cremes quero usar de manhã e à noite?', goalTitle: 'Criar rotina simples de pele', firstStep: 'Separar os produtos essenciais de manhã e de noite' },
      { prompt: 'Que peças do guarda-roupa quero renovar?', goalTitle: 'Renovar peças-chave do guarda-roupa', firstStep: 'Fazer uma lista curta do que realmente faz falta' },
    ],
  },
  {
    id: 'DESENVOLVIMENTO',
    number: '03',
    label: 'Desenvolvimento pessoal',
    shortLabel: 'Crescimento',
    suggestions: [
      { prompt: 'Que livros quero ler? Quantos?', goalTitle: 'Ler mais livros em 2027', firstStep: 'Escolher o primeiro título e definir uma meta realista' },
      { prompt: 'Que filmes e séries quero ver?', goalTitle: 'Criar lista de filmes e séries', firstStep: 'Apontar 5 títulos que quero mesmo ver este ano' },
      { prompt: 'Que competências quero adquirir?', goalTitle: 'Desenvolver uma nova competência', firstStep: 'Escolher uma competência prioritária para o primeiro trimestre' },
    ],
  },
  {
    id: 'FAMILIA',
    number: '04',
    label: 'Família',
    shortLabel: 'Família',
    suggestions: [
      { prompt: 'Que locais quero visitar em família?', goalTitle: 'Visitar novos locais em família', firstStep: 'Listar 3 passeios cómodos para fazer com a bebé' },
      { prompt: 'Que rotinas familiares quero criar?', goalTitle: 'Criar uma nova rotina familiar', firstStep: 'Combinar um pequeno ritual semanal entre os dois' },
      { prompt: 'Grelhados ao domingo? Noites de jogos?', goalTitle: 'Tradições de domingo ou noites de jogos', firstStep: 'Marcar a primeira data no calendário do mês' },
    ],
  },
  {
    id: 'VIDA_A_DOIS',
    number: '05',
    label: 'Vida a dois',
    shortLabel: 'A dois',
    suggestions: [
      { prompt: 'Jantar fora uma vez por mês?', goalTitle: 'Jantar a dois uma vez por mês', firstStep: 'Combinar apoio para a bebé numa sexta-feira' },
      { prompt: 'Quando podemos fazer uma escapadinha a dois?', goalTitle: 'Planear uma escapadinha a dois', firstStep: 'Ver datas possíveis e combinar apoio' },
      { prompt: 'Que projetos temos em comum para 2027?', goalTitle: 'Definir projetos em comum para 2027', firstStep: 'Conversar 20 minutos sem ecrãs' },
    ],
  },
  {
    id: 'AMIZADES',
    number: '06',
    label: 'Amizades e vida social',
    shortLabel: 'Amizades',
    suggestions: [
      { prompt: 'Combinar um jantar mensal com amigos?', goalTitle: 'Jantar mensal com amigos', firstStep: 'Propor uma primeira data ao grupo' },
      { prompt: 'Quero ver os meus pais mais vezes?', goalTitle: 'Visitar os meus pais com mais frequência', firstStep: 'Combinar a próxima visita ou almoço' },
    ],
  },
  {
    id: 'LAZER',
    number: '07',
    label: 'Lazer e experiências',
    shortLabel: 'Lazer',
    suggestions: [
      { prompt: 'Que viagens e escapadinhas quero fazer?', goalTitle: 'Planear viagens e escapadinhas', firstStep: 'Listar 2 destinos possíveis e estimar orçamento' },
      { prompt: 'Que passatempo gostava de retomar?', goalTitle: 'Retomar um passatempo', firstStep: 'Preparar materiais e reservar 1 hora esta semana' },
    ],
  },
  {
    id: 'PROFISSIONAL',
    number: '08',
    label: 'Vida profissional',
    shortLabel: 'Profissional',
    suggestions: [
      { prompt: 'Que formação profissional quero fazer?', goalTitle: 'Concluir uma formação profissional', firstStep: 'Escolher um curso alinhado com o próximo passo' },
      { prompt: 'Está na altura de negociar condições ou aumento?', goalTitle: 'Preparar negociação salarial', firstStep: 'Listar resultados dos últimos 12 meses' },
    ],
  },
  {
    id: 'PROJETOS',
    number: '09',
    label: 'Projetos pessoais',
    shortLabel: 'Projetos',
    suggestions: [
      { prompt: 'Que projeto tenho vindo a adiar?', goalTitle: 'Retomar projeto adiado', firstStep: 'Dividir em 3 passos pequenos e claros' },
      { prompt: 'Que resultados quero alcançar até dezembro?', goalTitle: 'Definir resultados até dezembro', firstStep: 'Escrever como será o projeto concluído' },
    ],
  },
  {
    id: 'FINANCAS',
    number: '10',
    label: 'Finanças',
    shortLabel: 'Finanças',
    suggestions: [
      { prompt: 'Poupar _____ € por mês.', goalTitle: 'Automatizar poupança mensal', firstStep: 'Definir transferência fixa no dia do salário' },
      { prompt: 'Reforçar o fundo de emergência.', goalTitle: 'Reforçar fundo de emergência', firstStep: 'Calcular meses de despesas a cobrir' },
      { prompt: 'Rever seguros, contratos e subscrições.', goalTitle: 'Rever seguros, contratos e subscrições', firstStep: 'Listar todos os débitos diretos em Finanças' },
    ],
  },
  {
    id: 'CASA',
    number: '11',
    label: 'Casa e organização',
    shortLabel: 'Casa',
    suggestions: [
      { prompt: 'Que divisões quero destralhar?', goalTitle: 'Destralhar uma divisão por mês', firstStep: 'Começar por uma gaveta ou armário' },
      { prompt: 'Que rotina de limpeza quero criar?', goalTitle: 'Criar rotina leve de limpeza', firstStep: 'Distribuir tarefas simples pelos dias' },
      { prompt: 'Que refeições posso preparar e congelar?', goalTitle: 'Preparar e congelar refeições', firstStep: 'Escolher 2 receitas práticas para dose dupla' },
    ],
  },
];

export const getAreaMeta = (id: string): GoalAreaMeta =>
  GOAL_AREAS.find((a) => a.id === id) ?? GOAL_AREAS[3];

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string;
  email?: string;
  photoUrl?: string;
  familyId?: string;
}

export interface Family {
  id: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  partnerUid?: string;
  partnerName?: string;
  memberUids: string[];
  babyName?: string;
  lastInviteCode?: string;
}

export interface InviteCode {
  id: string;
  code: string;
  familyId: string;
  familyName: string;
  createdByUid: string;
  memberUids: string[];
  used: boolean;
  usedByUid?: string;
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  area: GoalAreaId;
  targetDate?: string;
  estimatedCost: number;
  firstStep?: string;
  owner: OwnerRole;
  progress: number;
  status: GoalStatus;
  subtasks: SubtaskItem[];
  createdByUid: string;
}

export interface Reminder {
  id: string;
  title: string;
  dueDate?: string;
  owner: OwnerRole;
  done: boolean;
  createdByUid: string;
}

export interface FinanceTargets {
  id: string;
  year: number;
  monthlySaving: number;
  yearEndTotal: number;
  emergencyFund: number;
  investment: number;
  debtPayoff: number;
  currentSaved: number;
  currentEmergencyFund: number;
  currentInvestment: number;
  currentDebtPaid: number;
}

export interface MonthlySaving {
  id: string;
  yearMonth: string;
  saved: number;
  invested: number;
  debtPaid: number;
  notes?: string;
}

export interface BigExpense {
  id: string;
  title: string;
  month: number;
  amount: number;
  category?: string;
  paid: boolean;
}

export interface ContractItem {
  id: string;
  title: string;
  kind: ContractKind;
  cost: number;
  billingCycle: BillingCycle;
  renewalDate?: string;
  notes?: string;
}

export interface BabyAppointment {
  id: string;
  title: string;
  kind: AppointmentKind;
  date?: string;
  notes?: string;
  completed: boolean;
}

export interface BabyMemory {
  id: string;
  month: number;
  year: number;
  text: string;
}

export interface BabyExpense {
  id: string;
  title: string;
  month: number;
  amount: number;
  purchased: boolean;
}

export interface BabyProfile {
  id: string;
  clothingSize?: string;
  diaperSize?: string;
  introducedFoods?: string;
  allergiesNotes?: string;
}

export interface BabyChecklistItem {
  id: string;
  title: string;
  category: BabyBagCategory;
  packed: boolean;
}

export interface MealDay {
  id: string;
  dayIndex: number;
  lunch?: string;
  dinner?: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity?: string;
  checked: boolean;
}

export interface HomeTask {
  id: string;
  title: string;
  frequency: TaskFrequency;
  owner: OwnerRole;
  room?: string;
  done: boolean;
}

export interface CoupleDate {
  id: string;
  title: string;
  kind: CoupleDateKind;
  date?: string;
  who?: string;
  notes?: string;
}

export interface FamilyRecipe {
  id: string;
  title: string;
  freezable: boolean;
  ingredients: string[];
  notes?: string;
}

export interface ImportantRecord {
  id: string;
  title: string;
  kind: ImportantRecordKind;
  phone?: string;
  reference?: string;
  expiryDate?: string;
  notes?: string;
}

export interface MaintenanceItem {
  id: string;
  title: string;
  kind: MaintenanceKind;
  dueDate?: string;
  estimatedCost: number;
  completed: boolean;
  notes?: string;
}

export interface MonthlyReview {
  id: string;
  yearMonth: string;
  wentWell?: string;
  toAdjust?: string;
}

export interface SuggestionTemplate {
  id: string;
  area: GoalAreaId;
  title: string;
  firstStep?: string;
  hidden: boolean;
}

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const MONTHS_SHORT_PT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

export const WEEKDAYS_PT: { key: string; label: string; short: string }[] = [
  { key: 'SEG', label: 'Segunda-feira', short: 'Seg' },
  { key: 'TER', label: 'Terça-feira', short: 'Ter' },
  { key: 'QUA', label: 'Quarta-feira', short: 'Qua' },
  { key: 'QUI', label: 'Quinta-feira', short: 'Qui' },
  { key: 'SEX', label: 'Sexta-feira', short: 'Sex' },
  { key: 'SAB', label: 'Sábado', short: 'Sáb' },
  { key: 'DOM', label: 'Domingo', short: 'Dom' },
];

const eurFormatter = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
});

export const formatEur = (value: number): string => eurFormatter.format(Number.isFinite(value) ? value : 0);

export const parseEuro = (raw: string): number => {
  const n = Number(raw.trim().replace(/\s+/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 10_000_000) : 0;
};

export const formatIsoToPt = (iso?: string): string => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export const formatYearMonthToPt = (ym?: string): string => {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '';
  const [y, m] = ym.split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${MONTHS_PT[idx]} ${y}`;
};

export const todayIsoLisbon = (): string => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2027';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
};

export const yearProgress2027 = (): { pct: number; label: string } => {
  const now = new Date();
  const start = new Date('2027-01-01T00:00:00Z').getTime();
  const end = new Date('2027-12-31T23:59:59Z').getTime();
  if (now.getTime() < start) {
    const days = Math.max(1, Math.ceil((start - now.getTime()) / 86_400_000));
    return { pct: 0, label: `Faltam ${days} dias para 2027` };
  }
  if (now.getTime() > end) return { pct: 100, label: '2027 concluído' };
  const pct = Math.round(((now.getTime() - start) / (end - start)) * 100);
  return { pct, label: `${pct}% de 2027 decorrido` };
};
