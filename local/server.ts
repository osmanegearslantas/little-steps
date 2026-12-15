/**
 * Little Steps ADHD — bilgisayarda (localhost) çalıştırma sunucusu.
 *
 * Tek dosya: uygulamanın web sürümünü sunar, yapay zeka isteklerini
 * (/api/organize) Claude'a iletir ve web bildirimlerini (/api/push) yönetir.
 *
 * API anahtarı ayarlar.txt (veya .env) dosyasından okunur ve sadece bu
 * bilgisayarda kalır; tarayıcıya hiçbir zaman gönderilmez.
 */
import Anthropic from '@anthropic-ai/sdk';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { organize, translate, type OrganizeBody, type TranslateBody } from '../server/organize.ts';
import { cleanReminders, getVapid, removeDevice, sendDue, syncDevice, validSubscription, type KV } from '../server/push.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_DIR = join(ROOT, 'app');
const DATA_DIR = join(ROOT, 'veri');

// ---------- ayarlar.txt / .env ----------
function loadSettings() {
  for (const name of ['ayarlar.txt', '.env']) {
    const file = join(ROOT, name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || m[1].startsWith('#')) continue;
      const value = m[2].replace(/^["']|["']$/g, '');
      if (value) process.env[m[1]] = value;
    }
  }
}
loadSettings();
const KEY = process.env.ANTHROPIC_API_KEY?.trim();
const hasKey = !!KEY && KEY.startsWith('sk-') && !KEY.includes('BURAYA');
if (!hasKey) delete process.env.ANTHROPIC_API_KEY;

// ---------- dosyada saklanan basit anahtar-değer deposu (bildirimler için) ----------
const fileKey = (k: string) => join(DATA_DIR, encodeURIComponent(k) + '.json');
const store: KV = {
  async get(key) {
    try { return JSON.parse(readFileSync(fileKey(key), 'utf8')); } catch { return null; }
  },
  async setJSON(key, data, opts) {
    mkdirSync(DATA_DIR, { recursive: true });
    if (opts?.onlyIfNew && existsSync(fileKey(key))) return { modified: false };
    writeFileSync(fileKey(key), JSON.stringify(data));
    return { modified: true };
  },
  async delete(key) {
    rmSync(fileKey(key), { force: true });
  },
  async list(opts) {
    if (!existsSync(DATA_DIR)) return { blobs: [] };
    const keys = readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).map((f) => decodeURIComponent(f.slice(0, -5)));
    return { blobs: keys.filter((k) => !opts?.prefix || k.startsWith(opts.prefix)).map((key) => ({ key })) };
  },
};

