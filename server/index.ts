/**
 * Little Steps ADHD — görev düzenleme sunucusu
 *
 * POST /organize  { text, now?, localDate?, timezone? }
 *   → { tasks: DraftTask[] }
 *
 * Uygulama sesli notu buraya gönderir; Claude görevleri ayıklar, her birini
 * ADHD dostu küçük adımlara böler ve sabit bir JSON şemasıyla döner.
 * API anahtarı yalnızca bu sunucuda durur (ANTHROPIC_API_KEY ortam değişkeni).
 */
import Anthropic from '@anthropic-ai/sdk';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { MODEL, organize, translate, type OrganizeBody, type TranslateBody } from './organize.ts';

const PORT = Number(process.env.PORT ?? 8787);

const client = new Anthropic();

function send(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

async function readJson(req: IncomingMessage): Promise<OrganizeBody> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 64 * 1024) throw new Error('Body too large');
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, null);
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, model: MODEL });
  if (req.method !== 'POST' || req.url !== '/organize') return send(res, 404, { error: 'Not found' });

  try {
    const body = await readJson(req);
    const result = (body as { mode?: string }).mode === 'translate' ? await translate(client, body as unknown as TranslateBody) : await organize(client, body);
    send(res, 200, result);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' });
    if (err instanceof Anthropic.AuthenticationError) return send(res, 500, { error: 'Sunucuda API anahtarı ayarlı değil.' });
    if (err instanceof Anthropic.APIError) return send(res, 502, { error: `Claude API hatası (${err.status})` });
    console.error(err);
    send(res, 500, { error: err instanceof Error ? err.message : 'Bilinmeyen hata' });
  }
}).listen(PORT, () => {
  console.log(`Little Steps ADHD sunucusu http://localhost:${PORT} adresinde (model: ${MODEL})`);
});
