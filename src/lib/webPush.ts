import { dict } from '../i18n';
/**
 * Web bildirimleri (Ana Ekrana eklenmiş web uygulaması için).
 *
 * iPhone'da (iOS 16.4+) sadece "Ana Ekrana Ekle" ile kurulmuş uygulama bildirim alabilir.
 * Akış: kullanıcı "Bildirimleri aç"a basar → izin → tarayıcı aboneliği → sunucuya
 * yaklaşan hatırlatmalar gönderilir → Netlify her dakika zamanı geleni yollar.
 */
import { Platform } from 'react-native';
import type { Task } from '../types';
import { isArtifact } from './claudeHost';
import { isServerless } from './directKey';

export type PushStatus =
  | 'unsupported' // bu tarayıcıda yok
  | 'needs-install' // iPhone: önce Ana Ekrana Ekle
  | 'available' // açılabilir
  | 'enabled' // açık
  | 'denied'; // izin reddedildi

const ENABLED_KEY = 'little-steps/push-enabled';
const API = '/api/push';

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && !isArtifact();

export function isIOS() {
  if (!isWeb) return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  if (!isWeb) return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

// Vercel'de bildirim sunucusu yok (sadece yapay zeka fonksiyonu var)
const supported = () => isWeb && !isServerless() && !/\.vercel\.app$/i.test(location.hostname) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export function pushStatus(): PushStatus {
  if (!isWeb) return 'unsupported';
  if (isIOS() && !isStandalone()) return 'needs-install';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && localStorage.getItem(ENABLED_KEY) === '1') return 'enabled';
  return 'available';
}

const b64ToBytes = (b64: string) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (existing) return existing;
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  return navigator.serviceWorker.ready;
}

async function subscription(create: boolean) {
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) {
    const res = await fetch(`${API}?a=key`);
    if (!res.ok) throw new Error('Sunucu anahtarı alınamadı');
    const { publicKey } = (await res.json()) as { publicKey: string };
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  }
  return sub;
}

/** Sunucuya gönderilecek hatırlatmalar */
function reminderPayload(tasks: Task[]) {
  const now = Date.now();
  return tasks
    .filter((t) => !t.done && t.reminderAt && new Date(t.reminderAt).getTime() > now - 60_000)
    .map((t) => ({
      id: t.id,
      at: t.reminderAt!,
      title: `${t.emoji} ${t.title}`,
      body: dict().reminders.nextStep(t.steps.find((s) => !s.done)?.title ?? t.title),
    }));
}

let lastSent = '';
/** Deneme bildirimi: gönderilene kadar sonraki eşitlemelerde de listede kalsın */
let pendingTest: { id: string; at: string; title: string; body: string } | null = null;

function withPendingTest<T>(reminders: T[]) {
  if (pendingTest && new Date(pendingTest.at).getTime() < Date.now() - 60_000) pendingTest = null;
  return pendingTest ? [...reminders, pendingTest] : reminders;
}

/** Görevler değiştikçe çağrılır: bildirim açıksa hatırlatmaları sunucuyla eşitle */
export async function syncPush(tasks: Task[], force = false) {
  if (pushStatus() !== 'enabled') return;
  const reminders = withPendingTest(reminderPayload(tasks));
  const signature = JSON.stringify(reminders);
  if (!force && signature === lastSent) return;
  try {
    const sub = await subscription(true);
    if (!sub) return;
    const res = await fetch(`${API}?a=sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), reminders }),
    });
    if (res.ok) lastSent = signature;
  } catch (e) {
    console.warn('[push] eşitlenemedi', e);
  }
}

/** "Bildirimleri aç" düğmesi (kullanıcının dokunuşuyla çağrılmalı) */
export async function enablePush(tasks: Task[]): Promise<PushStatus> {
  const status = pushStatus();
  if (status === 'needs-install' || status === 'unsupported') return status;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'available';
  await subscription(true);
  localStorage.setItem(ENABLED_KEY, '1');
  await syncPush(tasks, true);
  return 'enabled';
}

export async function disablePush() {
  if (!supported()) return;
  try {
    const sub = await subscription(false);
    if (sub) {
      await fetch(`${API}?a=unsubscribe`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
  } finally {
    localStorage.removeItem(ENABLED_KEY);
    lastSent = '';
  }
}

/** Deneme bildirimi: ~1 dakika sonra telefona bir bildirim gelir */
export async function sendTestPush(tasks: Task[]) {
  const sub = await subscription(true);
  if (!sub) throw new Error('Abonelik yok');
  pendingTest = {
    id: 'test-' + Date.now(),
    at: new Date(Date.now() + 30_000).toISOString(),
    title: '🐰 Little Steps ADHD',
    body: dict().reminders.testBody,
  };
  const reminders = withPendingTest(reminderPayload(tasks));
  const res = await fetch(`${API}?a=sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON(), reminders }),
  });
  if (!res.ok) throw new Error('Sunucu hatası');
  lastSent = '';
}
