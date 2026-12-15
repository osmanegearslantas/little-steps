/**
 * Basit küfür/argo süzgeci. Asıl kararı yapay zeka verir; bu süzgeç
 *  - yapay zekaya hiç ulaşılamadığında (yerel düzenleme),
 *  - yapay zeka bir şeyi kaçırırsa (son kontrol),
 *  - metin tamamen küfürse (yapay zekaya hiç sormadan)
 * devreye girer.
 *
 * Kelimeler tek tek karşılaştırılır, böylece "götürmek", "sikke", "boks" gibi
 * masum kelimeler yanlışlıkla engellenmez.
 */

/** Kelimenin tamamı bunlardan biriyse küfür/argo sayılır */
const EXACT = new Set([
  'amk', 'aq', 'amq', 'mk', 'mq', 'oç', 'oc', 'sg', 'sktr', 'lan', 'ulan',
  'sik', 'sikik', 'sikim', 'sikimi', 'sikime', 'sikimin', 'sikerim', 'sikeyim', 'sikiyim', 'sikicem', 'sikem',
  'sokayım', 'sokarım', 'sokim',
  'amına', 'amını', 'amın',
  'göt', 'götü', 'götün', 'götüne', 'götünü', 'götten', 'götveren', 'götlek',
  'bok', 'boku', 'boktan', 'bokum', 'boka',
  'ananı', 'anani', 'ananın', 'ananin', 'avradını', 'bacını',
  'piç', 'piçi', 'puşt', 'pust',
  'yarak', 'yarrak', 'yarağı', 'yarrağı',
  'mal', 'salak', 'aptal', 'gerizekalı', 'gerizekali', 'dangalak',
  // Türkçe karakter olmadan / kısaltılmış yazılanlar
  'amina', 'amini', 'amk', 'amq', 'aq', 'mına', 'skm', 'sktr', 'siq', 'sikm', 'sikmek',
  'gotu', 'gotun', 'gotune', 'gotunu', 'gotten', 'yarak', 'yarragi', 'yaragi',
  'koyim', 'koyayım', 'koyayim', 'koyarım', 'koyarim',
  'hıyar', 'hiyar', 'öküz', 'eşek', 'esek', 'ayı', 'angut', 'hödük', 'hoduk', 'dümbük', 'dumbuk',
  'sürtük', 'surtuk', 'kaltak', 'şıllık', 'sillik', 'pezo', 'yavşak', 'yavsak', 'kahpe', 'it',
]);

/** Bu köklerle başlayan kelimeler küfür/argo sayılır (masum kelimelerle karışmayan kökler) */
const STEMS = [
  'siktir', 'sikti', 'sikey', 'siker', 'sikiş', 'sikis', 'sikko',
  'amcık', 'amcik', 'amına',
  'orospu', 'pezeven', 'yavşa', 'yavsa', 'şerefsiz', 'serefsiz', 'kahpe', 'gavat', 'ibne',
  'yarrak', 'dalyarak', 'dallama', 'gerizekal', 'piçlik', 'piclik', 'salaklı', 'aptallı',
  'hassiktir', 'hasiktir', 'aminakoy', 'amınakoy', 'aminako', 'amınako', 'amk', 'sikik', 'sikim', 'siktig', 'siktiğ',
  'oruspu', 'orosp', 'pezevenk', 'yavşak', 'yavsak', 'kaltak', 'sürtük', 'surtuk', 'şerefsiz', 'serefsiz', 'haysiyetsiz',
  'götver', 'gotver', 'götlek', 'gotlek', 'ibne', 'puşt', 'pust', 'dingil', 'dangalak', 'mankafa', 'ahmak',
];

// "mal" tek başına "eşya/mal almak" anlamında da kullanılır; sadece hakaret kalıbında say
const CONTEXT_ONLY = new Set(['mal', 'öküz', 'eşek', 'esek', 'ayı', 'it', 'hıyar', 'hiyar', 'koyim', 'koyayım', 'koyayim', 'koyarım', 'koyarim']);

const words = (text: string) =>
  text
    .toLocaleLowerCase('tr-TR')
    .split(/[^\p{L}]+/u)
    .filter(Boolean);

function isBadWord(w: string, prev?: string) {
  if (CONTEXT_ONLY.has(w)) {
    // "koyayım" sadece küfür kalıbında ("ağzına koyayım"); hayvan adları sadece hakaret kalıbında ("seni eşek")
    if (/^koy/.test(w)) return !!prev && /^(a[mğ]ı?na|amina|ağzına|agzina|mına|mina)$/.test(prev);
    return prev === 'seni' || prev === 'sen' || prev === 'ne' || prev === 'bu' || prev === 'şu' || prev === 'su';
  }
  return EXACT.has(w) || STEMS.some((s) => w.startsWith(s));
}

export function countBadWords(text: string) {
  const ws = words(text);
  let bad = 0;
  ws.forEach((w, i) => {
    if (isBadWord(w, ws[i - 1])) bad++;
  });
  return { bad, total: ws.length };
}

export function hasProfanity(text: string) {
  return countBadWords(text).bad > 0;
}

/** Metnin çoğu küfürse (veya neredeyse hiç başka bir şey yoksa) yapay zekaya hiç sormaya gerek yok */
export function isMostlyProfanity(text: string) {
  const { bad, total } = countBadWords(text);
  return bad > 0 && (total <= 3 || bad / total >= 0.4);
}

/** Ekranda gösterirken küfürleri yıldızla gizle: "amk" → "a**" */
export function maskProfanity(text: string) {
  let prev: string | undefined;
  return text.replace(/\p{L}+/gu, (w) => {
    const low = w.toLocaleLowerCase('tr-TR');
    const bad = isBadWord(low, prev);
    prev = low;
    return bad ? w[0] + '*'.repeat(Math.max(2, w.length - 1)) : w;
  });
}

/** Soru cümlesi mi? ("Türkiye'nin başkenti ne", "hava nasıl") — yerel düzenlemede görev yapılmaz */
export function looksLikeQuestion(text: string) {
  return /\?\s*$/.test(text) || /(^|\s)(ne|nedir|kimdir|kim|neden|niye|niçin|nasıl|nerede|kaç|mı|mi|mu|mü)\s*$/i.test(text.trim());
}
