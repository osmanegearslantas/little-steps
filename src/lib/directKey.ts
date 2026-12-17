/**
 * Kurulumsuz sürüm (dosyadan açılan HTML) için kullanıcının kendi yapay zeka anahtarı:
 * Claude API anahtarı (sk-ant-…) ya da ücretsiz Google Gemini anahtarı (AIza…).
 *
 * Anahtar uygulama koduna hiç yazılmaz. Kullanıcı Ayarlar'dan girer ve sadece
 * o tarayıcı sekmesinin oturum belleğinde (sessionStorage) durur:
 * sekme ya da tarayıcı kapanınca kendiliğinden silinir.
 */
import Anthropic from '@anthropic-ai/sdk';
import { Platform } from 'react-native';

const KEY = 'little-steps/claude-key';
const GEMINI_MODEL = 'little-steps/gemini-model';
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

/** Sadece dosyadan açılan web sürümünde: orada sunucu yok, anahtar tarayıcıdan kullanılır */
const isFile = () => Platform.OS === 'web' && typeof location !== 'undefined' && location.protocol === 'file:';

/** Sunucusuz web sürümü: dosyadan açılan HTML ya da GitHub Pages (yapay zeka fonksiyonu yok) */
export const isServerless = () =>
  Platform.OS === 'web' && typeof location !== 'undefined' && (location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname));

export const directKeySupported = () => isServerless() && typeof sessionStorage !== 'undefined';

/**
 * HTML'nin yanındaki anahtar.js dosyasına yazılmış anahtar (kullanıcı kendisi yazar).
 * Dosya yoksa ya da boşsa null.
 */
function cleanKey(raw: string): string | null {
  // Tırnaklar (düz ya da TextEdit'in kıvrık tırnakları), boşluklar ve satır sonları atılır
  const key = raw.replace(/["'“”‘’`\s]+/g, '');
  return key && !/BURAYA|PASTE|^\.+$/i.test(key) ? key : null;
}

/** anahtar.js dosyasındaki ham değeri okur. İki biçim desteklenir: düz metin ya da tırnaksız yorum bloğu. */
function rawFileKey(): string | null {
  const raw = (globalThis as { LITTLE_STEPS_AI_KEY?: unknown }).LITTLE_STEPS_AI_KEY;
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'function') {
    const src = Function.prototype.toString.call(raw);
    const a = src.indexOf('/*');
    const b = src.lastIndexOf('*/');
    if (a >= 0 && b > a) return src.slice(a + 2, b);
  }
  return null;
}

export function fileKey(): string | null {
  // anahtar.js sadece bilgisayardan açılan kurulumsuz sürümde okunur (yayındaki sitede asla)
  if (!directKeySupported() || !isFile()) return null;
  const raw = rawFileKey();
  return raw == null ? null : cleanKey(raw);
}

export type KeyFileStatus = 'ok' | 'missing' | 'broken' | 'empty';
/** anahtar.js'in durumu: bulunamadı / bozuk (yazım hatası) / anahtar yazılmamış / tamam */
export function keyFileStatus(): { status: KeyFileStatus; detail?: string } {
  const g = globalThis as { __LS_KEYFILE?: string; LITTLE_STEPS_AI_KEY?: unknown };
  if (fileKey()) return { status: 'ok' };
  if (g.__LS_KEYFILE === 'missing') return { status: 'missing' };
  if (g.__LS_KEYFILE && g.__LS_KEYFILE !== 'loaded') return { status: 'broken', detail: g.__LS_KEYFILE };
  if (g.LITTLE_STEPS_AI_KEY === undefined && g.__LS_KEYFILE === 'loaded') return { status: 'broken' };
  return { status: 'empty' };
}

let lastError = '';
/** Yapay zeka en son neden çalışmadı (ekranda göstermek için) */
export const lastAiError = () => lastError;
export const setLastAiError = (e: unknown) => {
  lastError = e ? (e instanceof Error ? e.message : String(e)).slice(0, 200) : '';
};

/** Kayıtlı (ya da dosyadaki) anahtarı yeniden dener */
export async function testDirectKey(): Promise<SaveResult> {
  const key = getDirectKey();
  if (!key) return { status: 'invalid' };
  const r = await checkKey(key);
  if (r.status === 'ok') setLastAiError('');
  return r;
}

export function getDirectKey(): string | null {
  if (!directKeySupported()) return null;
  try {
    return sessionStorage.getItem(KEY) || fileKey();
  } catch {
    return fileKey();
  }
}

export function clearDirectKey() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(KEY);
      sessionStorage.removeItem(GEMINI_MODEL);
    }
  } catch {}
}

