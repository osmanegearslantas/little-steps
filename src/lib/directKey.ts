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
export const directKeySupported = () =>
  Platform.OS === 'web' && typeof location !== 'undefined' && location.protocol === 'file:' && typeof sessionStorage !== 'undefined';

/**
 * HTML'nin yanındaki anahtar.js dosyasına yazılmış anahtar (kullanıcı kendisi yazar).
 * Dosya yoksa ya da boşsa null.
 */
export function fileKey(): string | null {
  if (!directKeySupported()) return null;
  const raw = (globalThis as { LITTLE_STEPS_AI_KEY?: unknown }).LITTLE_STEPS_AI_KEY;
  if (typeof raw !== 'string') return null;
  const key = raw.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
  return key && !/BURAYA|PASTE|^\.+$/i.test(key) ? key : null;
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
export async function saveDirectKey(raw: string): Promise<SaveResult> {
  const key = raw.trim().replace(/^["'“”]+|["'“”]+$/g, '');
  const provider = providerOf(key);
  if (!provider) return { status: 'invalid', detail: key.startsWith('sk-') ? 'sk-ant-… ?' : `${key.length}` };
  let model: string | null = null;
  if (provider === 'claude') {
    try {
      await directClient(key)!.models.list({ limit: 1 }, { timeout: 15000, maxRetries: 0 });
    } catch (e) {
      const detail = e instanceof Error ? e.message.slice(0, 160) : String(e);
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return { status: 'invalid', detail };
      return { status: 'network', detail };
    }
  } else {
    const r = await pickGeminiModel(key);
    if (typeof r !== 'string') return r;
    model = r;
  }
  try {
    sessionStorage.setItem(KEY, key);
    if (model) sessionStorage.setItem(GEMINI_MODEL, model);
  } catch {
    return { status: 'network', detail: 'sessionStorage' };
  }
  return { status: 'ok', detail: model ?? undefined };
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
      last = { status: 'network', detail: `${model} → ${errText(j, res.status)}` };
    } catch (e) {
      last = { status: 'network', detail: e instanceof Error ? e.message : String(e) };
    }
  }
  return last;
}

/** Gemini'ye sorar, JSON cevabı çözüp döner. Anahtar yoksa ya da Gemini değilse null. */
export async function geminiJson(prompt: string): Promise<unknown | null> {
  const key = getDirectKey();
  if (!key || providerOf(key) !== 'gemini') return null;
  let model = sessionStorage.getItem(GEMINI_MODEL);
  if (!model) {
    // anahtar.js'ten gelen anahtar: ilk kullanımda çalışan modeli bul ve hatırla
    const r = await pickGeminiModel(key);
    if (typeof r !== 'string') throw new Error(`Gemini: ${r.detail ?? r.status}`);
    model = r;
    try {
      sessionStorage.setItem(GEMINI_MODEL, model);
    } catch {}
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
    const s = text.indexOf('{');
    const e = text.lastIndexOf('}');
    if (s < 0 || e < s) throw new Error('Gemini JSON döndürmedi');
    return JSON.parse(text.slice(s, e + 1));
  } finally {
    clearTimeout(timer);
  }
}
