import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { ja } from './ja';
import { pt } from './pt';
import { ru } from './ru';
import { tr, type Dict } from './tr';
import { zh } from './zh';

export type { Dict };

/**
 * Uygulama dilleri. `locale`: tarih/saat biçimi ve ses tanıma dili (BCP-47),
 * `english`: yapay zekaya "bu dilde yaz" demek için dilin İngilizce adı.
 */
export const LANGS = [
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷', locale: 'tr-TR', english: 'Turkish' },
  { code: 'en', name: 'English', flag: '🇬🇧', locale: 'en-US', english: 'English' },
  { code: 'es', name: 'Español', flag: '🇪🇸', locale: 'es-ES', english: 'Spanish' },
  { code: 'fr', name: 'Français', flag: '🇫🇷', locale: 'fr-FR', english: 'French' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪', locale: 'de-DE', english: 'German' },
  { code: 'pt', name: 'Português', flag: '🇧🇷', locale: 'pt-BR', english: 'Portuguese (Brazil)' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', locale: 'it-IT', english: 'Italian' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺', locale: 'ru-RU', english: 'Russian' },
  { code: 'zh', name: '简体中文', flag: '🇨🇳', locale: 'zh-CN', english: 'Simplified Chinese' },
  { code: 'ja', name: '日本語', flag: '🇯🇵', locale: 'ja-JP', english: 'Japanese' },
] as const;

export type Lang = (typeof LANGS)[number]['code'];

const DICTS: Record<Lang, Dict> = { tr, en, es, fr, de, pt, it, ru, zh, ja };

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in DICTS;

/** Cihaz dilinden uygulama dili; desteklenmiyorsa İngilizce */
export function detectLang(): Lang {
  try {
    const nav = typeof navigator !== 'undefined' ? (navigator as { language?: string }).language : undefined;
    const loc = nav || Intl.DateTimeFormat().resolvedOptions().locale || 'en';
    const code = loc.slice(0, 2).toLowerCase();
    return isLang(code) ? code : 'en';
  } catch {
    return 'en';
  }
}

// Bileşen dışı yardımcılar (tarih biçimleri, maskot bilgileri, ses tanıma) için geçerli dil.
// Store dil değiştirdiğinde önce bunu günceller, sonra ekranlar yeniden çizilir.
let current: Lang = detectLang();

export const getLang = () => current;
export const setCurrentLang = (l: Lang) => {
  current = l;
  // Web: sayfanın dili (büyük harf çevirisi, ekran okuyucu ve tarayıcı için; ör. "I" Türkçede "İ" olmasın)
  if (typeof document !== 'undefined') document.documentElement.lang = l;
};
/** Geçerli dilin sözlüğü */
export const dict = (): Dict => DICTS[current];
export const dictFor = (l: Lang): Dict => DICTS[l];
/** Geçerli dilin BCP-47 kodu (ör. "tr-TR") */
export const locale = () => LANGS.find((l) => l.code === current)!.locale;
export const langInfo = (l: Lang = current) => LANGS.find((x) => x.code === l)!;
