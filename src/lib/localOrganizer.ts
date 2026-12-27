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
    match: /(?<!\p{L})ara(y[aı]|ma[mk]|dı|sam|ma)?(?!\p{L})|(?<!\p{L})ara(y[aı]|ma[mk])|telefon/iu,
    emoji: '📞',
    steps: [['Sessiz bir köşe bul', 2], ['Konuşacağın 2 maddeyi not al', 3], ['Numarayı çevir', 1], ['Çıkan sonucu kısaca not et', 2]],
  },
  {
    match: /market|alışveriş|satın al|sipariş|(?<!randevu\s)(?<!\p{L})al(mam|mak|ayım|malıyım|acağım)?(?!\p{L})/iu,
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
const NEED = /\s*(lazım|gerek(iyor)?|gerekli|şart|istiyorum|istiyom|olmalıyım|etmeliyim|yapmalıyım|unutmamalıyım|unutmayayım)\.?$/i;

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
    if (new RegExp(`(^|\\s)${name}((ya|ye)?(?!\\p{L})|'| günü)`, 'u').test(t)) {
      const target = DAY_NAMES[name];
      const add = (target - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + add);
      return toISODate(d);
    }
  }
  return null;
}

function detectTime(text: string): string | null {
  // Sadece açıkça söylenen saat: "saat 3'te", "15:30", "bu akşam", "yarın sabah"
  const m = text.match(/(?<!\p{L})(?:saat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d)/u) || text.match(/(?<!\p{L})saat\s*([01]?\d|2[0-3])(?!\d)/iu);
  if (m) {
    let h = Number(m[1]);
    // "saat 3" gündüz söylenir: akşam/öğleden sonra denmişse ya da 1–7 arasıysa öğleden sonra say
    if (h >= 1 && h <= 7 && !/sabah/i.test(text)) h += 12;
    if (/akşam|gece|öğleden sonra/i.test(text) && h < 12) h += 12;
    return `${String(h % 24).padStart(2, '0')}:${(m[2] ?? '00').padStart(2, '0')}`;
  }
  const when = /(bu|yarın|öbür gün|pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)( günü)?\s+/i.source;
  if (new RegExp(`${when}sabah`, 'i').test(text)) return '09:00';
  if (new RegExp(`${when}öğle`, 'i').test(text)) return '12:30';
  if (new RegExp(`${when}akşam(?!\\s*yeme)`, 'i').test(text)) return '19:00';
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
  const keepNoun = /^(yemek|ekmek|kaymak|çakmak|parmak|kıymak|ilaç)$/i.test(last);
  let v = keepNoun
    ? last
    : last
        .replace(/m[ae]l[ıi]y[ıi]m$/i, '')
        .replace(/y?[ae]ca[ğk][ıi]m$/i, '')
        .replace(/y?[ae]ce[ğk]im$/i, '')
        .replace(/y?[ae]c[ae]k$/i, '')
        .replace(/y?[aeıiuü]?c[ae]m$/i, '')
        .replace(/y?[ıiuü]p$/i, '')
        .replace(/m[ae][mk]$/i, '');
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
  // Saat ve "…'e kadar" da ayrı etiket olarak görünür
  t = t.replace(/(^|\s)(saat\s*)?([01]?\d|2[0-3])[:.][0-5]\d(['’]?(te|ta|de|da|e|a))?(?=\s|$)/giu, '$1');
  t = t.replace(/(^|\s)saat\s*([01]?\d|2[0-3])(['’]?(te|ta|de|da|e|a))?(?=\s|$)/giu, '$1');
  t = t.replace(/(^|\s)(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar|yarın|hafta ?sonu)(y?[ae])?\s+kadar(?=\s|$)/giu, '$1');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/[.,;!?]+$/, '').trim();
  t = toImperative(t);
  if (!t) return '';
  return t.charAt(0).toLocaleUpperCase('tr') + t.slice(1);
}

// Bir görevin bittiğini gösteren fiil sonları: "yapacağım", "yapacam", "gidicem", "toplamalıyım", "istiyorum", "lazım"…
const CLAUSE_END =
  /^(.{2,}(m[ae]l[ıi]y[ıi]m|[ae]ca[ğk][ıi]m|[ae]ce[ğk]im|[aeıiuü]?c[ae]m|[ae]c[ae]k)|istiyorum|istiyom|lazım|gerekiyor|gerek|şart)$/i;
// "okuyup", "toplayıp": ardından yeni bir iş gelir ("gidip/gelip" genelde aynı işin parçası: "gidip ekmek al")
const CONVERB = /^.{2,}[ıiuü]p$/i;
const CONVERB_KEEP = /^(gidip|gelip|kalkıp|oturup|dönüp|girip|çıkıp)$/i;
// "çalışmak ve markete gitmek", "randevu almam ve maile bakmam": "ve" iki işi ayırır
const BEFORE_VE = /^.{2,}(m[ae]k|m[ae]m|m[ae]y[ıi]|m[ae]s[ıi]|m[ae]n[ıi]|[ıiuü]p)$/i;
// Emir kipiyle sıralananlar: "faturayı öde annemi ara", "çamaşırları yıka bulaşıkları yıka"
const IMPERATIVE = new Set(
  ('öde ara yıka al git gel yap topla oku çalış bak temizle hazırla gönder bitir ye uyu ver getir götür düzenle ' +
    'ütüle süpür dök pişir ısmarla yolla ödet bul doldur kaydol başvur yürü izle dinle tekrarla ezberle çöz ' +
    'yatır çek öğren planla ayarla kur ekle sor söyle anlat hallet et').split(' '),
);
const COMMENT_START = /^(çünkü|zaten|çok|cok|ki|hem|yoksa|diye|artık)$/i;
const NOT_AFTER_IMPERATIVE = /^(lazım|gerek|gerekiyor|istiyorum|şart|ve|da|de)$/i;

export function splitIntoClauses(text: string): string[] {
  const prepared = text
    .replace(/\n+/g, '. ')
    .split(/[.!?;]+|,\s*(?:ve\s+)?(?:sonra|bir de|ayrıca)\s+|,\s+|\s+(?:ve sonra|ondan sonra|daha sonra|sonra da|sonra|bir de|bide|bi de|ayrıca|ama|fakat|ancak)\s+/i);
  const out: string[] = [];
  for (const part of prepared) {
    const words = part.trim().split(/\s+/).filter(Boolean);
    let cur: string[] = [];
    const flush = () => {
      if (cur.length) out.push(cur.join(' '));
      cur = [];
    };
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const low = w.toLocaleLowerCase('tr');
      const next = words[i + 1]?.toLocaleLowerCase('tr');
      const prev = cur[cur.length - 1]?.toLocaleLowerCase('tr') ?? '';
      const afterImperative = IMPERATIVE.has(prev) && cur.length >= 2 && !!words[i + 2] && !IMPERATIVE.has(next ?? '');
      if (low === 've' && cur.length && (BEFORE_VE.test(prev) || CLAUSE_END.test(prev) || afterImperative) && next) {
        flush(); // "ve" bırakılır
        continue;
      }
      cur.push(w);
      if (!next) break;
      if (CLAUSE_END.test(low) && !/^(ve|lazım|gerek|gerekiyor)$/.test(next)) flush();
      else if (CONVERB.test(low) && !CONVERB_KEEP.test(low) && cur.length >= 2) flush();
      else if (IMPERATIVE.has(low) && cur.length >= 2 && !NOT_AFTER_IMPERATIVE.test(next)) flush();
    }
    flush();
  }
  // Görev olmayan açıklamaları at: "çünkü sınav var", "çok dağınık", "bugün çok yorgunum"
  const isComment = (seg: string) => {
    const ws = seg.toLocaleLowerCase('tr').split(/\s+/);
    const last = ws[ws.length - 1];
    if (CLAUSE_END.test(last) || IMPERATIVE.has(last) || /^.{2,}m[ae]k$/.test(last)) return false;
    return COMMENT_START.test(ws[0]) || /^.{3,}[ıiuü]m$/.test(last) || /^(var|yok|değil)$/.test(last);
  };
  const clauses = out.map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 2);
  const tasks = clauses.filter((c) => !isComment(c));
  return tasks.length ? tasks : clauses;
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
