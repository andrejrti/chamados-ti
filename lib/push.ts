import { sendNotification, setVapidDetails } from 'web-push';
import { getDb } from './db';
import { isValidUuid } from './validation';

interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

function getVapidConfig(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || 'mailto:suporte@seudominio.com';

  if (!publicKey || !privateKey) {
    return null;
  }

  return { publicKey, privateKey, subject };
}

export async function notificarCliente(
  clienteId: string,
  titulo: string,
  mensagem: string,
  url = '/'
): Promise<{ sent: number; removed: number }> {
  if (!isValidUuid(clienteId)) {
    return { sent: 0, removed: 0 };
  }

  const vapid = getVapidConfig();
  if (!vapid) {
    console.warn(
      '[push] Chaves VAPID não configuradas; notificação push ignorada.'
    );
    return { sent: 0, removed: 0 };
  }

  try {
    setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

    const sql = getDb();
    const rows = await sql`
      SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
      FROM push_subscriptions ps
      INNER JOIN clientes cl ON cl.id = ps.cliente_id
      WHERE ps.cliente_id = ${clienteId}::uuid
        AND cl.ativo = true
    `;

    if (rows.length === 0) {
      return { sent: 0, removed: 0 };
    }

    const subscriptions = rows as PushSubscriptionRow[];
    const payload = JSON.stringify({
      title: titulo,
      body: mensagem,
      url,
      tag: `helpdesk-${clienteId}-${url}`,
    });

    const expiredIds: string[] = [];
    let sent = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            payload
          );
          sent += 1;
        } catch (err) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;

          if (statusCode === 410 || statusCode === 404) {
            expiredIds.push(sub.id);
          } else {
            console.error('[push] Erro ao enviar notificação:', err);
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      await sql`
        DELETE FROM push_subscriptions
        WHERE id = ANY(${expiredIds}::uuid[])
      `;
    }

    return { sent, removed: expiredIds.length };
  } catch (error) {
    console.error('[push notificarCliente]', error);
    return { sent: 0, removed: 0 };
  }
}
