/**
 * Yedek (çevrimdışı) düzenleyici.
 * Sunucu adresi ayarlı değilse veya sunucuya ulaşılamazsa, sesli notu
 * basit kurallarla görevlere ve küçük adımlara böler. Asıl akıllı bölme işini
 * sunucudaki Claude yapar (server/ klasörüne bakın).
 */
import type { DraftTask, Priority } from '../types';
import { toISODate } from './dates';
import { dict, getLang } from '../i18n';

type Template = { match: RegExp; emoji: string; steps: [string, number][] };

const TEMPLATES: Template[] = [
  {
    match: /fatura|(?<!\p{L})öde(?!v)|(?<!\p{L})kira(?!z)|aidat|vergi|borç/iu,
    emoji: '💸',
    steps: [['Ödeme uygulamasını ya da siteyi aç', 2], ['Tutarı ve son tarihi kontrol et', 3], ['Ödemeyi yap', 5], ['Dekontu kaydet', 2]],
  },
  {
    match: /(?<!\p{L})ara(y[aı]|ma[mk]|dı|sam|ma(?!\p{L}))|telefon/iu,
    emoji: '📞',
    steps: [['Sessiz bir köşe bul', 2], ['Konuşacağın 2 maddeyi not al', 3], ['Numarayı çevir', 1], ['Çıkan sonucu kısaca not et', 2]],
  },
  {
    match: /market|alışveriş|satın al|sipariş|(?<!\p{L})al(mam|mak|ayım|malıyım|acağım)?(?!\p{L})/iu,
    emoji: '🛒',
    steps: [['Dolaba ve mutfağa hızlıca bak', 3], ['Eksikleri telefona listele', 4], ['Markete git ya da online sipariş ver', 20], ['Aldıklarını yerleştir', 8]],
  },
  {
    match: /temizl|topla(?!nt)|çamaşır|bulaşık|süpür|düzenle|(?<!\p{L})oda/iu,
    emoji: '🧺',
    steps: [['5 dakikalık sayaç kur', 1], ['Tek bir alan seç (ör. masa)', 1], ['Çöpleri at', 4], ['Eşyaları yerine koy', 8], ['Bitirince kendine küçük bir ödül ver', 2]],
  },
  {
    match: /mail|e-posta|eposta|mesaj|(?<!\p{L})yaz(mam|mak)|cevap/iu,
    emoji: '✉️',
    steps: [['Yeni bir taslak aç', 1], ['3 cümlelik ilk hali yaz', 5], ['Bir kez oku', 2], ['Gönder', 1]],
  },
  {
    match: /ödev|proje|sunum|rapor|(?<!\p{L})tez|çalış|sınav|(?<!\p{L})ders|(?<!\p{L})oku|ingilizce|İngilizce|kurs/iu,
    emoji: '📚',
    steps: [['Gerekli dosyaları ve kaynakları aç', 3], ['Sadece 10 dakika başla', 10], ['Yapılacak bölümleri listele', 5], ['İlk bölümü bitir', 25], ['5 dakika mola ver', 5]],
  },
  {
    match: /doktor|randevu|hastane|(?<!\p{L})diş|eczane|ilaç/iu,
    emoji: '🩺',
    steps: [['Uygun gün ve saatleri düşün', 2], ['Randevu sistemine gir ya da ara', 5], ['Randevuyu takvime ekle', 2]],
  },
  {
    match: /spor|yürüyüş|(?<!\p{L})koş|egzersiz|yoga|salon/iu,
    emoji: '🏃',
    steps: [['Spor kıyafetlerini giy', 3], ['Su şişeni doldur', 1], ['İlk 5 dakikayı yap', 5], ['Kalanını tamamla', 20]],
  },
  {
    match: /yemek|pişir|kahvaltı|akşam yemeği/i,
    emoji: '🍳',
    steps: [['Ne yapacağına karar ver', 3], ['Malzemeleri tezgaha çıkar', 4], ['Pişir', 25], ['Mutfağı hızlıca topla', 5]],
  },
];

const DEFAULT: Omit<Template, 'match'> = {
  emoji: '✨',
  steps: [['İhtiyacın olanları hazırla', 3], ['İlk küçük adımı at (5 dk)', 5], ['İşin ana kısmını yap', 15], ['Bitti olarak işaretle ve havucunu al', 1]],
};

const FILLERS = /(^|\s)(şey|yani|hmm+|ıı+|eee+|işte|aslında|galiba|herhalde|falan|filan)(?=[\s,.]|$)/gi;
const NEED = /\s*(lazım|gerek(iyor)?|gerekli|olmalıyım|etmeliyim|yapmalıyım|unutmamalıyım|unutmayayım)\.?$/i;

const DAY_NAMES: Record<string, number> = {
  pazar: 0, pazartesi: 1, salı: 2, sali: 2, çarşamba: 3, carsamba: 3, perşembe: 4, persembe: 4, cuma: 5, cumartesi: 6,
};

