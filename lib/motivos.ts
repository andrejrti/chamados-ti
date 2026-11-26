import { getDb } from './db';
import type { Motivo, Prioridade } from './types';

export async function getActiveMotivos(): Promise<Motivo[]> {
  const sql = getDb();
  const rows = await sql`
    SELECT
      id,
      nome,
      categoria,
      prioridade_padrao,
      ativo,
      criado_em
    FROM motivos
    WHERE ativo = true
    ORDER BY nome ASC
  `;

  return rows.map((row) => ({
    id: String(row.id),
    nome: String(row.nome),
    categoria: row.categoria ? String(row.categoria) : null,
    prioridade_padrao: row.prioridade_padrao as Prioridade,
    ativo: Boolean(row.ativo),
    criado_em: String(row.criado_em),
  }));
}
