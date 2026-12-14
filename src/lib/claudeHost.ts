/**
 * Uygulama claude.ai'de tıklanabilir prototip (artifact) olarak açıldığında,
 * sayfanın kendisi `window.claude` sunar:
 *  - "dictation": konuşmayı yazıya çevirir (sandbox'ta tarayıcı mikrofonu kapalıdır)
 *  - "sample": Claude'a soru sorar (sunucu gerektirmeden yapay zeka)
 * Telefonda (iOS/Android) bu nesne yoktur; orada native ses tanıma ve sunucu kullanılır.
 */

type ClaudeUse = (name: string) => Promise<unknown>;

export function claudeHost(): { use: ClaudeUse } | null {
  const c = (globalThis as { claude?: { use?: ClaudeUse } }).claude;
  return c && typeof c.use === 'function' ? (c as { use: ClaudeUse }) : null;
}

export const isArtifact = () => claudeHost() !== null;

/* ---------- Dictation ---------- */

export interface Dictation {
  start(): Promise<void>;
  stop(): Promise<void>;
  onPartial(cb: (e: { text: string }) => void): unknown;
  onFinal(cb: (e: { text: string }) => void): unknown;
  onState(cb: (e: { state: string; reason?: string }) => void): unknown;
}

export interface DictationListener {
  partial(text: string): void;
  final(text: string): void;
  state(state: string, reason?: string): void;
}

let dictation: Dictation | null = null;
let dictationReady: Promise<Dictation | null> | null = null;
let listener: DictationListener | null = null;

/** Tek bir kez bağlanır; olaylar o an ekranda olan dinleyiciye iletilir. */
export function loadDictation(): Promise<Dictation | null> {
  if (dictationReady) return dictationReady;
  const host = claudeHost();
  if (!host) return (dictationReady = Promise.resolve(null));
  dictationReady = host
    .use('dictation')
    .then((d) => {
      dictation = (d as Dictation) ?? null;
      if (dictation) {
        dictation.onPartial(({ text }) => listener?.partial(text));
        dictation.onFinal(({ text }) => listener?.final(text));
        dictation.onState(({ state, reason }) => listener?.state(state, reason));
      }
      return dictation;
    })
    .catch(() => null);
  return dictationReady;
}

export const getDictation = () => dictation;
export const setDictationListener = (l: DictationListener | null) => {
  listener = l;
};

/* ---------- Sample (ask Claude) ---------- */

export interface Sample {
  json(input: string, opts?: { modelTier?: 'quick' | 'default' | 'complex'; cache?: boolean }): Promise<unknown>;
}

export async function loadSample(): Promise<Sample | null> {
  const host = claudeHost();
  if (!host) return null;
  try {
    return ((await host.use('sample')) as Sample) ?? null;
  } catch {
    return null;
  }
}
