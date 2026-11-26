'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  clearClientSessionCookie,
  createClientSessionCookie,
} from '@/lib/client-auth';
import { getDb } from '@/lib/db';

export interface ClientLoginState {
  error: string | null;
}

export async function loginClientAction(
  _prevState: ClientLoginState,
  formData: FormData
): Promise<ClientLoginState> {
  const emailLogin = String(formData.get('email_login') ?? '')
    .trim()
    .toLowerCase();
  const senha = String(formData.get('senha') ?? '');

  if (!emailLogin || !senha) {
    return { error: 'Informe seu e-mail/usuário e senha para continuar.' };
  }

  let matchedClient: {
    id: string;
    nome: string;
    email_login: string;
    senha_hash: string;
    ativo: boolean;
  } | null = null;

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, nome, email_login, senha_hash, ativo
      FROM clientes
      WHERE LOWER(email_login) = ${emailLogin}
      LIMIT 1
    `;

    if (rows.length > 0) {
      matchedClient = rows[0] as {
        id: string;
        nome: string;
        email_login: string;
        senha_hash: string;
        ativo: boolean;
      };
    }
  } catch (error) {
    console.error('[Action loginClientAction]', error);
    return {
      error: 'Não foi possível validar seu acesso no momento. Tente novamente.',
    };
  }

  if (!matchedClient) {
    return { error: 'E-mail/usuário ou senha inválidos.' };
  }

  const passwordMatches = await bcrypt.compare(
    senha,
    matchedClient.senha_hash
  );
  if (!passwordMatches) {
    return { error: 'E-mail/usuário ou senha inválidos.' };
  }

  if (!matchedClient.ativo) {
    return {
      error:
        'O acesso desta empresa/unidade está inativo. Entre em contato com o Suporte de TI.',
    };
  }

  await createClientSessionCookie({
    id: matchedClient.id,
    senha_hash: matchedClient.senha_hash,
  });

  revalidatePath('/');
  redirect('/');
}

export async function logoutClientAction(): Promise<void> {
  await clearClientSessionCookie();
  revalidatePath('/');
  redirect('/');
}
