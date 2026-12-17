/**
 * Vercel fonksiyonu: POST /api/organize
 * Anahtar Vercel ayarlarında durur (Settings → Environment Variables → ANTHROPIC_API_KEY),
 * siteyi açan kişiler anahtarı hiç görmez.
 */
import Anthropic from '@anthropic-ai/sdk';
import { organize, translate, type OrganizeBody, type TranslateBody } from '../server/organize';

let client: Anthropic | null = null;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(503, { error: 'Vercel ayarlarında ANTHROPIC_API_KEY yok.' });

  let body: OrganizeBody & Partial<TranslateBody>;
  try {
    const raw = await req.text();
    if (raw.length > 64 * 1024) return json(413, { error: 'Metin çok uzun' });
    body = JSON.parse(raw || '{}');
  } catch {
    return json(400, { error: 'Geçersiz istek' });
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
