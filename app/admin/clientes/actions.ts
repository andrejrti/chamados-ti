'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getDb } from '@/lib/db';
import type {
  ClienteAdmin,
  ComputadorCliente,
  ComputadorClienteInput,
  CreateClienteInput,
} from '@/lib/types';
import {
  isValidUuid,
  validateCreateCliente,
  validateResetSenha,
  validateUpdateCliente,
  validateUpdateClienteEquipamentos,
} from '@/lib/validation';

async function insertComputadores(
  sql: ReturnType<typeof getDb>,
  clienteId: string,
  computadores: ComputadorClienteInput[]
): Promise<ComputadorCliente[]> {
  const inserted: ComputadorCliente[] = [];

  for (const comp of computadores) {
    const rows = await sql`
      INSERT INTO cliente_computadores (
        cliente_id,
        setor,
        gabinete_patrimonio,
        gabinete_numero_serie,
        monitor_patrimonio,
        monitor_numero_serie,
        teclado_patrimonio,
        teclado_numero_serie,
        mouse_patrimonio,
        mouse_numero_serie
      )
      VALUES (
        ${clienteId}::uuid,
        ${comp.setor},
        ${comp.gabinete_patrimonio},
        ${comp.gabinete_numero_serie},
        ${comp.monitor_patrimonio},
        ${comp.monitor_numero_serie},
        ${comp.teclado_patrimonio},
        ${comp.teclado_numero_serie},
        ${comp.mouse_patrimonio},
        ${comp.mouse_numero_serie}
      )
      RETURNING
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
    `;
    inserted.push(rows[0] as ComputadorCliente);
  }

  return inserted;
}

export async function createClienteAction(
  input: Partial<CreateClienteInput>
): Promise<
  | { ok: true; cliente: ClienteAdmin }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  const validation = validateCreateCliente(input);
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Verifique os campos destacados.',
      fieldErrors: validation.errors,
    };
  }

  const {
    nome,
    email_login,
    senha,
    anydesk,
    gabinete_patrimonio,
    gabinete_numero_serie,
    monitor_patrimonio,
    monitor_numero_serie,
    teclado_patrimonio,
    teclado_numero_serie,
    mouse_patrimonio,
    mouse_numero_serie,
    computadores,
  } = validation.data;

  try {
    const sql = getDb();

    const existing = await sql`
      SELECT id FROM clientes WHERE LOWER(email_login) = ${email_login} LIMIT 1
    `;
    if (existing.length > 0) {
      return {
        ok: false,
        error: 'Já existe um cliente cadastrado com este e-mail/usuário.',
        fieldErrors: {
          email_login: 'Este e-mail/usuário já está em uso.',
        },
      };
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    const rows = await sql`
      INSERT INTO clientes (
        nome,
        email_login,
        senha_hash,
        ativo,
        anydesk,
        gabinete_patrimonio,
        gabinete_numero_serie,
        monitor_patrimonio,
        monitor_numero_serie,
        teclado_patrimonio,
        teclado_numero_serie,
        mouse_patrimonio,
        mouse_numero_serie
      )
      VALUES (
        ${nome},
        ${email_login},
        ${senhaHash},
        true,
        ${anydesk},
        ${gabinete_patrimonio ?? null},
        ${gabinete_numero_serie ?? null},
        ${monitor_patrimonio ?? null},
        ${monitor_numero_serie ?? null},
        ${teclado_patrimonio ?? null},
        ${teclado_numero_serie ?? null},
        ${mouse_patrimonio ?? null},
        ${mouse_numero_serie ?? null}
      )
      RETURNING
        id,
        nome,
        email_login,
        ativo,
        anydesk,
        gabinete_patrimonio,
        gabinete_numero_serie,
        monitor_patrimonio,
        monitor_numero_serie,
        teclado_patrimonio,
        teclado_numero_serie,
        mouse_patrimonio,
        mouse_numero_serie,
        criado_em
    `;

    const inserted = rows[0] as Omit<
      ClienteAdmin,
      'total_chamados' | 'computadores'
    >;

    const insertedComputadores = await insertComputadores(
      sql,
      inserted.id,
      computadores
    );

    revalidatePath('/admin/clientes');

    return {
      ok: true,
      cliente: {
        ...inserted,
        total_chamados: 0,
        computadores: insertedComputadores,
      },
    };
  } catch (error) {
    console.error('[Action createClienteAction]', error);
    return {
      ok: false,
      error: 'Não foi possível cadastrar o cliente no momento.',
    };
  }
}