export type Provider = 'claude' | 'gemini';
export function providerOf(k: string): Provider | null {
  const key = k.trim();
  if (/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) return 'claude';
  // Google anahtarları genelde AIza… ile başlar ama biçim değişebilir: boşluksuz her uzun anahtar Gemini'de denenir
  if (/^\S{20,}$/.test(key) && !key.startsWith('sk-')) return 'gemini';
  return null;
}
export const directProvider = (): Provider | null => {
  const k = getDirectKey();
  return k ? providerOf(k) : null;
};

export function directClient(key = getDirectKey()): Anthropic | null {
  if (!key || providerOf(key) !== 'claude') return null;
  // Tarayıcıdan doğrudan istek: anahtar sadece bu kişinin kendi tarayıcısında
  return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 60000 });
}

export interface SaveResult {
  status: 'ok' | 'invalid' | 'network';
  /** Sunucunun verdiği hata (kullanıcı ekran görüntüsü gönderirse sorunu anlamak için) */
  detail?: string;
}

/** Anahtarı dener; çalışıyorsa kaydeder. */
/** Anahtarı gerçekten dener (Claude: model listesi, Gemini: çalışan bir model bulur) */
async function checkKey(key: string): Promise<SaveResult & { model?: string }> {
  const provider = providerOf(key);
  if (!provider) return { status: 'invalid', detail: key.startsWith('sk-') ? 'sk-ant-… ?' : `${key.length}` };
  if (provider === 'claude') {
    try {
      await directClient(key)!.models.list({ limit: 1 }, { timeout: 15000, maxRetries: 0 });
      return { status: 'ok' };
    } catch (e) {
      const detail = e instanceof Error ? e.message.slice(0, 160) : String(e);
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return { status: 'invalid', detail };
      return { status: 'network', detail };
    }
  }
  const r = await pickGeminiModel(key);
  if (typeof r !== 'string') return r;
  try {
    sessionStorage.setItem(GEMINI_MODEL, r);
  } catch {
    /* önemli değil */
  }
  return { status: 'ok', detail: r, model: r };
}

export async function saveDirectKey(raw: string): Promise<SaveResult> {
  const key = cleanKey(raw) ?? '';
  const r = await checkKey(key);
  if (r.status !== 'ok') return r;
  try {
    sessionStorage.setItem(KEY, key);
  } catch {
    return { status: 'network', detail: 'sessionStorage' };
  }
  setLastAiError('');
  return { status: 'ok', detail: r.model };
}

/* ---------- Google Gemini (ücretsiz anahtar) ---------- */

