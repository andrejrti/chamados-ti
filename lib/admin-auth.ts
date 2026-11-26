import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const ADMIN_COOKIE_NAME = 'helpdesk_admin_session';
const SESSION_PAYLOAD = 'helpdesk-admin-session-v1';

export function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !password.trim()) {
    return null;
  }
  return password;
}

export function computeAdminSessionToken(password: string): string {
  return createHmac('sha256', password).update(SESSION_PAYLOAD).digest('hex');
}

function safeCompare(a: string, b: string): boolean {
  const digestA = createHash('sha256').update(a).digest();
  const digestB = createHash('sha256').update(b).digest();
  return timingSafeEqual(digestA, digestB);
}

export function verifyAdminPassword(input: string): boolean {
  const expected = getAdminPassword();
  if (!expected) {
    return false;
  }
  return safeCompare(input, expected);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const expected = getAdminPassword();
  if (!expected) {
    return false;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return false;
  }

  const expectedToken = computeAdminSessionToken(expected);
  return safeCompare(token, expectedToken);
}

export async function createAdminSessionCookie(): Promise<void> {
  const password = getAdminPassword();
  if (!password) {
    throw new Error('ADMIN_PASSWORD não configurada no servidor.');
  }

  const token = computeAdminSessionToken(password);
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 dias
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}