export async function updateClienteEquipamentosAction(
  id: string,
  input: {
    anydesk: string | null;
    computadores: Partial<ComputadorClienteInput>[];
  }
): Promise<
  | { ok: true; anydesk: string | null; computadores: ComputadorCliente[] }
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
    return { ok: false, error: 'Identificador de cliente inválido.' };
  }

  const validation = validateUpdateClienteEquipamentos(input);
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Verifique os campos de computadores e equipamentos.',
      fieldErrors: validation.errors,
    };
  }

  const { anydesk, computadores } = validation.data;
  const firstComp = computadores[0];

  try {
    const sql = getDb();
    const rows = await sql`
      UPDATE clientes
      SET
        anydesk = ${anydesk},
        gabinete_patrimonio = ${firstComp?.gabinete_patrimonio ?? null},
        gabinete_numero_serie = ${firstComp?.gabinete_numero_serie ?? null},
        monitor_patrimonio = ${firstComp?.monitor_patrimonio ?? null},
        monitor_numero_serie = ${firstComp?.monitor_numero_serie ?? null},
        teclado_patrimonio = ${firstComp?.teclado_patrimonio ?? null},
        teclado_numero_serie = ${firstComp?.teclado_numero_serie ?? null},
        mouse_patrimonio = ${firstComp?.mouse_patrimonio ?? null},
        mouse_numero_serie = ${firstComp?.mouse_numero_serie ?? null}
      WHERE id = ${id}::uuid
      RETURNING anydesk
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Cliente não encontrado.' };
    }

    await sql`
      DELETE FROM cliente_computadores
      WHERE cliente_id = ${id}::uuid
    `;

    const insertedComputadores = await insertComputadores(sql, id, computadores);

    revalidatePath('/admin/clientes');
    revalidatePath('/admin');

    return {
      ok: true,
      anydesk: rows[0].anydesk ? String(rows[0].anydesk) : null,
      computadores: insertedComputadores,
    };
  } catch (error) {
    console.error('[Action updateClienteEquipamentosAction]', error);
    return {
      ok: false,
      error: 'Não foi possível atualizar os equipamentos do cliente.',
    };
  }
}

export async function toggleClienteAtivoAction(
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
    return { ok: false, error: 'Identificador de cliente inválido.' };
  }

  try {
    const sql = getDb();
    const rows = await sql`
      UPDATE clientes
      SET ativo = ${ativo}
      WHERE id = ${id}::uuid
      RETURNING id, ativo
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Cliente não encontrado.' };
    }

    if (!ativo) {
      await sql`
        DELETE FROM push_subscriptions
        WHERE cliente_id = ${id}::uuid
      `;
    }

    revalidatePath('/admin/clientes');
    return { ok: true, ativo: Boolean(rows[0].ativo) };
  } catch (error) {
    console.error('[Action toggleClienteAtivoAction]', error);
    return {
      ok: false,
      error: 'Não foi possível alterar o status do cliente.',
    };
  }
}

