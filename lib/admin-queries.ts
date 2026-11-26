import { getDb } from './db';
import type {
  AdminMetrics,
  Chamado,
  ChamadoComComentarios,
  ChamadoResumoAdmin,
  ClienteAdmin,
  Comentario,
  ComputadorCliente,
  EquipamentosCliente,
  MotivoAdmin,
  Prioridade,
} from './types';
import { isValidUuid } from './validation';

function extractEquipamentos(
  row: Record<string, unknown>
): EquipamentosCliente {
  const asNullable = (value: unknown): string | null =>
    typeof value === 'string' && value.trim() ? value : null;

  return {
    gabinete_patrimonio: asNullable(row.gabinete_patrimonio),
    gabinete_numero_serie: asNullable(row.gabinete_numero_serie),
    monitor_patrimonio: asNullable(row.monitor_patrimonio),
    monitor_numero_serie: asNullable(row.monitor_numero_serie),
    teclado_patrimonio: asNullable(row.teclado_patrimonio),
    teclado_numero_serie: asNullable(row.teclado_numero_serie),
    mouse_patrimonio: asNullable(row.mouse_patrimonio),
    mouse_numero_serie: asNullable(row.mouse_numero_serie),
  };
}

function mapComputadorRow(row: Record<string, unknown>): ComputadorCliente {
  return {
    id: String(row.id),
    cliente_id: String(row.cliente_id),
    setor: typeof row.setor === 'string' && row.setor.trim() ? row.setor : null,
    criado_em: String(row.criado_em),
    ...extractEquipamentos(row),
  };
}

export async function getAdminTicketsAndMetrics(): Promise<{
  chamados: ChamadoResumoAdmin[];
  metrics: AdminMetrics;
}> {
  const sql = getDb();

  const rows = await sql`
    SELECT
      c.id,
      c.protocolo,
      c.cliente_id,
      cl.nome AS cliente_nome,
      cl.anydesk AS cliente_anydesk,
      c.motivo_id,
      m.nome AS motivo_nome,
      c.solicitante,
      c.email,
      c.departamento,
      c.categoria,
      c.titulo,
      c.descricao,
      c.prioridade,
      c.status,
      c.criado_em,
      COALESCE(COUNT(cm.id), 0)::int AS total_comentarios
    FROM chamados c
    LEFT JOIN clientes cl ON cl.id = c.cliente_id
    LEFT JOIN motivos m ON m.id = c.motivo_id
    LEFT JOIN comentarios cm ON cm.chamado_id = c.id
    GROUP BY c.id, cl.nome, cl.anydesk, m.nome
    ORDER BY c.criado_em DESC
  `;

  const chamados = rows.map((row) => ({
    ...(row as Chamado),
    total_comentarios: Number(row.total_comentarios ?? 0),
  }));

  const metrics: AdminMetrics = {
    total: chamados.length,
    abertos: chamados.filter((c) => c.status === 'Aberto').length,
    emAndamento: chamados.filter((c) => c.status === 'Em Andamento').length,
    aguardandoPeca: chamados.filter((c) => c.status === 'Aguardando Peça')
      .length,
    concluidos: chamados.filter((c) => c.status === 'Concluído').length,
    urgentesPendentes: chamados.filter(
      (c) => c.prioridade === 'Urgente' && c.status !== 'Concluído'
    ).length,
  };

  return { chamados, metrics };
}

