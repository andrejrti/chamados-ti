import { NextRequest, NextResponse } from 'next/server';
import { getCurrentClient } from '@/lib/client-auth';
import { getDb } from '@/lib/db';
import type { Comentario } from '@/lib/types';
import { isValidUuid, validateCreateComentario } from '@/lib/validation';

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Vary: 'Cookie',
} as const;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não autenticada. Faça login novamente.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: 'Identificador de chamado inválido.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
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

  const validation = validateCreateComentario(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: 'Verifique os campos da réplica antes de enviar.',
        fieldErrors: validation.errors,
      },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  try {
    const sql = getDb();

    const chamadoRows = await sql`
      SELECT id, cliente_id, solicitante, status
      FROM chamados
      WHERE id = ${id}::uuid
        AND cliente_id = ${cliente.id}::uuid
      LIMIT 1
    `;

    if (chamadoRows.length === 0) {
      return NextResponse.json(
        { error: 'Chamado não encontrado.' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const chamado = chamadoRows[0] as {
      id: string;
      cliente_id: string | null;
      solicitante: string;
      status: string;
    };

    if (chamado.status === 'Concluído') {
      return NextResponse.json(
        {
          error:
            'Este chamado já foi concluído e não aceita novas réplicas.',
        },
        { status: 409, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const autorFinal = validation.data.autor || chamado.solicitante;

    const inserted = await sql`
      INSERT INTO comentarios (chamado_id, autor, mensagem)
      VALUES (${id}::uuid, ${autorFinal}, ${validation.data.mensagem})
      RETURNING id, chamado_id, autor, mensagem, criado_em
    `;

    const comentario = inserted[0] as Comentario;
    return NextResponse.json(
      { comentario },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[API /api/chamados/[id]/comentarios]', error);
    const message =
      error instanceof Error && error.message.includes('DATABASE_URL')
        ? 'Banco de dados não configurado no servidor. Verifique a variável DATABASE_URL.'
        : 'Não foi possível enviar sua réplica no momento. Tente novamente.';

    return NextResponse.json(
      { error: message },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
