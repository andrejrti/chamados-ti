import { CATEGORIAS, PRIORIDADES } from './constants';
import type {
  Categoria,
  ComputadorClienteInput,
  CreateChamadoInput,
  CreateClienteInput,
  CreateComentarioInput,
  CreateMotivoInput,
  EquipamentosCliente,
  Prioridade,
} from './types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EQUIPAMENTO_KEYS: readonly (keyof EquipamentosCliente)[] = [
  'gabinete_patrimonio',
  'gabinete_numero_serie',
  'monitor_patrimonio',
  'monitor_numero_serie',
  'teclado_patrimonio',
  'teclado_numero_serie',
  'mouse_patrimonio',
  'mouse_numero_serie',
] as const;

export type ValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; errors: Record<string, string> };

export type SearchQuery =
  | { type: 'protocolo'; value: number }
  | { type: 'email'; value: string }
  | { type: 'invalid'; message: string };

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email) && email.length <= 254;
}

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

export function validateCreateChamado(
  payload: unknown
): ValidationResult<CreateChamadoInput> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados na requisição.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const solicitante = asTrimmedString(record.solicitante);
  const departamento = asTrimmedString(record.departamento);
  const categoria = asTrimmedString(record.categoria) as Categoria;
  const prioridade = asTrimmedString(record.prioridade) as Prioridade;
  const titulo = asTrimmedString(record.titulo);
  const descricao = asTrimmedString(record.descricao);
  const rawMotivoId = asTrimmedString(record.motivo_id);

  const errors: Record<string, string> = {};

  if (solicitante.length < 2) {
    errors.solicitante =
      'Informe o nome de quem está abrindo o chamado (mínimo de 2 caracteres).';
  } else if (solicitante.length > 120) {
    errors.solicitante = 'O nome deve ter no máximo 120 caracteres.';
  }

  if (departamento.length < 2) {
    errors.departamento = 'Informe seu departamento ou setor.';
  } else if (departamento.length > 80) {
    errors.departamento = 'O departamento deve ter no máximo 80 caracteres.';
  }

  if (!CATEGORIAS.includes(categoria)) {
    errors.categoria = 'Selecione uma categoria válida.';
  }

  if (!PRIORIDADES.includes(prioridade)) {
    errors.prioridade = 'Selecione uma prioridade válida.';
  }

  if (titulo.length < 4) {
    errors.titulo = 'O título deve ter pelo menos 4 caracteres.';
  } else if (titulo.length > 160) {
    errors.titulo = 'O título deve ter no máximo 160 caracteres.';
  }

  if (descricao.length < 10) {
    errors.descricao =
      'Descreva o problema com pelo menos 10 caracteres para agilizar o atendimento.';
  } else if (descricao.length > 4000) {
    errors.descricao = 'A descrição deve ter no máximo 4000 caracteres.';
  }

  let motivoId: string | null = null;
  if (rawMotivoId) {
    if (!isValidUuid(rawMotivoId)) {
      errors.motivo_id = 'Motivo selecionado é inválido.';
    } else {
      motivoId = rawMotivoId;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      solicitante,
      departamento,
      categoria,
      prioridade,
      titulo,
      descricao,
      motivo_id: motivoId,
    },
  };
}

export function validateMotivoInput(
  payload: unknown
): ValidationResult<CreateMotivoInput> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const nome = asTrimmedString(record.nome);
  const categoriaRaw = asTrimmedString(record.categoria);
  const prioridadeRaw = asTrimmedString(record.prioridade_padrao) || 'Média';

  const errors: Record<string, string> = {};

  if (nome.length < 2) {
    errors.nome = 'Informe o nome do motivo (mínimo de 2 caracteres).';
  } else if (nome.length > 120) {
    errors.nome = 'O nome do motivo deve ter no máximo 120 caracteres.';
  }

  if (categoriaRaw.length > 80) {
    errors.categoria = 'A categoria deve ter no máximo 80 caracteres.';
  }

  if (!PRIORIDADES.includes(prioridadeRaw as Prioridade)) {
    errors.prioridade_padrao = 'Selecione uma prioridade sugerida válida.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      nome,
      categoria: categoriaRaw || null,
      prioridade_padrao: prioridadeRaw as Prioridade,
    },
  };
}

export function validateCreateComentario(
  payload: unknown
): ValidationResult<CreateComentarioInput> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados na requisição.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const autor = asTrimmedString(record.autor);
  const mensagem = asTrimmedString(record.mensagem);

  const errors: Record<string, string> = {};

  if (autor.length > 0 && autor.length < 2) {
    errors.autor = 'O nome do autor deve ter pelo menos 2 caracteres.';
  } else if (autor.length > 120) {
    errors.autor = 'O nome do autor deve ter no máximo 120 caracteres.';
  }

  if (mensagem.length < 2) {
    errors.mensagem = 'Escreva uma mensagem com pelo menos 2 caracteres.';
  } else if (mensagem.length > 2000) {
    errors.mensagem = 'A mensagem deve ter no máximo 2000 caracteres.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      ...(autor ? { autor } : {}),
      mensagem,
    },
  };
}

