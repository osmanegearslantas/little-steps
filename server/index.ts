/**
 * Little Steps — görev düzenleme sunucusu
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

const PORT = Number(process.env.PORT ?? 8787);
const MODEL = process.env.CLAUDE_MODEL ?? 'claude-opus-5-5';

const client = new Anthropic();

const SYSTEM_PROMPT = `Sen "Little Steps" uygulamasının görev düzenleyicisisin. Kullanıcıların çoğu DEHB (ADHD) yaşıyor.
Kullanıcı aklındakileri sesli olarak, dağınık bir şekilde söyledi; metin konuşmadan yazıya çevrildi ve yazım hataları içerebilir.

Görevin:
1. Metindeki ayrı ayrı yapılacak işleri bul. Aynı işi iki kez söylediyse birleştir. Yapılacak iş olmayan cümleleri (duygular, yorumlar) görev yapma.
2. Her göreve kısa, eylemle başlayan, net bir başlık ver (ör. "Elektrik faturasını öde"). En fazla 6 kelime.
3. Her görevi 2–6 küçük, somut, fiziksel olarak hemen yapılabilir adıma böl. İlk adım çok kolay olsun (başlamayı kolaylaştırsın, ör. "Bilgisayarı aç ve dosyayı bul"). Her adım 1–25 dakika arası olsun; dakikayı gerçekçi tahmin et.
4. Görev için uygun tek bir emoji seç.
5. Öncelik: kullanıcı acil/önemli dediyse veya bugün/yarın yapılacaksa "high"; "bir ara", "vakit olursa" dediyse "low"; diğerleri "medium".
6. Kullanıcı bir gün söylediyse (yarın, cuma, hafta sonu, 20 Aralık…) bunu verilen bugünkü tarihe göre YYYY-MM-DD biçimine çevir; söylemediyse null.
7. Kullanıcı bir saat söylediyse ("saat 3'te", "akşam") HH:mm olarak reminderTime'a yaz (akşam ≈ 19:00, sabah ≈ 09:00, öğlen ≈ 12:30); söylemediyse null.
8. Kullanıcının dilinde yaz (genellikle Türkçe). Dil sıcak, yargısız ve cesaretlendirici olsun ama adımlarda gereksiz söz olmasın.`;

const TASKS_SCHEMA = {
  type: 'object',
  properties: {
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          emoji: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          dueDate: { type: ['string', 'null'] },
          reminderTime: { type: ['string', 'null'] },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: { title: { type: 'string' }, minutes: { type: 'integer' } },
              required: ['title', 'minutes'],
              additionalProperties: false,
            },
          },
        },
        required: ['title', 'emoji', 'priority', 'dueDate', 'reminderTime', 'steps'],
        additionalProperties: false,
      },
    },
  },
  required: ['tasks'],
  additionalProperties: false,
} as const;

interface OrganizeBody {
  text?: string;
  now?: string;
  localDate?: string;
  timezone?: string;
}

async function organize(body: OrganizeBody) {
  const text = (body.text ?? '').trim();
  if (!text) return { tasks: [] };

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // Basit bir yapılandırma işi: düşük effort hızlı cevap verir.
    output_config: {
      effort: 'low',
      format: { type: 'json_schema', schema: TASKS_SCHEMA },
    },
    // Model bir isteği reddederse sunucu tarafında otomatik olarak uygun modele düşer.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Bugünün tarihi: ${body.localDate ?? new Date().toDateString()} (ISO: ${body.now ?? new Date().toISOString()}, saat dilimi: ${body.timezone ?? 'Europe/Istanbul'}).\n\nKullanıcının söyledikleri:\n"""\n${text.slice(0, 8000)}\n"""`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') throw new Error('Model isteği reddetti');
  if (response.stop_reason === 'max_tokens') throw new Error('Cevap yarıda kesildi');

  const json = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  const parsed = JSON.parse(json) as { tasks: unknown[] };
  return parsed;
}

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
    const result = await organize(body);
    send(res, 200, result);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' });
    if (err instanceof Anthropic.AuthenticationError) return send(res, 500, { error: 'Sunucuda API anahtarı ayarlı değil.' });
    if (err instanceof Anthropic.APIError) return send(res, 502, { error: `Claude API hatası (${err.status})` });
    console.error(err);
    send(res, 500, { error: err instanceof Error ? err.message : 'Bilinmeyen hata' });
  }
}).listen(PORT, () => {
  console.log(`Little Steps sunucusu http://localhost:${PORT} adresinde (model: ${MODEL})`);
});