// ---------- yardımcılar ----------
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.map': 'application/json',
};

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > 64 * 1024) throw Object.assign(new Error('too large'), { code: 413 });
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function serveStatic(req: IncomingMessage, res: ServerResponse, pathname: string) {
  let rel = decodeURIComponent(pathname);
  let file = normalize(join(APP_DIR, rel));
  if (!file.startsWith(APP_DIR + sep) && file !== APP_DIR) return json(res, 403, { error: 'Yasak' });
  if (!existsSync(file) || statSync(file).isDirectory()) {
    const html = existsSync(file + '.html') ? file + '.html' : join(APP_DIR, 'index.html');
    file = html;
  }
  const ext = extname(file);
  const headers: Record<string, string> = { 'Content-Type': MIME[ext] ?? 'application/octet-stream' };
  if (rel === '/sw.js') { headers['Cache-Control'] = 'no-cache'; headers['Service-Worker-Allowed'] = '/'; }
  else if (rel.startsWith('/_expo/') || rel.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else headers['Cache-Control'] = 'no-cache';
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

let client: Anthropic | null = null;

async function handleOrganize(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Sadece POST' });
  if (!hasKey) return json(res, 503, { error: 'ayarlar.txt dosyasında ANTHROPIC_API_KEY yok.' });
  let body: OrganizeBody & Partial<TranslateBody>;
  try {
    body = JSON.parse((await readBody(req)) || '{}');
  } catch {
    return json(res, 400, { error: 'Geçersiz istek' });
  }
  try {
    client ??= new Anthropic();
    if (body.mode === 'translate') return json(res, 200, await translate(client, body as TranslateBody));
    return json(res, 200, await organize(client, body));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(res, 429, { error: 'Çok fazla istek, biraz sonra tekrar dene.' });
    if (err instanceof Anthropic.AuthenticationError) {
      console.log('  ⚠️  API anahtarı geçersiz görünüyor. ayarlar.txt dosyasını kontrol et.');
      return json(res, 500, { error: 'API anahtarı geçersiz.' });
    }
    if (err instanceof Anthropic.APIError) return json(res, 502, { error: `Claude API hatası (${err.status})` });
    console.error(err);
    return json(res, 500, { error: err instanceof Error ? err.message : 'Bilinmeyen hata' });
  }
}

async function handlePush(req: IncomingMessage, res: ServerResponse, action: string | null) {
  try {
    if (req.method === 'GET' && action === 'key') return json(res, 200, { publicKey: (await getVapid(store)).publicKey });
    if (req.method !== 'POST') return json(res, 405, { error: 'Desteklenmeyen istek' });
    const body = JSON.parse((await readBody(req)) || '{}') as { subscription?: unknown; reminders?: unknown; endpoint?: unknown };
    if (action === 'sync') {
      if (!validSubscription(body.subscription)) return json(res, 400, { error: 'Geçersiz abonelik' });
      const r = await syncDevice(store, body.subscription, cleanReminders(body.reminders));
      return json(res, 200, { ok: true, scheduled: r.count });
    }
    if (action === 'unsubscribe') {
      if (typeof body.endpoint !== 'string') return json(res, 400, { error: 'Geçersiz' });
      await removeDevice(store, body.endpoint);
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'Bilinmeyen işlem' });
  } catch (e) {
    console.error('[push]', e);
    return json(res, 500, { error: 'Sunucu hatası' });
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  try {
    if (url.pathname === '/api/organize') return await handleOrganize(req, res);
    if (url.pathname === '/api/push') return await handlePush(req, res, url.searchParams.get('a'));
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, ai: hasKey });
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Desteklenmeyen istek' });
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    const code = (e as { code?: number }).code === 413 ? 413 : 500;
    if (!res.headersSent) json(res, code, { error: code === 413 ? 'Çok büyük' : 'Sunucu hatası' });
  }
});

// Zamanı gelen hatırlatmaları her dakika bildirim olarak gönder
setInterval(() => {
  sendDue(store, { subject: 'https://github.com/osmanegearslantas/little-steps' }).catch((e) => console.error('[push]', e));
}, 60_000).unref();

let port = Number(process.env.PORT ?? 3000);
server.on('error', (e: NodeJS.ErrnoException) => {
  if (e.code === 'EADDRINUSE' && port < 3020) {
    port++;
    server.listen(port, '127.0.0.1');
  } else {
    console.error('Sunucu başlatılamadı:', e.message);
    process.exit(1);
  }
});
server.on('listening', () => {
  const link = `http://localhost:${port}`;
  console.log('');
  console.log('  🐰  Little Steps ADHD çalışıyor!');
  console.log(`  👉  Tarayıcıda aç: ${link}`);
  console.log(hasKey
    ? '  ✨  Yapay zeka: AÇIK (ayarlar.txt içindeki anahtar kullanılıyor)'
    : '  ⚠️  Yapay zeka: KAPALI — ayarlar.txt içine ANTHROPIC_API_KEY yazmadın.\n      Uygulama yine çalışır, görevler basit kurallarla bölünür.');
  console.log('  ⛔  Kapatmak için bu pencereyi kapat (veya Ctrl+C).');
  console.log('');
  if (!process.env.NO_OPEN) {
    const cmd = process.platform === 'win32' ? `start "" "${link}"` : process.platform === 'darwin' ? `open "${link}"` : `xdg-open "${link}"`;
    exec(cmd, () => {});
  }
});
server.listen(port, '127.0.0.1');
