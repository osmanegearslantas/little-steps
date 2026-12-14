import type { Task } from '../types';

export const FOCUS_MAX_MIN = 180;

/** Önerilen süre: kalan adımların toplamı, 5'in katına yuvarlanır (5–180 dk) */
export function suggestedMinutes(task: Task) {
  const left = task.steps.filter((s) => !s.done).reduce((a, s) => a + s.minutes, 0) || 25;
  return Math.min(FOCUS_MAX_MIN, Math.max(5, Math.ceil(left / 5) * 5));
}

/** 1500000 → "25:00", 3725000 → "1:02:05" */
export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p2 = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p2(m)}:${p2(s)}` : `${p2(m)}:${p2(s)}`;
}
