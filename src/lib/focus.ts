import { dict } from '../i18n';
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

/**
 * Seçilen toplam süreyi adımlara, yapay zekanın verdiği tahminlerle orantılı dağıtır.
 * Toplamı her zaman tam seçilen süreye eşittir.
 *  - Süre adım sayısından fazlaysa tam dakika olarak (her adım en az 1 dk)
 *  - Değilse 5 saniyelik dilimlerle (ör. 1 dk / 4 adım → 15 sn)
 */
export function planStepTimes(weights: number[], totalMinutes: number): string[] {
  const n = weights.length;
  if (n === 0) return [];
  const w = weights.map((x) => (x > 0 ? x : 1));
  const sum = w.reduce((a, b) => a + b, 0);
  const wholeMinutes = totalMinutes >= n;
  const unit = wholeMinutes ? 60 : 5; // saniye
  const units = Math.round((totalMinutes * 60) / unit);
  const min = 1; // her adıma en az 1 dilim (1 dk ya da 5 sn)
  const raw = w.map((x) => (x / sum) * units);
  const alloc = raw.map((r) => Math.max(min, Math.floor(r)));
  let diff = units - alloc.reduce((a, b) => a + b, 0);
  // eksik kaldıysa: küsuratı en büyük olanlara ekle
  const byRemainder = raw.map((r, i) => i).sort((i, j) => raw[j] - Math.floor(raw[j]) - (raw[i] - Math.floor(raw[i])));
  for (let k = 0; diff > 0; k = (k + 1) % n, diff--) alloc[byRemainder[k]]++;
  // fazla olduysa: en uzun adımlardan düş
  while (diff < 0) {
    const i = alloc.indexOf(Math.max(...alloc));
    if (alloc[i] <= min) break;
    alloc[i]--;
    diff++;
  }
  return alloc.map((u) => formatStepTime(u * unit));
}

function formatStepTime(sec: number) {
  const t = dict().dates;
  if (sec < 60) return t.sec(Math.max(sec, 5));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? t.minSec(m, s) : dict().common.min(m);
}