export async function updateClienteAction(
  id: string,
  input: {
    nome?: string;
    email_login?: string;
    anydesk?: string | null;
    ativo?: boolean;
    nova_senha?: string | null;
    computadores?: Partial<ComputadorClienteInput>[];
  }
): Promise<
  | {
      ok: true;
      cliente: {
        id: string;
        nome: string;
        email_login: string;
        anydesk: string | null;
        ativo: boolean;
        gabinete_patrimonio: string | null;
        gabinete_numero_serie: string | null;
        monitor_patrimonio: string | null;
        monitor_numero_serie: string | null;
        teclado_patrimonio: string | null;
        teclado_numero_serie: string | null;
        mouse_patrimonio: string | null;
        mouse_numero_serie: string | null;
        computadores: ComputadorCliente[];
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
    return { ok: false, error: 'Identificador de cliente inválido.' };
  }

  const validation = validateUpdateCliente(input);
  if (!validation.valid) {
    return {
      ok: false,
      error: 'Verifique os campos destacados.',
      fieldErrors: validation.errors,
    };
  }

  const { nome, email_login, anydesk, ativo, nova_senha, computadores } =
    validation.data;
  const firstComp = computadores[0];

  try {
    const sql = getDb();

    const duplicate = await sql`
      SELECT id
      FROM clientes
      WHERE LOWER(email_login) = ${email_login}
        AND id <> ${id}::uuid
      LIMIT 1
    `;
    if (duplicate.length > 0) {
      return {
        ok: false,
        error: 'Já existe outro cliente cadastrado com este e-mail/usuário.',
        fieldErrors: {
          email_login: 'Este e-mail/usuário já está em uso.',
        },
      };
    }

    const senhaHash = nova_senha ? await bcrypt.hash(nova_senha, 10) : null;

    const rows = senhaHash
      ? await sql`
          UPDATE clientes
          SET
            nome = ${nome},
            email_login = ${email_login},
            anydesk = ${anydesk},
            ativo = ${ativo},
            senha_hash = ${senhaHash},
            gabinete_patrimonio = ${firstComp?.gabinete_patrimonio ?? null},
            gabinete_numero_serie = ${firstComp?.gabinete_numero_serie ?? null},
            monitor_patrimonio = ${firstComp?.monitor_patrimonio ?? null},
            monitor_numero_serie = ${firstComp?.monitor_numero_serie ?? null},
            teclado_patrimonio = ${firstComp?.teclado_patrimonio ?? null},
            teclado_numero_serie = ${firstComp?.teclado_numero_serie ?? null},
            mouse_patrimonio = ${firstComp?.mouse_patrimonio ?? null},
            mouse_numero_serie = ${firstComp?.mouse_numero_serie ?? null}
          WHERE id = ${id}::uuid
          RETURNING
            id,
            nome,
            email_login,
            anydesk,
            ativo,
            gabinete_patrimonio,
            gabinete_numero_serie,
            monitor_patrimonio,
            monitor_numero_serie,
            teclado_patrimonio,
            teclado_numero_serie,
            mouse_patrimonio,
            mouse_numero_serie
        `
      : await sql`
          UPDATE clientes
          SET
            nome = ${nome},
            email_login = ${email_login},
            anydesk = ${anydesk},
            ativo = ${ativo},
            gabinete_patrimonio = ${firstComp?.gabinete_patrimonio ?? null},
            gabinete_numero_serie = ${firstComp?.gabinete_numero_serie ?? null},
            monitor_patrimonio = ${firstComp?.monitor_patrimonio ?? null},
            monitor_numero_serie = ${firstComp?.monitor_numero_serie ?? null},
            teclado_patrimonio = ${firstComp?.teclado_patrimonio ?? null},
            teclado_numero_serie = ${firstComp?.teclado_numero_serie ?? null},
            mouse_patrimonio = ${firstComp?.mouse_patrimonio ?? null},
            mouse_numero_serie = ${firstComp?.mouse_numero_serie ?? null}
          WHERE id = ${id}::uuid
          RETURNING
            id,
            nome,
            email_login,
            anydesk,
            ativo,
            gabinete_patrimonio,
            gabinete_numero_serie,
            monitor_patrimonio,
            monitor_numero_serie,
            teclado_patrimonio,
            teclado_numero_serie,
            mouse_patrimonio,
            mouse_numero_serie
        `;

    if (rows.length === 0) {
      return { ok: false, error: 'Cliente não encontrado.' };
    }

    await sql`
      DELETE FROM cliente_computadores
      WHERE cliente_id = ${id}::uuid
    `;

    const insertedComputadores = await insertComputadores(
      sql,
      id,
      computadores
    );

    if (!ativo || senhaHash) {
      await sql`
        DELETE FROM push_subscriptions
        WHERE cliente_id = ${id}::uuid
      `;
    }

    revalidatePath('/admin/clientes');
    revalidatePath('/admin');

    const row = rows[0];
    return {
      ok: true,
      cliente: {
        id: String(row.id),
        nome: String(row.nome),
        email_login: String(row.email_login),
        anydesk: row.anydesk ? String(row.anydesk) : null,
        ativo: Boolean(row.ativo),
        gabinete_patrimonio: row.gabinete_patrimonio
          ? String(row.gabinete_patrimonio)
          : null,
        gabinete_numero_serie: row.gabinete_numero_serie
          ? String(row.gabinete_numero_serie)
          : null,
        monitor_patrimonio: row.monitor_patrimonio
          ? String(row.monitor_patrimonio)
          : null,
        monitor_numero_serie: row.monitor_numero_serie
          ? String(row.monitor_numero_serie)
          : null,
        teclado_patrimonio: row.teclado_patrimonio
          ? String(row.teclado_patrimonio)
          : null,
        teclado_numero_serie: row.teclado_numero_serie
          ? String(row.teclado_numero_serie)
          : null,
        mouse_patrimonio: row.mouse_patrimonio
          ? String(row.mouse_patrimonio)
          : null,
        mouse_numero_serie: row.mouse_numero_serie
          ? String(row.mouse_numero_serie)
          : null,
        computadores: insertedComputadores,
      },
    };
  } catch (error) {
    console.error('[Action updateClienteAction]', error);
    return {
      ok: false,
      error: 'Não foi possível atualizar os dados do cliente.',
    };
  }
}

