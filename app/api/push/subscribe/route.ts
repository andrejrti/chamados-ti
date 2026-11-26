import { NextRequest, NextResponse } from 'next/server';
import { getCurrentClient } from '@/lib/client-auth';
import { getDb } from '@/lib/db';

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Vary: 'Cookie',
} as const;

interface SubscribePayload {
  endpoint?: unknown;
  keys?: {
    p256dh?: unknown;
    auth?: unknown;
  };
}

function isValidPushEndpoint(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não autenticada.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  let body: SubscribePayload;
  try {
    body = (await request.json()) as SubscribePayload;
  } catch {
    return NextResponse.json(
      { error: 'Corpo JSON inválido.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const endpoint =
    typeof body?.endpoint === 'string' ? body.endpoint.trim() : '';
  const p256dh =
    typeof body?.keys?.p256dh === 'string' ? body.keys.p256dh.trim() : '';
  const auth =
    typeof body?.keys?.auth === 'string' ? body.keys.auth.trim() : '';

  if (
    !endpoint ||
    !isValidPushEndpoint(endpoint) ||
    !p256dh ||
    !auth ||
    endpoint.length > 2000
  ) {
    return NextResponse.json(
      { error: 'Dados da assinatura Web Push são inválidos.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  try {
    const sql = getDb();
    await sql`
      INSERT INTO push_subscriptions (cliente_id, endpoint, p256dh, auth)
      VALUES (${cliente.id}::uuid, ${endpoint}, ${p256dh}, ${auth})
      ON CONFLICT (endpoint)
      DO UPDATE SET
        cliente_id = EXCLUDED.cliente_id,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth,
        criado_em = CURRENT_TIMESTAMP
    `;

    return NextResponse.json(
      { ok: true },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[API /api/push/subscribe POST]', error);
    return NextResponse.json(
      { error: 'Não foi possível salvar a inscrição de notificações.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não autenticada.' },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  let body: { endpoint?: unknown };
  try {
    body = (await request.json()) as { endpoint?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Corpo JSON inválido.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  const endpoint =
    typeof body?.endpoint === 'string' ? body.endpoint.trim() : '';

  if (!endpoint || !isValidPushEndpoint(endpoint) || endpoint.length > 2000) {
    return NextResponse.json(
      { error: 'Endpoint de notificação inválido.' },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }

  try {
    const sql = getDb();
    await sql`
      DELETE FROM push_subscriptions
      WHERE endpoint = ${endpoint}
        AND cliente_id = ${cliente.id}::uuid
    `;

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[API /api/push/subscribe DELETE]', error);
    return NextResponse.json(
      { error: 'Não foi possível remover a inscrição de notificações.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
