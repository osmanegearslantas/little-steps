/**
 * Web bildirimi uç noktası: /api/push?a=key | sync | unsubscribe
 *  GET  ?a=key          → { publicKey }  (telefonun abone olması için)
 *  POST ?a=sync         { subscription, reminders } → kaydet
 *  POST ?a=unsubscribe  { endpoint } → sil
 */
import { getStore } from '@netlify/blobs';
import { cleanReminders, getVapid, removeDevice, syncDevice, validSubscription, type KV } from '../../server/push.ts';

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export default async (req: Request) => {
  const store = getStore({ name: 'little-steps-push', consistency: 'strong' }) as unknown as KV;
  const action = new URL(req.url).searchParams.get('a');
  try {
    if (req.method === 'GET' && action === 'key') {
      const { publicKey } = await getVapid(store);
      return json(200, { publicKey });
    }
    if (req.method !== 'POST') return json(405, { error: 'Desteklenmeyen istek' });
    const raw = await req.text();
    if (raw.length > 64 * 1024) return json(413, { error: 'Çok büyük' });
    const body = JSON.parse(raw || '{}') as { subscription?: unknown; reminders?: unknown; endpoint?: unknown };

    if (action === 'sync') {
      if (!validSubscription(body.subscription)) return json(400, { error: 'Geçersiz abonelik' });
      const r = await syncDevice(store, body.subscription, cleanReminders(body.reminders));
      return json(200, { ok: true, scheduled: r.count });
    }
    if (action === 'unsubscribe') {
      if (typeof body.endpoint !== 'string') return json(400, { error: 'Geçersiz' });
      await removeDevice(store, body.endpoint);
      return json(200, { ok: true });
    }
    return json(404, { error: 'Bilinmeyen işlem' });
  } catch (e) {
    console.error('[push]', e);
    return json(500, { error: 'Sunucu hatası' });
  }
};