export async function deleteClienteAction(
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
    return { ok: false, error: 'Identificador de cliente inválido.' };
  }

  try {
    const sql = getDb();
    const rows = await sql`
      DELETE FROM clientes
      WHERE id = ${id}::uuid
      RETURNING id
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Cliente não encontrado.' };
    }

    revalidatePath('/admin/clientes');
    revalidatePath('/admin');
    return { ok: true };
  } catch (error) {
    console.error('[Action deleteClienteAction]', error);
    return {
      ok: false,
      error: 'Não foi possível excluir o cliente no momento.',
    };
  }
}

export async function resetClienteSenhaAction(
  id: string,
  novaSenha: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return {
      ok: false,
      error: 'Sessão expirada. Faça login novamente para continuar.',
    };
  }

  if (!isValidUuid(id)) {
    return { ok: false, error: 'Identificador de cliente inválido.' };
  }

  const validation = validateResetSenha(novaSenha);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.errors.senha ?? 'Senha inválida.',
    };
  }

  try {
    const sql = getDb();
    const senhaHash = await bcrypt.hash(validation.data.senha, 10);

    const rows = await sql`
      UPDATE clientes
      SET senha_hash = ${senhaHash}
      WHERE id = ${id}::uuid
      RETURNING id
    `;

    if (rows.length === 0) {
      return { ok: false, error: 'Cliente não encontrado.' };
    }

    await sql`
      DELETE FROM push_subscriptions
      WHERE cliente_id = ${id}::uuid
    `;

    revalidatePath('/admin/clientes');
    return { ok: true };
  } catch (error) {
    console.error('[Action resetClienteSenhaAction]', error);
    return {
      ok: false,
      error: 'Não foi possível redefinir a senha do cliente.',
    };
  }
}
