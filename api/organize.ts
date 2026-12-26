/**
 * Vercel fonksiyonu: /api/organize
 * Anahtar Vercel ayarlarında durur (Settings → Environment Variables):
 *   ANTHROPIC_API_KEY (Claude, paralı) ya da GEMINI_API_KEY (Google Gemini, ücretsiz).
 */
import { handleGet, handlePost } from '../server/handler';

export const POST = handlePost;
export const GET = handleGet;