function detectDue(text: string, now: Date): string | null {
  const t = text.toLocaleLowerCase('tr');
  const d = new Date(now);
  if (/bugün|bu akşam|bu sabah|şimdi/.test(t)) return toISODate(d);
  if (/obür gün|öbür gün|ertesi gün/.test(t)) {
    d.setDate(d.getDate() + 2);
    return toISODate(d);
  }
  if (/\byarın/.test(t)) {
    d.setDate(d.getDate() + 1);
    return toISODate(d);
  }
  if (/hafta ?sonu/.test(t)) {
    const add = (6 - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + add);
    return toISODate(d);
  }
  // En uzun eşleşme önce (pazartesi > pazar, cumartesi > cuma)
  const names = Object.keys(DAY_NAMES).sort((a, b) => b.length - a.length);
  for (const name of names) {
    if (new RegExp(`(^|\\s)${name}`).test(t)) {
      const target = DAY_NAMES[name];
      const add = (target - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + add);
      return toISODate(d);
    }
  }
  return null;
}

function detectTime(text: string): string | null {
  const m = text.match(/\b(?:saat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)\b/) || text.match(/\bsaat\s*([01]?\d|2[0-3])\b/i);
  if (m) return `${m[1].padStart(2, '0')}:${(m[2] ?? '00').padStart(2, '0')}`;
  if (/sabah/i.test(text)) return '09:00';
  if (/öğle/i.test(text)) return '12:30';
  if (/akşam/i.test(text)) return '19:00';
  return null;
}

function detectPriority(text: string, due: string | null, now: Date): Priority {
  if (/acil|hemen|önemli|kesin|mutlaka|son gün/i.test(text)) return 'high';
  if (due === toISODate(now)) return 'high';
  if (/bir ara|vakit olursa|boş zaman|belki/i.test(text)) return 'low';
  return 'medium';
}

/** Son fiili emir kipine çevirir: "ödemem" → "öde", "toplamalıyım" → "topla", "arayacağım" → "ara" */
function toImperative(t: string) {
  const words = t.split(' ');
  const last = words[words.length - 1];
  let v = last
    .replace(/m[ae]l[ıi]y[ıi]m$/i, '')
    .replace(/y?[ae]ca[ğk][ıi]m$/i, '')
    .replace(/y?[ae]ce[ğk]im$/i, '')
    .replace(/m[ae]m$/i, '');
  if (v !== last && /d$/.test(v) && /(gid|ed)$/i.test(v)) v = v.slice(0, -1) + 't';
  if (v.length < 2) return t;
  words[words.length - 1] = v;
  return words.join(' ');
}

function cleanTitle(raw: string) {
  let t = raw.replace(FILLERS, '$1').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(ve|bir de|ayrıca|sonra|daha sonra|bi de|bide|ondan sonra)\s+/i, '');
  t = t.replace(NEED, '');
  // Tarih/saat bilgisi ayrı etiket olarak gösterildiği için başlıktan çıkar
  t = t.replace(/^(bugün|yarın|öbür gün|hafta ?sonu|bu akşam|bu sabah|(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)( günü)?)( (sabah|öğlen?|akşam))?\s+/i, '');
  t = t.replace(/[.,;!?]+$/, '').trim();
  t = toImperative(t);
  if (!t) return '';
  return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1);
}

export function splitIntoClauses(text: string): string[] {
  return text
    .replace(/\n+/g, '. ')
    // "...toplamalıyım ve sunumu hazırlamam gerek" → iki ayrı görev
    .replace(/(m[ae]l[ıi]y[ıi]m|[ae]ca[ğk][ıi]m|[ae]ce[ğk]im|lazım|gerek(iyor)?)\s+ve\s+/gi, '$1. ')
    // Noktalama olmadan söylenenler: "...ödemem lazım cuma annemi arayacağım" → iki ayrı görev
    .replace(/(m[ae]l[ıi]y[ıi]m|[ae]ca[ğk][ıi]m|[ae]ce[ğk]im|lazım|gerekiyor|gerek|istiyorum)\s+(?=\p{L})/giu, '$1. ')
    .split(/[.!?;]+|,\s*(?:ve\s+)?(?:sonra|bir de|ayrıca)\s+|\s+(?:ve sonra|ondan sonra|daha sonra|bir de|bide|ayrıca)\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 2);
}

export function organizeLocally(transcript: string, now = new Date()): DraftTask[] {
  const clauses = splitIntoClauses(transcript);
  const source = clauses.length ? clauses : transcript.trim() ? [transcript.trim()] : [];
  return source
    .map((clause) => {
      const title = cleanTitle(clause);
      if (!title) return null;
      const tpl =
        getLang() === 'tr'
          ? TEMPLATES.find((t) => t.match.test(clause)) ?? DEFAULT
          : { emoji: '✨', steps: dict().plan.offlineSteps };
      const dueDate = detectDue(clause, now);
      return {
        title,
        emoji: tpl.emoji,
        priority: detectPriority(clause, dueDate, now),
        dueDate,
        reminderTime: detectTime(clause),
        steps: tpl.steps.map(([title, minutes]) => ({ title, minutes })),
      } satisfies DraftTask;
    })
    .filter((t): t is DraftTask => t !== null);
}
