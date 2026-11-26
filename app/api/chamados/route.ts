import { NextRequest, NextResponse } from 'next/server';
import { getCurrentClient } from '@/lib/client-auth';
import { getDb } from '@/lib/db';
import type { Chamado, ChamadoComComentarios, Comentario } from '@/lib/types';
import { validateCreateChamado } from '@/lib/validation';

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Vary: 'Cookie',
} as const;

function handleDbError(error: unknown, fallbackMessage: string) {
  console.error('[API /api/chamados]', error);
  const message =
    error instanceof Error && error.message.includes('DATABASE_URL')
      ? 'Banco de dados não configurado no servidor. Verifique a variável DATABASE_URL.'
      : fallbackMessage;

  return NextResponse.json(
    { error: message },
    { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não autenticada. Faça login novamente.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição JSON inválido.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const validation = validateCreateChamado(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: 'Verifique os campos destacados antes de enviar.',
        fieldErrors: validation.errors,
      },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const {
    solicitante,
    departamento,
    categoria,
    titulo,
    descricao,
    prioridade,
    motivo_id,
  } = validation.data;

  try {
    const sql = getDb();

    let resolvedMotivoId: string | null = null;
    let resolvedMotivoNome: string | null = null;
    let finalTitulo = titulo;

    if (motivo_id) {
      const motivoRows = await sql`
        SELECT id, nome
        FROM motivos
        WHERE id = ${motivo_id}::uuid AND ativo = true
        LIMIT 1
      `;
      if (motivoRows.length === 0) {
        return NextResponse.json(
          {
            error: 'O motivo selecionado não está mais disponível.',
            fieldErrors: { motivo_id: 'Selecione outro motivo válido.' },
          },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
      resolvedMotivoId = String(motivoRows[0].id);
      resolvedMotivoNome = String(motivoRows[0].nome);

      if (
        !finalTitulo.toLowerCase().includes(resolvedMotivoNome.toLowerCase())
      ) {
        finalTitulo = `${resolvedMotivoNome} — ${finalTitulo}`;
      }
    }

    const rows = await sql`
      INSERT INTO chamados (
        cliente_id,
        motivo_id,
        solicitante,
        email,
        departamento,
        categoria,
        titulo,
        descricao,
        prioridade,
        status
      )
      VALUES (
        ${cliente.id}::uuid,
        ${resolvedMotivoId}::uuid,
        ${solicitante},
        ${cliente.email_login},
        ${departamento},
        ${categoria},
        ${finalTitulo},
        ${descricao},
        ${prioridade},
        'Aberto'
      )
      RETURNING
        id,
        protocolo,
        cliente_id,
        motivo_id,
        solicitante,
        email,
        departamento,
        categoria,
        titulo,
        descricao,
        prioridade,
        status,
        criado_em
    `;

    const chamado: Chamado = {
      ...(rows[0] as Chamado),
      cliente_nome: cliente.nome,
      motivo_nome: resolvedMotivoNome,
    };

    return NextResponse.json(
      { chamado },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    return handleDbError(
      error,
      'Não foi possível registrar o chamado no momento. Tente novamente.'
    );
  }
}

export async function GET() {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não autenticada. Faça login novamente.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  try {
    const sql = getDb();

    const chamadoRows = await sql`
      SELECT
        c.id,
        c.protocolo,
        c.cliente_id,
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
        c.criado_em
      FROM chamados c
      LEFT JOIN motivos m ON m.id = c.motivo_id
      WHERE c.cliente_id = ${cliente.id}::uuid
      ORDER BY c.criado_em DESC
    `;

    if (chamadoRows.length === 0) {
      return NextResponse.json(
        { chamados: [] },
        { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const ids = chamadoRows.map((row) => String(row.id));

    const comentarioRows = await sql`
      SELECT cm.id, cm.chamado_id, cm.autor, cm.mensagem, cm.criado_em
      FROM comentarios cm
      INNER JOIN chamados c ON c.id = cm.chamado_id
      WHERE cm.chamado_id = ANY(${ids}::uuid[])
        AND c.cliente_id = ${cliente.id}::uuid
      ORDER BY cm.criado_em ASC
    `;

    const comentariosPorChamado = new Map<string, Comentario[]>();
    for (const row of comentarioRows) {
      const comentario = row as Comentario;
      const list = comentariosPorChamado.get(comentario.chamado_id) ?? [];
      list.push(comentario);
      comentariosPorChamado.set(comentario.chamado_id, list);
    }

    const chamados: ChamadoComComentarios[] = chamadoRows.map((row) => {
      const chamado = row as Chamado;
      return {
        ...chamado,
        cliente_nome: cliente.nome,
        comentarios: comentariosPorChamado.get(chamado.id) ?? [],
      };
    });

    return NextResponse.json(
      { chamados },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    return handleDbError(
      error,
      'Não foi possível consultar os chamados no momento. Tente novamente.'
    );
  }
}
