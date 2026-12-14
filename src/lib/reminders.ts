import { fromISODate, toISODate } from './dates';

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const SHORT_DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Sadece gün söylendiyse hatırlatma saati */
export const DEFAULT_REMINDER_TIME = '09:00';

const p2 = (n: number) => String(n).padStart(2, '0');
export const hhmm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;

/** "2026-12-15" + "10:00" → yerel saatle Date */
export function combine(dateISO: string, time: string) {
  const d = fromISODate(dateISO);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

/**
 * Kişi görevi söylerken gün/saat verdiyse otomatik hatırlatma zamanı.
 *  - gün + saat → o gün o saatte
 *  - sadece saat → bugün (geçtiyse yarın) o saatte
 *  - sadece gün → o gün 09:00 (bugünse ve 09:00 geçtiyse 1 saat sonra)
 *  - hiçbiri → hatırlatma yok
 */
export function autoReminderAt(dueDate: string | null, reminderTime: string | null, now = new Date()): string | null {
  if (!dueDate && !reminderTime) return null;
  if (reminderTime) {
    const day = dueDate ?? toISODate(now);
    let at = combine(day, reminderTime);
    if (!dueDate && at <= now) at = new Date(at.getTime() + 86400000);
    return at > now ? at.toISOString() : null;
  }
  let at = combine(dueDate!, DEFAULT_REMINDER_TIME);
  if (at <= now) {
    if (dueDate !== toISODate(now)) return null; // geçmiş bir gün
    at = roundUp(new Date(now.getTime() + 60 * 60000));
  }
  return at.toISOString();
}

/** Dakikayı 15'in katına yuvarla (yukarı) */
export function roundUp(d: Date, step = 15) {
  const r = new Date(d);
  r.setSeconds(0, 0);
  const m = r.getMinutes();
  const add = (step - (m % step)) % step;
  r.setMinutes(m + add);
  return r;
}

/** "Bugün 19:00", "Yarın 09:00", "Cuma 10:00", "18 Aralık 09:00" */
export function formatReminder(iso: string, now = new Date()) {
  const d = new Date(iso);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
  const label =
    diff === 0
      ? 'Bugün'
      : diff === 1
        ? 'Yarın'
        : diff > 1 && diff < 7
          ? DAYS[d.getDay()]
          : `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : ''}`;
  return `${label} ${hhmm(d)}`;
}

/** Seçicide gösterilecek günler: Bugün, Yarın ve sonraki 5 gün */
export function nextDays(count = 7, now = new Date()) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    return { iso: toISODate(d), label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : DAYS[d.getDay()], sub: `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` };
  });
}

/** Sürgülü gün çarkı için: bugünden itibaren uzun bir gün listesi */
export function dayWheel(count = 730, now = new Date()) {
  const year = now.getFullYear();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    const date = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== year ? ' ' + d.getFullYear() : ''}`;
    const label = i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : `${SHORT_DAYS[d.getDay()]} ${date}`;
    return { iso: toISODate(d), label };
  });
}

/** Hızlı seçenekler */
export function quickPresets(now = new Date()) {
  const list: { label: string; at: Date }[] = [];
  list.push({ label: '1 saat sonra', at: roundUp(new Date(now.getTime() + 60 * 60000)) });
  const evening = combine(toISODate(now), '19:00');
  if (evening.getTime() - now.getTime() > 30 * 60000) list.push({ label: 'Bu akşam', at: evening });
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  list.push({ label: 'Yarın sabah', at: combine(toISODate(tomorrow), '09:00') });
  const sat = new Date(now);
  sat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7 || 7));
  list.push({ label: 'Hafta sonu', at: combine(toISODate(sat), '10:00') });
  return list;
}
