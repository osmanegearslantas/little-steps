import type { DraftTask, OrganizeResult, Priority } from '../types';
import { loadSample } from './claudeHost';
import { organizeLocally } from './localOrganizer';
import { buildOrganizePrompt } from './prompt';

/**
 * Sunucu adresi .env dosyasından gelir:  EXPO_PUBLIC_API_URL=https://senin-sunucun.com
 * API anahtarı ASLA uygulamada durmaz; sadece sunucuda durur.
 */
const API_URL = process.env.EXPO_PUBLIC_API_URL;

const minDelay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Yapay zekadan gelen cevabı uygulamanın beklediği şekle zorlar. */
export function normalizeTasks(raw: unknown): DraftTask[] {
  const list = (raw as { tasks?: unknown })?.tasks;
  if (!Array.isArray(list)) return [];
  const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const isTime = (v: unknown): v is string => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);
  return list
    .map((t: any): DraftTask | null => {
      const title = typeof t?.title === 'string' ? t.title.trim().slice(0, 80) : '';
      if (!title) return null;
      const steps = (Array.isArray(t.steps) ? t.steps : [])
        .map((s: any) => ({
          title: typeof s?.title === 'string' ? s.title.trim().slice(0, 120) : '',
          minutes: Math.max(1, Math.min(240, Math.round(Number(s?.minutes) || 5))),
        }))
        .filter((s: { title: string }) => s.title)
        .slice(0, 8);
      return {
        title,
        emoji: typeof t.emoji === 'string' && t.emoji.length <= 8 ? t.emoji : '✨',
        priority: (['low', 'medium', 'high'] as Priority[]).includes(t.priority) ? t.priority : 'medium',
        dueDate: isDate(t.dueDate) ? t.dueDate : null,
        reminderTime: isTime(t.reminderTime) ? t.reminderTime : null,
        steps: steps.length ? steps : [{ title, minutes: 10 }],
      };
    })
    .filter((t): t is DraftTask => t !== null)
    .slice(0, 12);
}

export async function organizeTasks(transcript: string): Promise<OrganizeResult> {
  const started = Date.now();
  const now = new Date();

  // 1) claude.ai prototipi: Claude'a doğrudan sor
  const sample = await loadSample();
  if (sample) {
    try {
      const tasks = normalizeTasks(await sample.json(buildOrganizePrompt(transcript, now), { modelTier: 'default' }));
      if (tasks.length) return { tasks, source: 'ai' };
    } catch (e) {
      console.warn('[organize] Claude cevap vermedi, yerel düzenleyiciye geçiliyor', e);
    }
  }

  // 2) Telefon: kendi sunucumuz üzerinden Claude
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
      const tasks = normalizeTasks(await res.json());
      if (tasks.length) return { tasks, source: 'ai' };
    } catch (e) {
      console.warn('[organize] sunucuya ulaşılamadı, yerel düzenleyiciye geçiliyor', e);
    }
  }

  // 3) Yedek: kurallı yerel düzenleyici
  const tasks = organizeLocally(transcript, now);
  await minDelay(Math.max(0, 1800 - (Date.now() - started)));
  return { tasks, source: 'local' };
}
