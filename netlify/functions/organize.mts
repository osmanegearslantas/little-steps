/**
 * Netlify fonksiyonu: POST /api/organize
 * Uygulamanın web sürümü (iPhone Safari dahil) söylenenleri buraya gönderir;
 * Claude görevleri çıkarıp küçük adımlara böler.
 * Anahtar Netlify ayarlarında durur: Site configuration → Environment variables → ANTHROPIC_API_KEY
 */
import Anthropic from '@anthropic-ai/sdk';
import { organize, translate, type OrganizeBody, type TranslateBody } from '../../server/organize.ts';

let client: Anthropic | null = null;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export default async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'Sadece POST' });
  if (!process.env.ANTHROPIC_API_KEY) return json(500, { error: 'Netlify ayarlarında ANTHROPIC_API_KEY yok.' });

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
    // mode: 'translate' → var olan görevleri yeni dile çevir
    if (body.mode === 'translate') return json(200, await translate(client, body as TranslateBody));
    return json(200, await organize(client, body));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' });
    if (err instanceof Anthropic.AuthenticationError) return json(500, { error: 'API anahtarı geçersiz.' });
    if (err instanceof Anthropic.APIError) return json(502, { error: `Claude API hatası (${err.status})` });
    console.error(err);
    return json(500, { error: err instanceof Error ? err.message : 'Bilinmeyen hata' });
  }
};
