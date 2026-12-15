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

export function getDirectKey(): string | null {
  if (!directKeySupported()) return null;
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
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
  if (/^AIza[A-Za-z0-9_-]{30,}$/.test(key)) return 'gemini';
  return null;
}
export const directProvider = (): Provider | null => {
  const k = getDirectKey();
  return k ? providerOf(k) : null;
};

export function directClient(key = getDirectKey()): Anthropic | null {
  if (!key || providerOf(key) !== 'claude') return null;
  // Tarayıcıdan doğrudan istek: anahtar sadece bu kişinin kendi tarayıcısında
  return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1 });
}

/** Anahtarı dener; çalışıyorsa kaydeder. 'ok' | 'invalid' | 'network' */
export async function saveDirectKey(raw: string): Promise<'ok' | 'invalid' | 'network'> {
  const key = raw.trim();
  const provider = providerOf(key);
  if (!provider) return 'invalid';
  let model: string | null = null;
  if (provider === 'claude') {
    try {
      await directClient(key)!.models.list({ limit: 1 });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'invalid';
      return 'network';
    }
  } else {
    const r = await pickGeminiModel(key);
    if (r === 'invalid' || r === 'network') return r;
    model = r;
  }
  try {
    sessionStorage.setItem(KEY, key);
    if (model) sessionStorage.setItem(GEMINI_MODEL, model);
  } catch {
    return 'network';
  }
  return 'ok';
}

/* ---------- Google Gemini (ücretsiz anahtar) ---------- */

/** Anahtarın görebildiği modellerden hızlı "flash" modelini seçer (model adları zamanla değişir) */
async function pickGeminiModel(key: string): Promise<string | 'invalid' | 'network'> {
  let res: Response;
  try {
    res = await fetch(`${GEMINI}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } });
  } catch {
    return 'network';
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) return 'invalid';
  if (!res.ok) return 'network';
  const data = (await res.json().catch(() => null)) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] } | null;
  const names = (data?.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => String(m.name ?? '').replace(/^models\//, ''));
  if (names.includes('gemini-flash-latest')) return 'gemini-flash-latest';
  const flash = names
    .filter((n) => /^gemini-[\d.]+-flash$/.test(n))
    .sort((a, b) => parseFloat(b.slice(7)) - parseFloat(a.slice(7)));
  if (flash[0]) return flash[0];
  const any = names.find((n) => /^gemini-.*flash/.test(n) && !/(image|tts|audio|live|embedding)/.test(n));
  return any ?? 'gemini-flash-latest';
}

/** Gemini'ye sorar, JSON cevabı çözüp döner. Anahtar yoksa ya da Gemini değilse null. */
export async function geminiJson(prompt: string): Promise<unknown | null> {
  const key = getDirectKey();
  if (!key || providerOf(key) !== 'gemini') return null;
  const model = sessionStorage.getItem(GEMINI_MODEL) || 'gemini-flash-latest';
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
