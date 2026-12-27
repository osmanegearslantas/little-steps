/**
 * Sunucuda ücretsiz Google Gemini anahtarıyla görev düzenleme ve çeviri.
 * Claude anahtarı yoksa kullanılır (Vercel ayarı: GEMINI_API_KEY).
 */
import { SYSTEM_PROMPT, TRANSLATE_SYSTEM, type OrganizeBody, type TranslateBody } from './organize';

const API = 'https://generativelanguage.googleapis.com/v1beta';
// Sırayla denenir: biri yoksa ya da kotası dolduysa sonrakine geçilir.
// "Lite" modeller düşünmeden cevap verir: görevleri bölmek için hızlı ve yeterli (1–2 sn).
// (Google, 2.5 modellerini yeni kullanıcılara kapattı; gemini-flash-latest ise 20 sn'den uzun düşünebiliyor.)
const MODELS = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []).concat([
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
  'gemini-2.5-flash',
]);
/** Bu sunucu örneğinde en son çalışan model: bir dahaki istekte önce o denenir */
let preferred: string | null = null;
export const lastGemini = { model: '', ms: 0, failed: [] as string[] };
const SAFETY = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'].map(
  (category) => ({ category, threshold: 'BLOCK_NONE' }),
);

const TASKS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    notice: { type: 'STRING', enum: ['none', 'partial', 'profanity', 'offtopic'] },
    tasks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          emoji: { type: 'STRING' },
          priority: { type: 'STRING', enum: ['low', 'medium', 'high'] },
          dueDate: { type: 'STRING', nullable: true },
          reminderTime: { type: 'STRING', nullable: true },
          steps: {
            type: 'ARRAY',
            items: { type: 'OBJECT', properties: { title: { type: 'STRING' }, minutes: { type: 'INTEGER' } }, required: ['title', 'minutes'] },
          },
        },
        required: ['title', 'emoji', 'priority', 'steps'],
      },
    },
  },
  required: ['notice', 'tasks'],
};

export class GeminiBlocked extends Error {}
export class GeminiKeyError extends Error {}

async function call(key: string, system: string, user: string, schema: object): Promise<unknown> {
  let lastError = 'Gemini cevap vermedi';
  lastGemini.failed = [];
  const order = preferred ? [preferred, ...MODELS.filter((m) => m !== preferred)] : MODELS;
  for (const model of order) {
    const t0 = Date.now();
    const res = await fetch(`${API}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        safetySettings: SAFETY,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: schema,
          // Görevleri bölmek için "düşünme" gerekmiyor: kapatınca cevap birkaç saniyede gelir
          ...(/2\.5-flash/.test(model)
            ? { thinkingConfig: { thinkingBudget: 0 } }
            : /lite/.test(model)
              ? {}
              : { thinkingConfig: { thinkingLevel: 'low' } }),
        },
      }),
      signal: AbortSignal.timeout(20000),
    }).catch((e) => {
      lastError = `Gemini ${model}: ${e instanceof Error ? e.message : e}`;
      lastGemini.failed.push(`${model} (${Date.now() - t0} ms): ${lastError}`.slice(0, 200));
      return null;
    });
    if (!res) continue;
    const j = (await res.json().catch(() => null)) as {
      error?: { message?: string };
      promptFeedback?: { blockReason?: string };
      candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    } | null;
    if (!res.ok) {
      lastError = `Gemini ${res.status}: ${j?.error?.message ?? ''}`.slice(0, 300);
      lastGemini.failed.push(`${model} (${Date.now() - t0} ms): ${lastError}`.slice(0, 200));
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        if (/api key|permission|unauthori/i.test(lastError)) throw new GeminiKeyError(lastError);
      }
      continue; // 404 / 429 / 5xx → sonraki model
    }
    if (j?.promptFeedback?.blockReason) throw new GeminiBlocked(j.promptFeedback.blockReason);
    const c = j?.candidates?.[0];
    if (c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') throw new GeminiBlocked(c.finishReason);
    const text = (c?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
    const a = text.indexOf('{');
    const b = text.lastIndexOf('}');
    if (a < 0 || b < a) {
      lastError = 'Gemini boş cevap verdi';
      continue;
    }
    preferred = model;
    lastGemini.model = model;
    lastGemini.ms = Date.now() - t0;
    return JSON.parse(text.slice(a, b + 1));
  }
  throw new Error(lastError);
}

export async function organizeGemini(key: string, body: OrganizeBody) {
  const text = (body.text ?? '').trim();
  if (!text) return { notice: 'offtopic', tasks: [] };
  const language = /^[A-Za-z ()]{2,40}$/.test(body.language ?? '') ? body.language! : 'Turkish';
  try {
    return await call(
      key,
      SYSTEM_PROMPT,
      `App language: ${language}. Write EVERY task title and EVERY step in ${language}, translating the user's words if they spoke another language (never copy them unchanged).\n\nBugünün tarihi: ${body.localDate ?? new Date().toDateString()} (ISO: ${body.now ?? new Date().toISOString()}, saat dilimi: ${body.timezone ?? 'Europe/Istanbul'}).\n\nKullanıcının söyledikleri:\n"""\n${text.slice(0, 8000)}\n"""`,
      TASKS_SCHEMA,
    );
  } catch (e) {
    // Güvenlik süzgecine takıldıysa metinde küfür/argo vardır
    if (e instanceof GeminiBlocked) return { notice: 'profanity', tasks: [] };
    throw e;
  }
}

export async function translateGemini(key: string, body: TranslateBody) {
  const language = /^[A-Za-z ()]{2,40}$/.test(body.language ?? '') ? body.language! : 'English';
  const texts = (Array.isArray(body.texts) ? body.texts : [])
    .filter((t): t is string => typeof t === 'string')
    .slice(0, 400)
    .map((t) => t.slice(0, 200));
  if (!texts.length) return { texts: [] };
  return call(key, TRANSLATE_SYSTEM, `Target language: ${language}.\n\n${JSON.stringify({ texts })}`, {
    type: 'OBJECT',
    properties: { texts: { type: 'ARRAY', items: { type: 'STRING' } } },
    required: ['texts'],
  });
}
