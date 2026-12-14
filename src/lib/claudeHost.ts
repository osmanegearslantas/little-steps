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
/** Son bilinen dinleme durumu ve ekran henüz açılmadan gelen olaylar (mikrofona ana ekranda basılınca). */
let lastState = 'idle';
type Pending = { kind: 'partial' | 'final'; text: string } | { kind: 'state'; state: string; reason?: string };
let pending: Pending[] = [];
const emit = (e: Pending) => {
  if (e.kind === 'state') lastState = e.state;
  if (!listener) {
    pending.push(e);
    if (pending.length > 200) pending = pending.slice(-200);
    return;
  }
  if (e.kind === 'partial') listener.partial(e.text);
  else if (e.kind === 'final') listener.final(e.text);
  else if (e.kind === 'state') listener.state(e.state, e.reason);
};
export const getDictationState = () => lastState;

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
        dictation.onPartial(({ text }) => emit({ kind: 'partial', text }));
        dictation.onFinal(({ text }) => emit({ kind: 'final', text }));
        dictation.onState(({ state, reason }) => emit({ kind: 'state', state, reason }));
      }
      return dictation;
    })
    .catch(() => null);
  return dictationReady;
}

export const getDictation = () => dictation;
export const setDictationListener = (l: DictationListener | null) => {
  listener = l;
  if (l) {
    const queued = pending;
    pending = [];
    queued.forEach(emit);
  }
};

/**
 * Dinlemeyi hemen başlatır. Tarayıcı izni için bir dokunuşun içinden, araya hiçbir bekleme
 * girmeden çağrılmalı. Önceki kayıttan kalan olaylar temizlenir.
 */
export function startDictationNow(): Promise<void> | null {
  const d = dictation;
  if (!d) return null;
  pending = [];
  lastState = 'starting';
  const p = d.start();
  p.catch((e: { code?: string; message?: string }) => emit({ kind: 'state', state: 'idle', reason: e?.code ?? e?.message ?? 'error' }));
  return p;
}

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
