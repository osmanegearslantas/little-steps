/**
 * Web bildirimi (Web Push) mantığı — Netlify fonksiyonları kullanır.
 *
 * Telefon "Bildirimleri aç" deyince tarayıcı bir abonelik (subscription) verir.
 * Uygulama bu aboneliği ve yaklaşan hatırlatmaları /api/push/sync'e yollar.
 * Zamanlanmış fonksiyon (push-cron) her dakika zamanı geleni telefona gönderir.
 *
 * Anahtarlar (VAPID) ilk kullanımda otomatik üretilip Netlify Blobs'ta saklanır;
 * kimsenin elle anahtar kopyalaması gerekmez.
 */
import { createHash } from 'node:crypto';
import * as webpush from 'web-push';

/** Netlify Blobs store'unun kullandığımız kısmı (testte sahte store verilebilir) */
export interface KV {
  get(key: string, opts: { type: 'json' }): Promise<unknown>;
  setJSON(key: string, data: unknown, opts?: { onlyIfNew?: boolean }): Promise<unknown>;
  delete(key: string): Promise<void>;
  list(opts?: { prefix?: string }): Promise<{ blobs: { key: string }[] }>;
}

export interface Reminder {
  id: string;
  at: string; // ISO
  title: string;
  body: string;
  sent?: boolean;
}

export interface Device {
  subscription: webpush.PushSubscription;
  reminders: Reminder[];
  updatedAt: string;
}

interface Vapid {
  publicKey: string;
  privateKey: string;
}

/** Sadece bilinen bildirim servislerine istek gönder (başka adreslere değil) */
const PUSH_HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];

export function validSubscription(s: unknown): s is webpush.PushSubscription {
  const sub = s as webpush.PushSubscription;
  if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000) return false;
  if (typeof sub.keys?.p256dh !== 'string' || typeof sub.keys?.auth !== 'string') return false;
  try {
    const u = new URL(sub.endpoint);
    return u.protocol === 'https:' && PUSH_HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

export const deviceKey = (endpoint: string) => 'dev/' + createHash('sha256').update(endpoint).digest('hex').slice(0, 40);

/** VAPID anahtarlarını getir; yoksa üret ve sakla (aynı anda iki istek gelirse ilk yazılan kazanır) */
export async function getVapid(store: KV): Promise<Vapid> {
  const existing = (await store.get('config/vapid', { type: 'json' })) as Vapid | null;
  if (existing?.publicKey) return existing;
  const keys = webpush.generateVAPIDKeys();
  await store.setJSON('config/vapid', keys, { onlyIfNew: true });
  return ((await store.get('config/vapid', { type: 'json' })) as Vapid | null) ?? keys;
}

const MAX_REMINDERS = 60;
const MAX_AHEAD = 90 * 24 * 60 * 60 * 1000;

/** Uygulamadan gelen hatırlatma listesini temizle */
export function cleanReminders(list: unknown, now = Date.now()): Reminder[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((r) => ({
      id: String((r as Reminder)?.id ?? '').slice(0, 64),
      at: String((r as Reminder)?.at ?? ''),
      title: String((r as Reminder)?.title ?? '').slice(0, 120),
      body: String((r as Reminder)?.body ?? '').slice(0, 200),
    }))
    .filter((r) => {
      const t = Date.parse(r.at);
      return r.id && r.title && Number.isFinite(t) && t > now - 60_000 && t < now + MAX_AHEAD;
    })
    .slice(0, MAX_REMINDERS);
}

/** /api/push/sync: aboneliği ve hatırlatmaları kaydet. Daha önce gönderilenleri tekrar gönderme. */
export async function syncDevice(store: KV, subscription: webpush.PushSubscription, reminders: Reminder[]) {
  const key = deviceKey(subscription.endpoint);
  const prev = (await store.get(key, { type: 'json' })) as Device | null;
  const sentIds = new Set((prev?.reminders ?? []).filter((r) => r.sent).map((r) => `${r.id}@${r.at}`));
  const device: Device = {
    subscription,
    reminders: reminders.map((r) => (sentIds.has(`${r.id}@${r.at}`) ? { ...r, sent: true } : r)),
    updatedAt: new Date().toISOString(),
  };
  await store.setJSON(key, device);
  return { key, count: device.reminders.filter((r) => !r.sent).length };
}

export async function removeDevice(store: KV, endpoint: string) {
  await store.delete(deviceKey(endpoint));
}

type Sender = (sub: webpush.PushSubscription, payload: string, opts: webpush.RequestOptions) => Promise<unknown>;

/** Zamanlanmış görev: zamanı gelen hatırlatmaları gönder */
export async function sendDue(store: KV, opts: { subject: string; now?: number; send?: Sender }) {
  const now = opts.now ?? Date.now();
  const send: Sender = opts.send ?? ((s, p, o) => webpush.sendNotification(s, p, o));
  const vapid = await getVapid(store);
  const vapidDetails = { subject: opts.subject, publicKey: vapid.publicKey, privateKey: vapid.privateKey };
  const { blobs } = await store.list({ prefix: 'dev/' });
  let sent = 0;
  let removed = 0;

  for (const { key } of blobs) {
    const device = (await store.get(key, { type: 'json' })) as Device | null;
    if (!device) continue;
    let changed = false;
    let gone = false;
    for (const r of device.reminders) {
      if (r.sent || Date.parse(r.at) > now + 20_000) continue;
      r.sent = true;
      changed = true;
      // 6 saatten eski kaçırılmış hatırlatmayı gönderme
      if (now - Date.parse(r.at) > 6 * 60 * 60 * 1000) continue;
      try {
        await send(device.subscription, JSON.stringify({ title: r.title, body: r.body, tag: r.id, url: '/home' }), {
          vapidDetails,
          TTL: 60 * 60,
          urgency: 'high',
        });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          gone = true; // abonelik iptal edilmiş
          break;
        }
        console.error('[push] gönderilemedi', status, (e as Error).message);
      }
    }
    if (gone) {
      await store.delete(key);
      removed++;
      continue;
    }
    // 2 günden eski gönderilmişleri temizle
    const keep = device.reminders.filter((r) => !(r.sent && now - Date.parse(r.at) > 2 * 24 * 60 * 60 * 1000));
    if (changed || keep.length !== device.reminders.length) {
      device.reminders = keep;
      await store.setJSON(key, device);
    }
  }
  return { devices: blobs.length, sent, removed };
}
