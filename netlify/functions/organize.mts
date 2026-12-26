/**
 * Netlify fonksiyonu: /api/organize
 * Anahtar Netlify ayarlarında durur (Site configuration → Environment variables):
 *   ANTHROPIC_API_KEY (Claude, paralı) ya da GEMINI_API_KEY (Google Gemini, ücretsiz).
 * Tarayıcıda /api/organize açılırsa kontrol sayfası gösterilir.
 */
import { handleGet, handlePost } from '../../server/handler.ts';

export default async (req: Request) => {
  if (req.method === 'GET') return handleGet();
  if (req.method !== 'POST') return new Response('Sadece POST', { status: 405 });
  return handlePost(req);
};