/** Süre sınırlı istek: cevap gelmezse sonsuza kadar beklemesin */
async function fetchT(url: string, init: RequestInit, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (controller.signal.aborted) throw new Error(`zaman aşımı (${Math.round(ms / 1000)} sn)`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

type GeminiError = { error?: { code?: number; message?: string; status?: string } };
const errText = (j: GeminiError | null, status: number) =>
  `HTTP ${status}${j?.error?.status ? ' ' + j.error.status : ''}: ${(j?.error?.message ?? '').slice(0, 160)}`;
const keyProblem = (status: number, j: GeminiError | null) =>
  status === 401 || status === 403 || (status === 400 && /api.?key|API_KEY/i.test(`${j?.error?.message} ${j?.error?.status}`));

/**
 * Anahtarı dener ve çalışan bir "flash" modeli bulur (model adları zamanla değişir):
 * listeden adayları sıralar, her birine minik bir soru sorar, ilk cevap vereni seçer.
 */
async function pickGeminiModel(key: string): Promise<string | SaveResult> {
  const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
  let names: string[] = [];
  try {
    const res = await fetchT(`${GEMINI}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } }, 15000);
    const j = (await res.json().catch(() => null)) as (GeminiError & { models?: { name?: string; supportedGenerationMethods?: string[] }[] }) | null;
    if (!res.ok) return { status: keyProblem(res.status, j) ? 'invalid' : 'network', detail: errText(j, res.status) };
    names = (j?.models ?? [])
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name ?? '').replace(/^models\//, ''));
  } catch (e) {
    return { status: 'network', detail: e instanceof Error ? e.message : String(e) };
  }
  const version = (n: string) => parseFloat(n.replace(/^gemini-/, '')) || 0;
  const usable = (n: string) => /^gemini-/.test(n) && !/(image|tts|audio|live|embedding|vision|exp)/.test(n);
  const candidates = [
    ...names.filter((n) => n === 'gemini-flash-latest'),
    ...names.filter((n) => usable(n) && /^gemini-[\d.]+-flash$/.test(n)).sort((a, b) => version(b) - version(a)),
    ...names.filter((n) => usable(n) && /flash-lite/.test(n)).sort((a, b) => version(b) - version(a)),
    ...names.filter((n) => usable(n) && /flash/.test(n)),
    ...names.filter((n) => n === 'gemini-pro-latest'),
    ...names.filter((n) => usable(n)),
  ].filter((n, i, a) => a.indexOf(n) === i);
  if (!candidates.length) candidates.push('gemini-flash-latest');

  let last: SaveResult = { status: 'network', detail: 'model' };
  const tried: string[] = [];
  const deadline = Date.now() + 40000; // en fazla ~40 sn dene
  for (const model of candidates.slice(0, 4)) {
    const left = deadline - Date.now();
    if (left < 3000) break;
    try {
      const res = await fetchT(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with exactly {"ok":true}' }] }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 16 },
        }),
      }, Math.min(15000, left));
      if (res.ok) return model;
      const j = (await res.json().catch(() => null)) as GeminiError | null;
      if (keyProblem(res.status, j)) return { status: 'invalid', detail: errText(j, res.status) };
      tried.push(`${model} → ${errText(j, res.status)}`);
    } catch (e) {
      tried.push(`${model} → ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (tried.length) last = { status: 'network', detail: tried.join(' | ').slice(0, 400) };
  return last;
}

/** Gemini isteği güvenlik süzgecine takıldı (çoğunlukla küfür/argo yüzünden) */
export class GeminiBlockedError extends Error {}

// Görev metni kullanıcının kendi notu: argo/küfür içerse bile istek engellenmesin,
// uygulama kendi kurallarıyla ("profanity" uyarısı) karar versin.
const SAFETY = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'].map(
  (category) => ({ category, threshold: 'BLOCK_NONE' }),
);

type GeminiResponse = {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  promptFeedback?: { blockReason?: string };
};

async function currentGeminiModel(key: string, refresh = false): Promise<string> {
  let model = refresh ? null : sessionStorage.getItem(GEMINI_MODEL);
  if (!model) {
    // Çalışan modeli bul ve hatırla (anahtar.js'ten gelen anahtarda ilk kullanımda)
    const r = await pickGeminiModel(key);
    if (typeof r !== 'string') throw new Error(`Gemini: ${r.detail ?? r.status}`);
    model = r;
    try {
      sessionStorage.setItem(GEMINI_MODEL, model);
    } catch {}
  }
  return model;
}

/**
 * Gemini'ye sorar, JSON cevabı çözüp döner. Anahtar yoksa ya da Gemini değilse null.
 * schema verilirse Gemini cevabı tam o biçimde vermek zorunda kalır.
 */
export async function geminiJson(prompt: string, schema?: object): Promise<unknown | null> {
  const key = getDirectKey();
  if (!key || providerOf(key) !== 'gemini') return null;
  let model = await currentGeminiModel(key);
  for (let attempt = 1; ; attempt++) {
    const res = await fetchT(
      `${GEMINI}/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          safetySettings: SAFETY,
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3, ...(schema ? { responseSchema: schema } : {}) },
        }),
      },
      45000,
    );
    if (!res.ok) {
      // Kota doldu / model kalktı / geçici hata: bir kez başka çalışan bir model seç ve tekrar dene
      if (attempt === 1 && [404, 429, 500, 503].includes(res.status)) {
        try {
          sessionStorage.removeItem(GEMINI_MODEL);
        } catch {}
        const next = await currentGeminiModel(key, true);
        if (next !== model || res.status >= 500) {
          model = next;
          continue;
        }
      }
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const data = (await res.json()) as GeminiResponse;
    const cand = data.candidates?.[0];
    if (data.promptFeedback?.blockReason || cand?.finishReason === 'SAFETY' || cand?.finishReason === 'PROHIBITED_CONTENT') {
      throw new GeminiBlockedError(data.promptFeedback?.blockReason ?? cand?.finishReason ?? 'blocked');
    }
    const text = (cand?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? '')
      .join('');
    const s = text.indexOf('{');
    const e = text.lastIndexOf('}');
    if (s < 0 || e < s) throw new Error('Gemini JSON döndürmedi');
    return JSON.parse(text.slice(s, e + 1));
  }
}

export type Reason = 'quota' | 'blocked' | 'slow' | 'other';
/** Hata metninden kullanıcıya anlaşılır sebep çıkarır */
export function reasonOf(detail?: string): Reason {
  const d = detail ?? '';
  if (/429|quota|RESOURCE_EXHAUSTED|rate.?limit|kota/i.test(d)) return 'quota';
  if (/zaman aşımı|timeout|timed out/i.test(d)) return 'slow';
  if (/failed to fetch|load failed|networkerror|network error|connection error|ERR_/i.test(d)) return 'blocked';
  return 'other';
}