function validateEquipamentosFields(record: Record<string, unknown>): {
  data: EquipamentosCliente;
  errors: Record<string, string>;
} {
  const data = {} as EquipamentosCliente;
  const errors: Record<string, string> = {};

  for (const key of EQUIPAMENTO_KEYS) {
    const trimmed = asTrimmedString(record[key]);
    if (trimmed.length > 80) {
      errors[key] = 'O campo deve ter no máximo 80 caracteres.';
    }
    data[key] = trimmed ? trimmed : null;
  }

  return { data, errors };
}

function isComputadorEmpty(comp: ComputadorClienteInput): boolean {
  if (comp.setor) return false;
  return EQUIPAMENTO_KEYS.every((key) => !comp[key]);
}

export function validateComputadoresList(raw: unknown): {
  data: ComputadorClienteInput[];
  errors: Record<string, string>;
} {
  if (raw === undefined || raw === null) {
    return { data: [], errors: {} };
  }

  if (!Array.isArray(raw)) {
    return {
      data: [],
      errors: { computadores: 'Lista de computadores inválida.' },
    };
  }

  if (raw.length > 50) {
    return {
      data: [],
      errors: {
        computadores: 'É possível cadastrar no máximo 50 computadores por vez.',
      },
    };
  }

  const data: ComputadorClienteInput[] = [];
  const errors: Record<string, string> = {};

  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      errors[`computadores.${index}.setor`] = 'Dados do computador inválidos.';
      return;
    }

    const record = item as Record<string, unknown>;
    const setorTrimmed = asTrimmedString(record.setor);
    if (setorTrimmed.length > 80) {
      errors[`computadores.${index}.setor`] =
        'O setor deve ter no máximo 80 caracteres.';
    }

    const { data: equipData, errors: equipErrors } =
      validateEquipamentosFields(record);

    for (const [key, msg] of Object.entries(equipErrors)) {
      errors[`computadores.${index}.${key}`] = msg;
    }

    const comp: ComputadorClienteInput = {
      setor: setorTrimmed ? setorTrimmed : null,
      ...equipData,
    };

    if (!isComputadorEmpty(comp)) {
      data.push(comp);
    }
  });

  return { data, errors };
}

export function validateUpdateClienteEquipamentos(
  payload: unknown
): ValidationResult<{
  anydesk: string | null;
  computadores: ComputadorClienteInput[];
}> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const anydeskTrimmed = asTrimmedString(record.anydesk);

  let computadoresResult: {
    data: ComputadorClienteInput[];
    errors: Record<string, string>;
  };

  if (Array.isArray(record.computadores)) {
    computadoresResult = validateComputadoresList(record.computadores);
  } else {
    const { data: equipData, errors: equipErrors } =
      validateEquipamentosFields(record);
    const single: ComputadorClienteInput = {
      setor: asTrimmedString(record.setor) || null,
      ...equipData,
    };
    computadoresResult = {
      data: isComputadorEmpty(single) ? [] : [single],
      errors: equipErrors,
    };
  }

  const errors: Record<string, string> = { ...computadoresResult.errors };

  if (anydeskTrimmed.length > 80) {
    errors.anydesk = 'O código AnyDesk deve ter no máximo 80 caracteres.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      anydesk: anydeskTrimmed ? anydeskTrimmed : null,
      computadores: computadoresResult.data,
    },
  };
}

function validateClienteBaseFields(record: Record<string, unknown>): {
  nome: string;
  emailLogin: string;
  anydesk: string | null;
  errors: Record<string, string>;
} {
  const nome = asTrimmedString(record.nome);
  const emailLogin = asTrimmedString(record.email_login).toLowerCase();
  const anydeskTrimmed = asTrimmedString(record.anydesk);
  const errors: Record<string, string> = {};

  if (anydeskTrimmed.length > 80) {
    errors.anydesk = 'O código AnyDesk deve ter no máximo 80 caracteres.';
  }

  if (nome.length < 2) {
    errors.nome =
      'Informe o nome da empresa ou unidade (mínimo de 2 caracteres).';
  } else if (nome.length > 120) {
    errors.nome = 'O nome deve ter no máximo 120 caracteres.';
  }

  if (emailLogin.length < 3) {
    errors.email_login =
      'Informe o e-mail ou usuário de login (mínimo de 3 caracteres).';
  } else if (emailLogin.length > 160) {
    errors.email_login = 'O login deve ter no máximo 160 caracteres.';
  } else if (/\s/.test(emailLogin)) {
    errors.email_login = 'O e-mail ou usuário de login não pode conter espaços.';
  }

  return {
    nome,
    emailLogin,
    anydesk: anydeskTrimmed ? anydeskTrimmed : null,
    errors,
  };
}

