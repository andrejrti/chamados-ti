import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from './db';
import type { ClienteSession } from './types';
import { isValidUuid } from './validation';

const CLIENT_COOKIE_NAME = 'helpdesk_client_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

interface ClientTokenPayload {
  clientId: string;
  pwdVer: string;
  iat: number;
}

function getClientSessionSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret || !secret.trim()) {
    throw new Error(
      'SESSION_SECRET ou ADMIN_PASSWORD não configurada no servidor.'
    );
  }
  return `client-session:${secret}`;
}

function computePasswordVersion(senhaHash: string): string {
  return createHash('sha256').update(senhaHash).digest('hex').slice(0, 16);
}

function signPayload(payloadB64: string, secret: string): string {
  return createHmac('sha256', secret).update(payloadB64).digest('hex');
}

function safeCompareHex(a: string, b: string): boolean {
  const bufA = createHash('sha256').update(a).digest();
  const bufB = createHash('sha256').update(b).digest();
  return timingSafeEqual(bufA, bufB);
}

export function createClientSessionToken(cliente: {
  id: string;
  senha_hash: string;
}): string {
  const secret = getClientSessionSecret();
  const payload: ClientTokenPayload = {
    clientId: cliente.id,
    pwdVer: computePasswordVersion(cliente.senha_hash),
    iat: Math.floor(Date.now() / 1000),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export function verifyClientSessionToken(
  token: string
): ClientTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) {
    return null;
  }

  let secret: string;
  try {
    secret = getClientSessionSecret();
  } catch {
    return null;
  }

  const expectedSig = signPayload(payloadB64, secret);
  if (!safeCompareHex(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<ClientTokenPayload>;

    if (
      typeof parsed.clientId !== 'string' ||
      !isValidUuid(parsed.clientId) ||
      typeof parsed.pwdVer !== 'string' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec - parsed.iat > SESSION_MAX_AGE_SECONDS) {
      return null;
    }

    return {
      clientId: parsed.clientId,
      pwdVer: parsed.pwdVer,
      iat: parsed.iat,
    };
  } catch {
    return null;
  }
}

export async function createClientSessionCookie(cliente: {
  id: string;
  senha_hash: string;
}): Promise<void> {
  const token = createClientSessionToken(cliente);
  const cookieStore = await cookies();

  cookieStore.set(CLIENT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearClientSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CLIENT_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentClient(): Promise<ClienteSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CLIENT_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const payload = verifyClientSessionToken(token);
  if (!payload) {
    return null;
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, nome, email_login, senha_hash, ativo
      FROM clientes
      WHERE id = ${payload.clientId}::uuid
      LIMIT 1
    `;

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0] as {
      id: string;
      nome: string;
      email_login: string;
      senha_hash: string;
      ativo: boolean;
    };

    if (!row.ativo) {
      return null;
    }

    if (computePasswordVersion(row.senha_hash) !== payload.pwdVer) {
      return null;
    }

    return {
      id: row.id,
      nome: row.nome,
      email_login: row.email_login,
    };
  } catch (error) {
    console.error('[client-auth getCurrentClient]', error);
    return null;
  }
}
