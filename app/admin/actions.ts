'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  getAdminPassword,
  isAdminAuthenticated,
  verifyAdminPassword,
} from '@/lib/admin-auth';
import { PRIORIDADES, STATUS_CHAMADO, formatProtocolo } from '@/lib/constants';
import { getDb } from '@/lib/db';
import { notificarCliente } from '@/lib/push';
import type { Chamado, Comentario, Prioridade, StatusChamado } from '@/lib/types';
import { isValidUuid, validateCreateComentario } from '@/lib/validation';

export interface LoginActionState {
  error: string | null;
}

function sanitizeRedirectTarget(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.startsWith('/admin') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('://')
  ) {
    return trimmed;
  }
  return '/admin';
}

export async function loginAdminAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const password = String(formData.get('password') ?? '');
  const redirectTo = sanitizeRedirectTarget(
    String(formData.get('redirectTo') ?? '/admin')
  );

  if (!getAdminPassword()) {
    return {
      error: 'A variável ADMIN_PASSWORD não está configurada no servidor.',
    };
  }

  if (!password.trim()) {
    return { error: 'Informe a senha de acesso da equipe de TI.' };
  }

  if (!verifyAdminPassword(password)) {
    return { error: 'Senha incorreta. Verifique e tente novamente.' };
  }

  await createAdminSessionCookie();
  revalidatePath('/admin');
  redirect(redirectTo);
}

export async function logoutAdminAction(): Promise<void> {
  await clearAdminSessionCookie();
  revalidatePath('/admin');
  redirect('/admin');
}

export async function updateChamadoAction(
  id: string,
  input: { status: StatusChamado; prioridade: Prioridade }
): Promise<{ ok: true; chamado: Chamado } | { ok: false; error: string }> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(id)) {
    return { ok: false, error: 'Identificador de chamado inválido.' };
  }

  if (!STATUS_CHAMADO.includes(input.status)) {
    return { ok: false, error: 'Status selecionado é inválido.' };
  }

  if (!PRIORIDADES.includes(input.prioridade)) {
    return { ok: false, error: 'Prioridade selecionada é inválida.' };
  }

  try {
    const sql = getDb();

    const prevRows = await sql`
      SELECT status
      FROM chamados
      WHERE id = ${id}::uuid
      LIMIT 1
    `;
    if (prevRows.length === 0) {
      return { ok: false, error: 'Chamado não encontrado.' };
    }
    const previousStatus = String(prevRows[0].status);

    const rows = await sql`
      UPDATE chamados
      SET
        status = ${input.status},
        prioridade = ${input.prioridade}
      WHERE id = ${id}::uuid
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

    if (rows.length === 0) {
      return { ok: false, error: 'Chamado não encontrado.' };
    }

    const updated = rows[0] as Chamado;

    if (previousStatus !== updated.status && updated.cliente_id) {
      await notificarCliente(
        updated.cliente_id,
        `Chamado ${formatProtocolo(updated.protocolo)} atualizado`,
        `Status alterado para: ${updated.status}`,
        `/?protocolo=${updated.protocolo}`
      );
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/chamado/${id}`);

    return { ok: true, chamado: updated };
  } catch (error) {
    console.error('[Action updateChamadoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível atualizar o chamado no banco de dados.',
    };
  }
}

export async function addAdminCommentAction(
  chamadoId: string,
  mensagem: string
): Promise<
  { ok: true; comentario: Comentario } | { ok: false; error: string }
> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(chamadoId)) {
    return { ok: false, error: 'Identificador de chamado inválido.' };
  }

  const validation = validateCreateComentario({
    autor: 'Suporte TI',
    mensagem,
  });
  if (!validation.valid) {
    const firstError =
      validation.errors.mensagem ??
      validation.errors.autor ??
      'Mensagem inválida.';
    return { ok: false, error: firstError };
  }

  try {
    const sql = getDb();

    const existing = await sql`
      SELECT id, protocolo, cliente_id
      FROM chamados
      WHERE id = ${chamadoId}::uuid
      LIMIT 1
    `;
    if (existing.length === 0) {
      return { ok: false, error: 'Chamado não encontrado.' };
    }

    const chamadoRow = existing[0] as {
      id: string;
      protocolo: number;
      cliente_id: string | null;
    };

    const rows = await sql`
      INSERT INTO comentarios (chamado_id, autor, mensagem)
      VALUES (${chamadoId}::uuid, 'Suporte TI', ${validation.data.mensagem})
      RETURNING id, chamado_id, autor, mensagem, criado_em
    `;

    if (chamadoRow.cliente_id) {
      const cleanMsg = validation.data.mensagem.trim();
      const snippet =
        cleanMsg.length > 110 ? `${cleanMsg.slice(0, 107)}...` : cleanMsg;

      await notificarCliente(
        chamadoRow.cliente_id,
        `Nova resposta da TI (${formatProtocolo(chamadoRow.protocolo)})`,
        snippet,
        `/?protocolo=${chamadoRow.protocolo}`
      );
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/chamado/${chamadoId}`);

    return { ok: true, comentario: rows[0] as Comentario };
  } catch (error) {
    console.error('[Action addAdminCommentAction]', error);
    return {
      ok: false,
      error: 'Não foi possível registrar a resposta da TI.',
    };
  }
}

export async function atenderChamadoAction(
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
    return { ok: false, error: 'Identificador de chamado inválido.' };
  }

  try {
    const sql = getDb();
    const rows = await sql`
      UPDATE chamados
      SET status = 'Em Andamento'
      WHERE id = ${id}::uuid AND status = 'Aberto'
      RETURNING protocolo, cliente_id
    `;

    if (rows.length > 0 && rows[0].cliente_id) {
      const protocolo = Number(rows[0].protocolo);
      await notificarCliente(
        String(rows[0].cliente_id),
        `Chamado ${formatProtocolo(protocolo)} em atendimento`,
        'A equipe de TI iniciou o atendimento do seu chamado.',
        `/?protocolo=${protocolo}`
      );
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/chamado/${id}`);

    return { ok: true };
  } catch (error) {
    console.error('[Action atenderChamadoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível iniciar o atendimento do chamado.',
    };
  }
}