export function validateUpdateCliente(payload: unknown): ValidationResult<{
  nome: string;
  email_login: string;
  anydesk: string | null;
  ativo: boolean;
  nova_senha: string | null;
  computadores: ComputadorClienteInput[];
}> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const base = validateClienteBaseFields(record);
  const ativo = typeof record.ativo === 'boolean' ? record.ativo : true;
  const rawNovaSenha =
    typeof record.nova_senha === 'string' ? record.nova_senha : '';
  const computadoresResult = Array.isArray(record.computadores)
    ? validateComputadoresList(record.computadores)
    : { data: [], errors: {} };

  const errors: Record<string, string> = {
    ...base.errors,
    ...computadoresResult.errors,
  };

  let novaSenha: string | null = null;
  if (rawNovaSenha.length > 0) {
    if (rawNovaSenha.length < 6) {
      errors.nova_senha = 'A nova senha deve ter pelo menos 6 caracteres.';
    } else if (rawNovaSenha.length > 100) {
      errors.nova_senha = 'A nova senha deve ter no máximo 100 caracteres.';
    } else {
      novaSenha = rawNovaSenha;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      nome: base.nome,
      email_login: base.emailLogin,
      anydesk: base.anydesk,
      ativo,
      nova_senha: novaSenha,
      computadores: computadoresResult.data,
    },
  };
}

export function validateCreateCliente(payload: unknown): ValidationResult<
  Omit<CreateClienteInput, 'computadores'> & {
    computadores: ComputadorClienteInput[];
  }
> {
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Dados inválidos enviados.' },
    };
  }

  const record = payload as Record<string, unknown>;
  const base = validateClienteBaseFields(record);
  const senha = typeof record.senha === 'string' ? record.senha : '';

  let computadoresResult: {
    data: ComputadorClienteInput[];
    errors: Record<string, string>;
  };

  if (Array.isArray(record.computadores)) {
    computadoresResult = validateComputadoresList(record.computadores);
  } else {
    const { data: equipamentosData, errors: equipamentosErrors } =
      validateEquipamentosFields(record);
    const fallbackComp: ComputadorClienteInput = {
      setor: asTrimmedString(record.setor) || null,
      ...equipamentosData,
    };
    computadoresResult = {
      data: isComputadorEmpty(fallbackComp) ? [] : [fallbackComp],
      errors: equipamentosErrors,
    };
  }

  const errors: Record<string, string> = {
    ...base.errors,
    ...computadoresResult.errors,
  };

  if (senha.length < 6) {
    errors.senha = 'A senha deve ter pelo menos 6 caracteres.';
  } else if (senha.length > 100) {
    errors.senha = 'A senha deve ter no máximo 100 caracteres.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const firstComp = computadoresResult.data[0];

  return {
    valid: true,
    data: {
      nome: base.nome,
      email_login: base.emailLogin,
      senha,
      anydesk: base.anydesk,
      gabinete_patrimonio: firstComp?.gabinete_patrimonio ?? null,
      gabinete_numero_serie: firstComp?.gabinete_numero_serie ?? null,
      monitor_patrimonio: firstComp?.monitor_patrimonio ?? null,
      monitor_numero_serie: firstComp?.monitor_numero_serie ?? null,
      teclado_patrimonio: firstComp?.teclado_patrimonio ?? null,
      teclado_numero_serie: firstComp?.teclado_numero_serie ?? null,
      mouse_patrimonio: firstComp?.mouse_patrimonio ?? null,
      mouse_numero_serie: firstComp?.mouse_numero_serie ?? null,
      computadores: computadoresResult.data,
    },
  };
}

export function validateResetSenha(
  senha: unknown
): ValidationResult<{ senha: string }> {
  const value = typeof senha === 'string' ? senha : '';
  const errors: Record<string, string> = {};

  if (value.length < 6) {
    errors.senha = 'A nova senha deve ter pelo menos 6 caracteres.';
  } else if (value.length > 100) {
    errors.senha = 'A nova senha deve ter no máximo 100 caracteres.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: { senha: value } };
}

export function parseSearchQuery(raw: string): SearchQuery {
  const trimmed = raw.trim();

  if (!trimmed) {
    return {
      type: 'invalid',
      message: 'Informe o número do protocolo (ex: #0001) ou seu e-mail.',
    };
  }

  if (/^#?\d+$/.test(trimmed)) {
    const numeric = Number.parseInt(trimmed.replace(/^#/, ''), 10);
    if (!Number.isSafeInteger(numeric) || numeric <= 0 || numeric > 2147483647) {
      return {
        type: 'invalid',
        message: 'Número de protocolo inválido.',
      };
    }
    return { type: 'protocolo', value: numeric };
  }

  const normalizedEmail = trimmed.toLowerCase();
  if (isValidEmail(normalizedEmail)) {
    return { type: 'email', value: normalizedEmail };
  }

  return {
    type: 'invalid',
    message:
      'Busca inválida. Digite apenas o número do protocolo (ex: 12 ou #0012) ou um e-mail válido.',
  };
}
