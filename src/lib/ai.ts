import type { DraftTask, OrganizeResult } from '../types';
import { organizeLocally } from './localOrganizer';

/**
 * Sunucu adresi .env dosyasından gelir:  EXPO_PUBLIC_API_URL=https://senin-sunucun.com
 * API anahtarı ASLA uygulamada durmaz; sadece sunucuda durur.
 */
const API_URL = process.env.EXPO_PUBLIC_API_URL;

const minDelay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function organizeTasks(transcript: string): Promise<OrganizeResult> {
  const started = Date.now();
  const now = new Date();

  if (API_URL) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(`${API_URL.replace(/\/$/, '')}/organize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: transcript,
          now: now.toISOString(),
          localDate: now.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { tasks: DraftTask[] };
      if (Array.isArray(data.tasks) && data.tasks.length) return { tasks: data.tasks, source: 'ai' };
    } catch (e) {
      console.warn('[organize] sunucuya ulaşılamadı, yerel düzenleyiciye geçiliyor', e);
    }
  }

  const tasks = organizeLocally(transcript, now);
  // Düşünme animasyonu bir an görünsün diye küçük bir bekleme
  await minDelay(Math.max(0, 1800 - (Date.now() - started)));
  return { tasks, source: 'local' };
}
