import { dict, locale } from '../i18n';

/** Seçili dilde tarih parçaları (Intl): gün adı, "14 Aralık" gibi gün+ay */
export const weekdayName = (d: Date, style: 'long' | 'short' = 'long') => new Intl.DateTimeFormat(locale(), { weekday: style }).format(d);
export const dayMonth = (d: Date, withYear = false, month: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(locale(), { day: 'numeric', month, ...(withYear ? { year: 'numeric' } : {}) }).format(d);

export const toISODate = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const fromISODate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function longToday(d = new Date()) {
  const s = new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  return s.charAt(0).toLocaleUpperCase(locale()) + s.slice(1);
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  const t = dict().dates;
  if (h < 6) return t.night;
  if (h < 12) return t.morning;
  if (h < 18) return t.afternoon;
  return t.evening;
}

/** "Bugün", "Yarın", "Cuma", "18 Aralık". kind: renk için (gecikti / bugün) */
export function friendlyDue(iso: string | null): { label: string; kind: 'overdue' | 'today' | 'later' } | null {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = fromISODate(iso);
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  const t = dict().dates;
  if (diff < 0) return { label: t.overdue, kind: 'overdue' };
  if (diff === 0) return { label: t.today, kind: 'today' };
  if (diff === 1) return { label: t.tomorrow, kind: 'later' };
  if (diff < 7) return { label: weekdayName(d), kind: 'later' };
  return { label: dayMonth(d), kind: 'later' };
}

export function formatMinutes(min: number) {
  const t = dict();
  if (min < 60) return t.common.min(min);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t.dates.hoursMin(h, m) : t.dates.hours(h);
}
