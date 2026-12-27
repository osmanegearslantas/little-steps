/**
 * Yapay zeka isteği (Vercel ve Netlify ortak): POST /api/organize, kontrol sayfası: GET /api/organize
 * Anahtar Vercel ayarlarında durur (Settings → Environment Variables):
 *   ANTHROPIC_API_KEY (Claude, paralı) ya da GEMINI_API_KEY (Google Gemini, ücretsiz).
 * siteyi açan kişiler anahtarı hiç görmez.
 */
import Anthropic from '@anthropic-ai/sdk';
import { organize, translate, type OrganizeBody, type TranslateBody } from './organize';
import { GeminiKeyError, lastGemini, organizeGemini, translateGemini } from './gemini';

let client: Anthropic | null = null;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export async function handlePost(req: Request) {
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (!process.env.ANTHROPIC_API_KEY && !gemini) return json(503, { error: 'Sunucu ayarlarında ANTHROPIC_API_KEY ya da GEMINI_API_KEY yok.' });

  let body: OrganizeBody & Partial<TranslateBody>;
  try {
    const raw = await req.text();
    if (raw.length > 64 * 1024) return json(413, { error: 'Metin çok uzun' });
    body = JSON.parse(raw || '{}');
  } catch {
    return json(400, { error: 'Geçersiz istek' });
  }

  // Claude anahtarı yoksa ücretsiz Gemini
  if (!process.env.ANTHROPIC_API_KEY && gemini) {
    try {
      if (body.mode === 'translate') return json(200, await translateGemini(gemini, body as TranslateBody));
      return json(200, await organizeGemini(gemini, body));
    } catch (err) {
      if (err instanceof GeminiKeyError) return json(500, { error: 'Gemini anahtarı geçersiz.' });
      console.error(err);
      return json(502, { error: err instanceof Error ? err.message : 'Gemini hatası' });
    }
  }

  try {
    client ??= new Anthropic();
    if (body.mode === 'translate') return json(200, await translate(client as never, body as TranslateBody));
    return json(200, await organize(client as never, body));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' });
    if (err instanceof Anthropic.AuthenticationError) return json(500, { error: 'API anahtarı geçersiz.' });
    if (err instanceof Anthropic.APIError) return json(502, { error: `Claude API hatası (${err.status}): ${err.message}`.slice(0, 300) });
    console.error(err);
    return json(500, { error: err instanceof Error ? err.message : 'Bilinmeyen hata' });
  }
}

/**
 * Kontrol sayfası: tarayıcıda /api/organize açılınca hangi anahtarın ayarlı olduğunu
 * (anahtarın kendisini değil) ve küçük bir deneme isteğinin sonucunu gösterir.
 */
export async function handleGet() {
  const claude = !!process.env.ANTHROPIC_API_KEY;
  const gemini = process.env.GEMINI_API_KEY?.trim();
  const out: Record<string, unknown> = {
    ANTHROPIC_API_KEY: claude ? 'var' : 'yok',
    GEMINI_API_KEY: gemini ? `var (${gemini.length} karakter)` : 'yok',
  };
  try {
    if (claude) {
      client ??= new Anthropic();
      const r = await organize(client as never, { text: 'yarın faturayı öde', language: 'Turkish' });
      out.deneme = Array.isArray((r as { tasks?: unknown }).tasks) ? 'ÇALIŞIYOR ✅' : r;
    } else if (gemini) {
      const t0 = Date.now();
      const r = await organizeGemini(gemini, { text: 'yarın faturayı öde', language: 'Turkish' });
      out.deneme = Array.isArray((r as { tasks?: unknown }).tasks) ? 'ÇALIŞIYOR ✅' : r;
      out.model = lastGemini.model;
      out.sure = `${((Date.now() - t0) / 1000).toFixed(1)} sn`;
      if (lastGemini.failed.length) out.atlanan = lastGemini.failed;
    } else {
      out.deneme = 'Anahtar yok: sunucu ayarlarına (Environment variables) GEMINI_API_KEY ekle, sonra yeniden yayınla.';
    }
  } catch (e) {
    out.deneme = 'HATA ❌';
    out.sebep = e instanceof Error ? e.message : String(e);
  }
  return new Response(JSON.stringify(out, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
