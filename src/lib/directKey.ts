/**
 * Kurulumsuz sürüm (dosyadan açılan HTML) için kullanıcının kendi Claude API anahtarı.
 *
 * Anahtar uygulama koduna hiç yazılmaz. Kullanıcı Ayarlar'dan girer ve sadece
 * o tarayıcı sekmesinin oturum belleğinde (sessionStorage) durur:
 * sekme ya da tarayıcı kapanınca kendiliğinden silinir.
 */
import Anthropic from '@anthropic-ai/sdk';
import { Platform } from 'react-native';

const KEY = 'little-steps/claude-key';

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
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(KEY);
  } catch {}
}

export const looksLikeKey = (k: string) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(k.trim());

export function directClient(key = getDirectKey()): Anthropic | null {
  if (!key) return null;
  // Tarayıcıdan doğrudan istek: anahtar sadece bu kişinin kendi tarayıcısında
  return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1 });
}

/** Anahtarı dener; çalışıyorsa kaydeder. 'ok' | 'invalid' | 'network' */
export async function saveDirectKey(raw: string): Promise<'ok' | 'invalid' | 'network'> {
  const key = raw.trim();
  if (!looksLikeKey(key)) return 'invalid';
  try {
    await directClient(key)!.models.list({ limit: 1 });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'invalid';
    return 'network';
  }
  try {
    sessionStorage.setItem(KEY, key);
  } catch {
    return 'network';
  }
  return 'ok';
}
