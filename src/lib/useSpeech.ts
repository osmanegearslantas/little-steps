import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { ExpoSpeechRecognitionErrorEvent, ExpoSpeechRecognitionResultEvent } from 'expo-speech-recognition';
import { dict, locale } from '../i18n';
import { getDictation, getDictationState, isArtifact, loadDictation, setDictationListener, startDictationNow } from './claudeHost';

/**
 * Konuşmayı yazıya çevirme. Üç ortam, tek arayüz:
 *  - iPhone / Android uygulaması: cihazın ses tanıması (expo-speech-recognition).
 *    İlk kullanımda iOS "Mikrofon" ve "Konuşma Tanıma" izinlerini sorar.
 *  - Tarayıcı (iPhone Safari, Chrome): aynı kütüphanenin web hali (webkitSpeechRecognition).
 *    Tarayıcı izni dinleme başlarken sorar; bu yüzden bir dokunuşun içinden başlatılır.
 *  - claude.ai prototipi: sayfanın "dictation" yeteneği.
 * Native modül Expo Go'da yoktur; o durumda uygulama çökmez, "yazarak ekle" moduna düşer.
 */
type SpeechModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

let Speech: SpeechModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Speech = require('expo-speech-recognition').ExpoSpeechRecognitionModule as SpeechModule;
} catch {
  Speech = null;
}

const IS_WEB = Platform.OS === 'web';
/** Ses tanıma dili: uygulama dilinden (ör. tr-TR, en-US) */

export type SpeechStatus = 'idle' | 'loading' | 'listening' | 'paused' | 'unavailable' | 'denied' | 'error';

/* ------------------------------------------------------------------ */
/* Cihaz / tarayıcı ses motoru (ekrandan bağımsız, modül seviyesinde)  */
/* ------------------------------------------------------------------ */

type EngineEvent =
  | { kind: 'partial' | 'final'; text: string }
  | { kind: 'state'; state: 'listening' | 'idle'; reason?: string }
  | { kind: 'error'; message: string };

interface EngineListener {
  (e: EngineEvent): void;
}

let engineListener: EngineListener | null = null;
let engineQueue: EngineEvent[] = [];
let engineState: 'idle' | 'starting' | 'listening' = 'idle';
let wantListening = false;
/** Bu dinleme süresince motor en az bir kez gerçekten başladı mı (iPhone: kendiliğinden yeniden başlatma reddi izin reddi değildir) */
let startedThisRun = false;
let subscribed = false;
let idleWaiters: (() => void)[] = [];

function emit(e: EngineEvent) {
  if (e.kind === 'state') {
    engineState = e.state;
    if (e.state === 'idle') {
      idleWaiters.forEach((w) => w());
      idleWaiters = [];
    }
  }
  if (engineListener) engineListener(e);
  else {
    engineQueue.push(e);
    if (engineQueue.length > 300) engineQueue = engineQueue.slice(-300);
  }
}

function beginEngine() {
  Speech?.start({
    lang: locale(),
    interimResults: true,
    // iPhone Safari'de sürekli mod metni tekrarlayabiliyor: web'de kısa oturumlar açıp kendimiz yeniden başlatıyoruz.
    continuous: !IS_WEB,
    addsPunctuation: true,
    maxAlternatives: 1,
    iosTaskHint: 'dictation',
    androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 6000 },
  });
}

function ensureSubscribed() {
  if (subscribed || !Speech) return;
  subscribed = true;
  Speech.addListener('start', () => {
    startedThisRun = true;
    emit({ kind: 'state', state: 'listening' });
  });
  Speech.addListener('result', (e: ExpoSpeechRecognitionResultEvent) => {
    const text = e.results[0]?.transcript ?? '';
    emit({ kind: e.isFinal ? 'final' : 'partial', text });
  });
  Speech.addListener('error', (e: ExpoSpeechRecognitionErrorEvent) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return; // sessizlik normal
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      wantListening = false;
      // iPhone Safari, dokunuş olmadan yeniden başlatmayı reddeder: daha önce dinlediysek bu izin reddi değil,
      // sadece duraklama. Kişi mikrofona tekrar dokunarak devam eder.
      emit({ kind: 'state', state: 'idle', reason: startedThisRun ? 'stopped' : 'not_granted' });
      return;
    }
    emit({ kind: 'error', message: e.message || e.error });
  });
  Speech.addListener('end', () => {
    // Sessizlikte motor kendiliğinden durur: kullanıcı hâlâ konuşmak istiyorsa hemen yeniden başlat.
    if (wantListening) {
      setTimeout(() => {
        if (!wantListening) return emit({ kind: 'state', state: 'idle', reason: 'stopped' });
        try {
          beginEngine();
        } catch {
          wantListening = false;
          emit({ kind: 'state', state: 'idle', reason: 'stopped' });
        }
      }, 150);
      return;
    }
    // Hata zaten "durdu" bildirdiyse (ör. izin reddi) onu ezme
    if (engineState !== 'idle') emit({ kind: 'state', state: 'idle', reason: 'stopped' });
  });
}