export async function getChamadoByIdWithComments(
  id: string
): Promise<ChamadoComComentarios | null> {
  if (!isValidUuid(id)) {
    return null;
  }

  const sql = getDb();

  const chamadoRows = await sql`
    SELECT
      c.id,
      c.protocolo,
      c.cliente_id,
      cl.nome AS cliente_nome,
      cl.anydesk AS cliente_anydesk,
      c.motivo_id,
      m.nome AS motivo_nome,
      cl.gabinete_patrimonio,
      cl.gabinete_numero_serie,
      cl.monitor_patrimonio,
      cl.monitor_numero_serie,
      cl.teclado_patrimonio,
      cl.teclado_numero_serie,
      cl.mouse_patrimonio,
      cl.mouse_numero_serie,
      c.solicitante,
      c.email,
      c.departamento,
      c.categoria,
      c.titulo,
      c.descricao,
      c.prioridade,
      c.status,
      c.criado_em
    FROM chamados c
    LEFT JOIN clientes cl ON cl.id = c.cliente_id
    LEFT JOIN motivos m ON m.id = c.motivo_id
    WHERE c.id = ${id}::uuid
    LIMIT 1
  `;

  if (chamadoRows.length === 0) {
    return null;
  }

  const comentarioRows = await sql`
    SELECT id, chamado_id, autor, mensagem, criado_em
    FROM comentarios
    WHERE chamado_id = ${id}::uuid
    ORDER BY criado_em ASC
  `;

  const row = chamadoRows[0] as Record<string, unknown>;
  const equipamentos = extractEquipamentos(row);
  const hasAnyEquipamento = Object.values(equipamentos).some(Boolean);

  const chamado: Chamado = {
    id: String(row.id),
    protocolo: Number(row.protocolo),
    cliente_id: row.cliente_id ? String(row.cliente_id) : null,
    cliente_nome: row.cliente_nome ? String(row.cliente_nome) : null,
    cliente_anydesk: row.cliente_anydesk ? String(row.cliente_anydesk) : null,
    motivo_id: row.motivo_id ? String(row.motivo_id) : null,
    motivo_nome: row.motivo_nome ? String(row.motivo_nome) : null,
    solicitante: String(row.solicitante),
    email: String(row.email),
    departamento: String(row.departamento),
    categoria: row.categoria as Chamado['categoria'],
    titulo: String(row.titulo),
    descricao: String(row.descricao),
    prioridade: row.prioridade as Chamado['prioridade'],
    status: row.status as Chamado['status'],
    criado_em: String(row.criado_em),
  };

  let clienteComputadores: ComputadorCliente[] = [];
  if (chamado.cliente_id) {
    const compRows = await sql`
      SELECT
        id,
        cliente_id,
        setor,
        gabinete_patrimonio,
        gabinete_numero_serie,
        monitor_patrimonio,
        monitor_numero_serie,
        teclado_patrimonio,
        teclado_numero_serie,
        mouse_patrimonio,
        mouse_numero_serie,
        criado_em
      FROM cliente_computadores
      WHERE cliente_id = ${chamado.cliente_id}::uuid
      ORDER BY criado_em ASC
    `;
    clienteComputadores = compRows.map((r) =>
      mapComputadorRow(r as Record<string, unknown>)
    );
  }

  const comentarios = comentarioRows as Comentario[];

  return {
    ...chamado,
    comentarios,
    cliente_equipamentos:
      chamado.cliente_id && hasAnyEquipamento ? equipamentos : null,
    cliente_computadores: clienteComputadores,
  };
}

export async function getAdminClientes(): Promise<ClienteAdmin[]> {
  const sql = getDb();

  const [rows, compRows] = await Promise.all([
    sql`
      SELECT
        cl.id,
        cl.nome,
        cl.email_login,
        cl.ativo,
        cl.anydesk,
        cl.gabinete_patrimonio,
        cl.gabinete_numero_serie,
        cl.monitor_patrimonio,
        cl.monitor_numero_serie,
        cl.teclado_patrimonio,
        cl.teclado_numero_serie,
        cl.mouse_patrimonio,
        cl.mouse_numero_serie,
        cl.criado_em,
        COALESCE(COUNT(c.id), 0)::int AS total_chamados
      FROM clientes cl
      LEFT JOIN chamados c ON c.cliente_id = cl.id
      GROUP BY cl.id
      ORDER BY cl.criado_em DESC
    `,
    sql`
      SELECT
        id,
        cliente_id,
        setor,
        gabinete_patrimonio,
        gabinete_numero_serie,
        monitor_patrimonio,
        monitor_numero_serie,
        teclado_patrimonio,
        teclado_numero_serie,
        mouse_patrimonio,
        mouse_numero_serie,
        criado_em
      FROM cliente_computadores
      ORDER BY criado_em ASC
    `,
  ]);

  const computadoresPorCliente = new Map<string, ComputadorCliente[]>();
  for (const compRow of compRows) {
    const mapped = mapComputadorRow(compRow as Record<string, unknown>);
    const list = computadoresPorCliente.get(mapped.cliente_id) ?? [];
    list.push(mapped);
    computadoresPorCliente.set(mapped.cliente_id, list);
  }

  return rows.map((row) => {
    const id = String(row.id);
    return {
      id,
      nome: String(row.nome),
      email_login: String(row.email_login),
      anydesk: row.anydesk ? String(row.anydesk) : null,
      ativo: Boolean(row.ativo),
      criado_em: String(row.criado_em),
      total_chamados: Number(row.total_chamados ?? 0),
      ...extractEquipamentos(row as Record<string, unknown>),
      computadores: computadoresPorCliente.get(id) ?? [],
    };
  });
}

export async function getAdminMotivos(): Promise<MotivoAdmin[]> {
  const sql = getDb();

  const rows = await sql`
    SELECT
      m.id,
      m.nome,
      m.categoria,
      m.prioridade_padrao,
      m.ativo,
      m.criado_em,
      COALESCE(COUNT(c.id), 0)::int AS total_chamados
    FROM motivos m
    LEFT JOIN chamados c ON c.motivo_id = m.id
    GROUP BY m.id
    ORDER BY m.ativo DESC, m.nome ASC
  `;

  return rows.map((row) => ({
    id: String(row.id),
    nome: String(row.nome),
    categoria: row.categoria ? String(row.categoria) : null,
    prioridade_padrao: row.prioridade_padrao as Prioridade,
    ativo: Boolean(row.ativo),
    criado_em: String(row.criado_em),
    total_chamados: Number(row.total_chamados ?? 0),
  }));
}
