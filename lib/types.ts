export type Categoria =
  | 'Hardware'
  | 'Software'
  | 'Rede/Internet'
  | 'Acessos/Senhas'
  | 'Outros';

export type Prioridade = 'Baixa' | 'Média' | 'Alta' | 'Urgente';

export type StatusChamado =
  | 'Aberto'
  | 'Em Andamento'
  | 'Aguardando Peça'
  | 'Concluído';

export interface Comentario {
  id: string;
  chamado_id: string;
  autor: string;
  mensagem: string;
  criado_em: string;
}

export interface EquipamentosCliente {
  gabinete_patrimonio: string | null;
  gabinete_numero_serie: string | null;
  monitor_patrimonio: string | null;
  monitor_numero_serie: string | null;
  teclado_patrimonio: string | null;
  teclado_numero_serie: string | null;
  mouse_patrimonio: string | null;
  mouse_numero_serie: string | null;
}

export interface ComputadorClienteInput extends EquipamentosCliente {
  setor: string | null;
}

export interface ComputadorCliente extends ComputadorClienteInput {
  id: string;
  cliente_id: string;
  criado_em: string;
}

export interface Motivo {
  id: string;
  nome: string;
  categoria: string | null;
  prioridade_padrao: Prioridade;
  ativo: boolean;
  criado_em: string;
}

export interface MotivoAdmin extends Motivo {
  total_chamados: number;
}

export interface CreateMotivoInput {
  nome: string;
  categoria: string | null;
  prioridade_padrao: Prioridade;
}

export interface Chamado {
  id: string;
  protocolo: number;
  cliente_id: string | null;
  cliente_nome?: string | null;
  cliente_anydesk?: string | null;
  motivo_id?: string | null;
  motivo_nome?: string | null;
  solicitante: string;
  email: string;
  departamento: string;
  categoria: Categoria;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  status: StatusChamado;
  criado_em: string;
}

export interface ChamadoComComentarios extends Chamado {
  comentarios: Comentario[];
  cliente_equipamentos?: EquipamentosCliente | null;
  cliente_computadores?: ComputadorCliente[];
}

export interface CreateChamadoInput {
  solicitante: string;
  departamento: string;
  categoria: Categoria;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  motivo_id?: string | null;
}

export interface CreateComentarioInput {
  autor?: string;
  mensagem: string;
}

export interface ChamadoResumoAdmin extends Chamado {
  total_comentarios: number;
}

export interface AdminMetrics {
  total: number;
  abertos: number;
  emAndamento: number;
  aguardandoPeca: number;
  concluidos: number;
  urgentesPendentes: number;
}

export interface ClienteSession {
  id: string;
  nome: string;
  email_login: string;
}

export interface ClienteAdmin extends EquipamentosCliente {
  id: string;
  nome: string;
  email_login: string;
  anydesk: string | null;
  ativo: boolean;
  criado_em: string;
  total_chamados: number;
  computadores: ComputadorCliente[];
}

export interface CreateClienteInput extends Partial<EquipamentosCliente> {
  nome: string;
  email_login: string;
  senha: string;
  anydesk: string | null;
  computadores?: Partial<ComputadorClienteInput>[];
}

export interface NovoChamadoAlerta {
  id: string;
  protocolo: number;
  titulo: string;
  prioridade: Prioridade;
  solicitante: string;
  departamento: string;
  cliente_nome: string | null;
}
