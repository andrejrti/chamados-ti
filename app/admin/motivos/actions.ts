'use server';

import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDb } from '@/lib/db';
import type { CreateMotivoInput, MotivoAdmin, Prioridade } from '@/lib/types';
import { isValidUuid, validateMotivoInput } from '@/lib/validation';

export async function createMotivoAction(
  input: Partial<CreateMotivoInput>
): Promise<
  | { ok: true; motivo: MotivoAdmin }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  const validation = validateMotivoInput(input);
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Verifique os campos destacados.',
      fieldErrors: validation.errors,
    };
  }

  const { nome, categoria, prioridade_padrao } = validation.data;

  try {
    const sql = getDb();

    const existing = await sql`
      SELECT id FROM motivos WHERE LOWER(nome) = LOWER(${nome}) LIMIT 1
    `;
    if (existing.length > 0) {
      return {
        ok: false,
        error: 'Já existe um motivo cadastrado com este nome.',
        fieldErrors: { nome: 'Este motivo já está cadastrado.' },
      };
    }

    const rows = await sql`
      INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
      VALUES (${nome}, ${categoria}, ${prioridade_padrao}, true)
      RETURNING id, nome, categoria, prioridade_padrao, ativo, criado_em
    `;

    const row = rows[0] as Record<string, unknown>;

    revalidatePath('/admin/motivos');
    revalidatePath('/');

    return {
      ok: true,
      motivo: {
        id: String(row.id),
        nome: String(row.nome),
        categoria: row.categoria ? String(row.categoria) : null,
        prioridade_padrao: row.prioridade_padrao as Prioridade,
        ativo: Boolean(row.ativo),
        criado_em: String(row.criado_em),
        total_chamados: 0,
      },
    };
  } catch (error) {
    console.error('[Action createMotivoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível cadastrar o motivo no momento.',
    };
  }
}

export async function updateMotivoAction(
  id: string,
  input: Partial<CreateMotivoInput>
): Promise<
  | {
      ok: true;
      motivo: {
        id: string;
        nome: string;
        categoria: string | null;
        prioridade_padrao: Prioridade;
      };
    }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(id)) {
    return { ok: false, error: 'Identificador de motivo inválido.' };
  }

  const validation = validateMotivoInput(input);
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Verifique os campos destacados.',
      fieldErrors: validation.errors,
    };
  }

  const { nome, categoria, prioridade_padrao } = validation.data;

  try {
    const sql = getDb();

    const existing = await sql`
      SELECT id FROM motivos
      WHERE LOWER(nome) = LOWER(${nome}) AND id <> ${id}::uuid
      LIMIT 1
    `;
    if (existing.length > 0) {
      return {
        ok: false,
        error: 'Já existe outro motivo cadastrado com este nome.',
        fieldErrors: { nome: 'Este nome já está em uso por outro motivo.' },
      };
    }

    const rows = await sql`
      UPDATE motivos
      SET
        nome = ${nome},
        categoria = ${categoria},
        prioridade_padrao = ${prioridade_padrao}
      WHERE id = ${id}::uuid
      RETURNING id, nome, categoria, prioridade_padrao
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Motivo não encontrado.' };
    }

    const row = rows[0] as Record<string, unknown>;

    revalidatePath('/admin/motivos');
    revalidatePath('/');

    return {
      ok: true,
      motivo: {
        id: String(row.id),
        nome: String(row.nome),
        categoria: row.categoria ? String(row.categoria) : null,
        prioridade_padrao: row.prioridade_padrao as Prioridade,
      },
    };
  } catch (error) {
    console.error('[Action updateMotivoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível atualizar o motivo.',
    };
  }
}

export async function toggleMotivoAtivoAction(
  id: string,
  ativo: boolean
): Promise<{ ok: true; ativo: boolean } | { ok: false; error: string }> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(id)) {
    return { ok: false, error: 'Identificador de motivo inválido.' };
  }

  try {
    const sql = getDb();
    const rows = await sql`
      UPDATE motivos
      SET ativo = ${ativo}
      WHERE id = ${id}::uuid
      RETURNING id, ativo
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Motivo não encontrado.' };
    }

    revalidatePath('/admin/motivos');
    revalidatePath('/');

    return { ok: true, ativo: Boolean(rows[0].ativo) };
  } catch (error) {
    console.error('[Action toggleMotivoAtivoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível alterar o status do motivo.',
    };
  }
}

export async function deleteMotivoAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(id)) {
    return { ok: false, error: 'Identificador de motivo inválido.' };
  }

  try {
    const sql = getDb();
    const rows = await sql`
      DELETE FROM motivos
      WHERE id = ${id}::uuid
      RETURNING id
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Motivo não encontrado.' };
    }

    revalidatePath('/admin/motivos');
    revalidatePath('/');

    return { ok: true };
  } catch (error) {
    console.error('[Action deleteMotivoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível excluir o motivo.',
    };
  }
}
