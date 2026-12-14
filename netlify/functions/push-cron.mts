/**
 * Her dakika çalışır: zamanı gelen hatırlatmaları telefonlara bildirim olarak gönderir.
 */
import { getStore } from '@netlify/blobs';
import { sendDue, type KV } from '../../server/push.ts';

export default async () => {
  const store = getStore({ name: 'little-steps-push', consistency: 'strong' }) as unknown as KV;
  // VAPID "subject": sitenin adresi (Netlify URL değişkeni)
  const subject = process.env.URL ?? 'https://dainty-scone-79e24d.netlify.app';
  const result = await sendDue(store, { subject });
  if (result.sent || result.removed) console.log('[push-cron]', JSON.stringify(result));
};

export const config = { schedule: '* * * * *' };