function engineAvailable() {
  try {
    return !!Speech && Speech.isRecognitionAvailable();
  } catch {
    return false;
  }
}

function engineStart() {
  ensureSubscribed();
  engineQueue = [];
  wantListening = true;
  startedThisRun = false;
  engineState = 'starting';
  beginEngine();
}

/** Durdurur ve motorun son kelimeleri göndermesini bekler (en çok 1.5 sn). */
function engineStop(): Promise<void> {
  wantListening = false;
  if (engineState === 'idle') return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(resolve, 1500);
    idleWaiters.push(() => {
      clearTimeout(t);
      resolve();
    });
    try {
      Speech?.stop();
    } catch {
      resolve();
    }
  });
}

/**
 * Mikrofon butonuna dokunulduğu AN çağrılır (araya hiçbir bekleme girmeden),
 * böylece tarayıcı / claude.ai izin penceresini açabilir ve ses ekranı açılır açılmaz yazmaya başlar.
 * Telefon uygulamasında izin sorusu ses ekranında sorulur; orada false döner.
 */
export function startListeningNow(): boolean {
  if (isArtifact()) return startDictationNow() !== null;
  if (!IS_WEB || !engineAvailable()) return false;
  try {
    engineStart();
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Ekran hook'u                                                        */
/* ------------------------------------------------------------------ */

export function useSpeech() {
  const artifact = isArtifact();
  const initialStatus = (): SpeechStatus => {
    if (artifact) {
      if (!getDictation()) return 'loading';
      return ['listening', 'starting'].includes(getDictationState()) ? 'listening' : 'idle';
    }
    if (!engineAvailable()) return 'unavailable';
    return engineState === 'idle' ? 'idle' : 'listening';
  };

  const [status, setStatus] = useState<SpeechStatus>(initialStatus);
  const [committed, setCommitted] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dictationReady, setDictationReady] = useState(!!getDictation());
  /** iOS izni bir kez reddedildiyse tekrar sorulamaz; Ayarlar'a yönlendiririz. */
  const [canAskAgain, setCanAskAgain] = useState(true);
  const committedRef = useRef('');
  const interimRef = useRef('');

  const updateInterim = (t: string) => {
    interimRef.current = t;
    setInterim(t);
  };

  const commit = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    // Bazı motorlar son cümleyi iki kez gönderir: aynı parça art arda gelirse ekleme.
    if (committedRef.current.endsWith(t)) return;
    committedRef.current = committedRef.current ? `${committedRef.current} ${t}` : t;
    setCommitted(committedRef.current);
  }, []);

  /** Dinleme bittiğinde, kesinleşmemiş son parçayı metne ekle. */
  const flushInterim = useCallback(() => {
    if (interimRef.current) {
      commit(interimRef.current);
      updateInterim('');
    }
  }, [commit]);

  const onIdle = useCallback(
    (reason?: string) => {
      flushInterim();
      if (reason === 'not_granted') {
        setStatus('denied');
        return;
      }
      setStatus('paused');
      if (reason === 'dismissed') setError(dict().voice.errDismissed);
      else if (reason && !['stopped', 'viewer_stopped', 'hidden'].includes(reason)) setError(`Dinleme durdu (${reason})`);
    },
    [flushInterim],
  );

  /* ---------- claude.ai dictation ---------- */
  useEffect(() => {
    if (!artifact) return;
    let alive = true;
    loadDictation().then((d) => {
      if (!alive) return;
      setDictationReady(!!d);
      setStatus((cur) => (!d ? 'unavailable' : cur === 'loading' ? (getDictationState() === 'listening' ? 'listening' : 'idle') : cur));
    });
    setDictationListener({
      partial: (t) => updateInterim(t),
      final: (t) => {
        commit(t);
        updateInterim('');
      },
      state: (state, reason) => {
        if (state === 'listening') setStatus('listening');
        else if (state === 'idle') onIdle(reason);
      },
    });
    return () => {
      alive = false;
      setDictationListener(null);
      if (['listening', 'starting'].includes(getDictationState())) getDictation()?.stop().catch(() => {});
    };
  }, [artifact, commit, onIdle]);

  /* ---------- cihaz / tarayıcı motoru ---------- */
  useEffect(() => {
    if (artifact || !Speech) return;
    ensureSubscribed();
    engineListener = (e) => {
      if (e.kind === 'partial') updateInterim(e.text);
      else if (e.kind === 'final') {
        commit(e.text);
        updateInterim('');
      } else if (e.kind === 'state') {
        if (e.state === 'listening') setStatus('listening');
        // Web'de her kısa oturumun sonunda motor yeniden başlar: o arada "durdu" gösterme.
        else if (!wantListening) onIdle(e.reason);
        else flushInterim();
      } else if (e.kind === 'error') setError(e.message);
    };
    // Ekran açılmadan önce gelen kelimeler (mikrofona ana ekranda basıldıysa)
    const queued = engineQueue;
    engineQueue = [];
    queued.forEach((e) => engineListener?.(e));
    return () => {
      engineListener = null;
      if (wantListening || engineState !== 'idle') {
        wantListening = false;
        try {
          Speech?.abort();
        } catch {}
        engineState = 'idle';
      }
    };
  }, [artifact, commit, onIdle, flushInterim]);

  const available = artifact ? dictationReady : engineAvailable();

  /**
   * Dinlemeyi başlatır. Tarayıcıda ve claude.ai'de mutlaka bir dokunuşun içinden çağrılmalı.
   * Telefonda önce iOS / Android izinlerini sorar.
   */
  const start = useCallback(async () => {
    setError(null);

    if (artifact) {
      const started = startDictationNow();
      if (!started) {
        setStatus(getDictation() ? 'idle' : 'loading');
        setError(dict().voice.errLoading);
        return false;
      }
      setStatus('listening');
      try {
        await started;
        return true;
      } catch (e) {
        const code = (e as { code?: string; message?: string })?.code ?? (e as Error)?.message ?? 'bilinmeyen';
        if (code === 'not_granted') setStatus('denied');
        else {
          setStatus('paused');
          setError(code === 'dismissed' ? dict().voice.errDismissed : dict().voice.errStart(code));
        }
        return false;
      }
    }

    if (!Speech || !available) {
      setStatus('unavailable');
      return false;
    }

    if (IS_WEB) {
      // Tarayıcı izni start() ile birlikte sorar: araya await koymadan başlat.
      try {
        engineStart();
        setStatus('listening');
        return true;
      } catch (e) {
        setStatus('paused');
        setError(dict().voice.errStart((e as Error)?.message ?? dict().voice.errUnknown));
        return false;
      }
    }

    // iPhone / Android: sistem izin pencereleri ("Mikrofon" ve "Konuşma Tanıma")
    const perm = await Speech.requestPermissionsAsync();
    if (!perm.granted) {
      setCanAskAgain(perm.canAskAgain);
      setStatus('denied');
      return false;
    }
    try {
      engineStart();
      setStatus('listening');
      return true;
    } catch (e) {
      setStatus('paused');
      setError(dict().voice.errStart((e as Error)?.message ?? dict().voice.errUnknown));
      return false;
    }
  }, [artifact, available]);

  /** Dinlemeyi durdurur ve son kelimeleri bekler. */
  const pause = useCallback(async () => {
    if (artifact) {
      try {
        await getDictation()?.stop();
      } catch {}
    } else {
      await engineStop();
    }
    flushInterim();
    setStatus('paused');
  }, [artifact, flushInterim]);

  const setText = useCallback((t: string) => {
    committedRef.current = t;
    setCommitted(t);
    updateInterim('');
  }, []);

  const fullText = [committed, interim].filter(Boolean).join(' ');
  /** En güncel metin (kapanış anında state henüz güncellenmemiş olabilir). */
  const getText = useCallback(() => [committedRef.current, interimRef.current].filter(Boolean).join(' ').trim(), []);

  /** Tarayıcıda ve claude.ai'de dinleme kendiliğinden başlatılamaz; bir dokunuş gerekir. */
  const needsTapToStart = artifact || IS_WEB;

  return { status, available, committed, interim, fullText, getText, error, start, pause, setText, needsTapToStart, canAskAgain };
}
