import type { FieldSpec } from '../ui/forms';
import {
  AGENDA_KINDS, APPOINTMENT_KINDS, BAG, BILLING, CONTRACT_KINDS, FREQUENCIES, MAINTENANCE_KINDS, RECORD_KINDS, type Owner,
} from './schema';
import { MONTHS } from '../lib/dates';

const entries = (record: Record<string, string>) => Object.entries(record);
export const monthOptions = MONTHS.map((label, i) => [i + 1, label] as const);
const month: FieldSpec = { name: 'month', label: 'Mês de 2027', type: 'select', options: monthOptions };
const ownerField = (options: [Owner, string][]): FieldSpec => ({ name: 'owner', label: 'Responsável', type: 'select', options });

export const reminderFields = (owners: [Owner, string][]): FieldSpec[] => [
  { name: 'title', label: 'Lembrete', type: 'text' },
  { name: 'dueDate', label: 'Data (opcional)', type: 'date' },
  ownerField(owners),
];

export const shoppingFields: FieldSpec[] = [
  { name: 'name', label: 'Artigo', type: 'text' },
  { name: 'quantity', label: 'Quantidade (opcional)', type: 'text', placeholder: 'ex.: 2 kg' },
];

export const memoryFields: FieldSpec[] = [
  { name: 'text', label: 'Memória ou marco', type: 'textarea' },
  { name: 'month', label: 'Mês', type: 'select', options: monthOptions },
  { name: 'year', label: 'Ano', type: 'select', options: [2026, 2027, 2028].map((y) => [y, String(y)] as const) },
];

export const bigExpenseFields: FieldSpec[] = [
  { name: 'title', label: 'Descrição', type: 'text' },
  month,
  { name: 'amount', label: 'Valor (€)', type: 'money' },
  { name: 'category', label: 'Categoria (opcional)', type: 'text' },
  { name: 'paid', label: 'Já está pago', type: 'checkbox' },
];

export const contractFields: FieldSpec[] = [
  { name: 'title', label: 'Nome', type: 'text' },
  { name: 'kind', label: 'Tipo', type: 'select', options: entries(CONTRACT_KINDS) },
  { name: 'cost', label: 'Valor (€)', type: 'money' },
  { name: 'billingCycle', label: 'Ciclo', type: 'select', options: entries(BILLING) },
  { name: 'renewalDate', label: 'Próxima renovação (opcional)', type: 'date' },
  { name: 'notes', label: 'Notas', type: 'textarea', hint: 'Não guardes passwords, PIN nem números de cartão.' },
];

export const appointmentFields: FieldSpec[] = [
  { name: 'title', label: 'Descrição', type: 'text' },
  { name: 'kind', label: 'Tipo', type: 'select', options: entries(APPOINTMENT_KINDS) },
  { name: 'date', label: 'Data (opcional)', type: 'date' },
  { name: 'notes', label: 'Notas', type: 'textarea' },
  { name: 'completed', label: 'Realizada', type: 'checkbox' },
];

export const babyExpenseFields: FieldSpec[] = [
  { name: 'title', label: 'Artigo', type: 'text' },
  month,
  { name: 'amount', label: 'Valor previsto (€)', type: 'money' },
  { name: 'purchased', label: 'Já foi comprado', type: 'checkbox' },
];

export const bagFields: FieldSpec[] = [
  { name: 'title', label: 'Artigo', type: 'text' },
  { name: 'category', label: 'Mala', type: 'select', options: entries(BAG) },
];

export const babyProfileFields: FieldSpec[] = [
  { name: 'clothingSize', label: 'Tamanho de roupa', type: 'text' },
  { name: 'diaperSize', label: 'Tamanho de fralda', type: 'text' },
  { name: 'introducedFoods', label: 'Alimentos introduzidos', type: 'textarea' },
  { name: 'allergiesNotes', label: 'Alergias e notas importantes', type: 'textarea' },
];

export const taskFields = (owners: [Owner, string][]): FieldSpec[] => [
  { name: 'title', label: 'Tarefa', type: 'text' },
  { name: 'frequency', label: 'Frequência', type: 'select', options: entries(FREQUENCIES) },
  { name: 'room', label: 'Divisão (opcional)', type: 'text' },
  ownerField(owners),
];

export const agendaFields: FieldSpec[] = [
  { name: 'title', label: 'Título', type: 'text' },
  { name: 'kind', label: 'Tipo', type: 'select', options: entries(AGENDA_KINDS) },
  { name: 'date', label: 'Data (opcional)', type: 'date' },
  { name: 'who', label: 'Com quem (opcional)', type: 'text' },
  { name: 'notes', label: 'Notas', type: 'textarea' },
];

export const recordFields: FieldSpec[] = [
  { name: 'title', label: 'Nome', type: 'text' },
  { name: 'kind', label: 'Tipo', type: 'select', options: entries(RECORD_KINDS) },
  { name: 'phone', label: 'Telefone', type: 'tel' },
  { name: 'reference', label: 'Referência', type: 'text' },
  { name: 'expiryDate', label: 'Validade (opcional)', type: 'date' },
  { name: 'notes', label: 'Notas', type: 'textarea', hint: 'Não guardes passwords, PIN nem números de cartão completos.' },
];

export const maintenanceFields: FieldSpec[] = [
  { name: 'title', label: 'Descrição', type: 'text' },
  { name: 'kind', label: 'Área', type: 'select', options: entries(MAINTENANCE_KINDS) },
  { name: 'dueDate', label: 'Data prevista (opcional)', type: 'date' },
  { name: 'estimatedCost', label: 'Custo estimado (€)', type: 'money' },
  { name: 'completed', label: 'Concluída', type: 'checkbox' },
  { name: 'notes', label: 'Notas', type: 'textarea' },
];

export const recipeFields: FieldSpec[] = [
  { name: 'title', label: 'Receita', type: 'text' },
  { name: 'freezable', label: 'Dá para congelar', type: 'checkbox' },
  { name: 'ingredients', label: 'Ingredientes (um por linha)', type: 'lines' },
  { name: 'notes', label: 'Notas', type: 'textarea' },
];
