import type { Categoria, Prioridade, StatusChamado } from './types';

export const CATEGORIAS: readonly Categoria[] = [
  'Hardware',
  'Software',
  'Rede/Internet',
  'Acessos/Senhas',
  'Outros',
] as const;

export const PRIORIDADES: readonly Prioridade[] = [
  'Baixa',
  'Média',
  'Alta',
  'Urgente',
] as const;

export const STATUS_CHAMADO: readonly StatusChamado[] = [
  'Aberto',
  'Em Andamento',
  'Aguardando Peça',
  'Concluído',
] as const;

export const DEPARTAMENTOS_SUGERIDOS: readonly string[] = [
  'TI',
  'Financeiro',
  'Recursos Humanos',
  'Comercial',
  'Operações',
  'Marketing',
  'Administrativo',
  'Jurídico',
  'Diretoria',
] as const;

export const STATUS_STYLES: Record<
  StatusChamado,
  {
    label: string;
    shortLabel: string;
    badge: string;
    dot: string;
    rowBg: string;
    cardBg: string;
    legendChip: string;
    description: string;
  }
> = {
  Aberto: {
    label: 'Aguardando Atendimento',
    shortLabel: 'Aguardando',
    badge: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300',
    dot: 'bg-rose-600',
    rowBg: 'bg-rose-50/85 hover:bg-rose-100/80 border-l-4 border-l-rose-500',
    cardBg: 'bg-rose-50/75 border-rose-200 border-l-4 border-l-rose-500',
    legendChip: 'bg-rose-50 text-rose-800 border-rose-200',
    description: 'Aguardando atendimento inicial da equipe de TI',
  },
  'Em Andamento': {
    label: 'Atendido',
    shortLabel: 'Atendido',
    badge: 'bg-blue-100 text-blue-800 ring-1 ring-inset ring-blue-300',
    dot: 'bg-blue-600',
    rowBg: 'bg-blue-50/80 hover:bg-blue-100/75 border-l-4 border-l-blue-500',
    cardBg: 'bg-blue-50/70 border-blue-200 border-l-4 border-l-blue-500',
    legendChip: 'bg-blue-50 text-blue-800 border-blue-200',
    description: 'Em atendimento pela equipe técnica de TI',
  },
  'Aguardando Peça': {
    label: 'Aguardando Peça',
    shortLabel: 'Aguardando Peça',
    badge: 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300',
    dot: 'bg-amber-500',
    rowBg:
      'bg-amber-50/85 hover:bg-amber-100/80 border-l-4 border-l-amber-500',
    cardBg: 'bg-amber-50/75 border-amber-200 border-l-4 border-l-amber-500',
    legendChip: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Aguardando chegada ou substituição de componente/peça',
  },
  Concluído: {
    label: 'Concluído',
    shortLabel: 'Concluído',
    badge: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300',
    dot: 'bg-emerald-600',
    rowBg:
      'bg-emerald-50/80 hover:bg-emerald-100/75 border-l-4 border-l-emerald-500',
    cardBg:
      'bg-emerald-50/70 border-emerald-200 border-l-4 border-l-emerald-500',
    legendChip: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    description: 'Chamado finalizado e concluído pela TI',
  },
};

export const PRIORIDADE_STYLES: Record<
  Prioridade,
  { badge: string; pillActive: string; dot: string }
> = {
  Baixa: {
    badge: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300',
    pillActive: 'border-slate-500 bg-slate-100 text-slate-900 ring-2 ring-slate-200',
    dot: 'bg-slate-400',
  },
  Média: {
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
    pillActive: 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-100',
    dot: 'bg-blue-500',
  },
  Alta: {
    badge: 'bg-orange-100 text-orange-800 ring-1 ring-inset ring-orange-300',
    pillActive: 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-100',
    dot: 'bg-orange-500',
  },
  Urgente: {
    badge: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300',
    pillActive: 'border-rose-600 bg-rose-50 text-rose-900 ring-2 ring-rose-100',
    dot: 'bg-rose-600',
  },
};

export function formatProtocolo(protocolo: number): string {
  return `#${String(protocolo).padStart(4, '0')}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}
