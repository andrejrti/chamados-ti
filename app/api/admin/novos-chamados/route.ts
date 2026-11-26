import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDb } from '@/lib/db';
import type { NovoChamadoAlerta, Prioridade } from '@/lib/types';

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Vary: 'Cookie',
} as const;

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return NextResponse.json(
      { error: 'Não autorizado.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  try {
    const sql = getDb();

    const [latestRows, openRows] = await Promise.all([
      sql`
        SELECT
          c.id,
          c.protocolo,
          c.titulo,
          c.prioridade,
          c.solicitante,
          c.departamento,
          cl.nome AS cliente_nome
        FROM chamados c
        LEFT JOIN clientes cl ON cl.id = c.cliente_id
        ORDER BY c.protocolo DESC
        LIMIT 1
      `,
      sql`
        SELECT id
        FROM chamados
        WHERE status = 'Aberto'
      `,
    ]);

    const row = latestRows[0] as Record<string, unknown> | undefined;

    const chamado: NovoChamadoAlerta | null = row
      ? {
          id: String(row.id),
          protocolo: Number(row.protocolo),
          titulo: String(row.titulo),
          prioridade: row.prioridade as Prioridade,
          solicitante: String(row.solicitante),
          departamento: String(row.departamento),
          cliente_nome: row.cliente_nome ? String(row.cliente_nome) : null,
        }
      : null;

    const abertosIds = openRows.map((item) => String(item.id));

    return NextResponse.json(
      { chamado, abertosIds },
      {
        status: 200,
        headers: PRIVATE_NO_STORE_HEADERS,
      }
    );
  } catch (error) {
    console.error('[API /api/admin/novos-chamados]', error);
    return NextResponse.json(
      { error: 'Não foi possível verificar novos chamados.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
