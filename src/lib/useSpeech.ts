import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExpoSpeechRecognitionErrorEvent, ExpoSpeechRecognitionResultEvent } from 'expo-speech-recognition';
import { getDictation, getDictationState, isArtifact, loadDictation, setDictationListener, startDictationNow } from './claudeHost';

/**
 * Konuşmayı yazıya çevirme. İki motor:
 *  - Telefon / tarayıcı: cihazın kendi ses tanıması (expo-speech-recognition)
 *  - claude.ai prototipi: sayfanın "dictation" yeteneği (sandbox'ta mikrofon başka türlü açılamaz)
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

export type SpeechStatus = 'idle' | 'loading' | 'listening' | 'paused' | 'unavailable' | 'denied' | 'error';

export function useSpeech(lang = 'tr-TR') {
  const artifact = isArtifact();
  const [status, setStatus] = useState<SpeechStatus>(
    artifact ? (getDictation() ? (['listening', 'starting'].includes(getDictationState()) ? 'listening' : 'idle') : 'loading') : 'idle',
  );
  const [committed, setCommitted] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dictationReady, setDictationReady] = useState(!!getDictation());
  const wantListening = useRef(false);
  const committedRef = useRef('');
  const interimRef = useRef('');
  /** Durdur'a basıldığında henüz kesinleşmemiş metin; motor son sonucu göndermezse bu eklenir. */
  const pendingRef = useRef<string | null>(null);

  const updateInterim = (t: string) => {
    interimRef.current = t;
    setInterim(t);
  };

  const commit = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    committedRef.current = committedRef.current ? `${committedRef.current} ${t}` : t;
    setCommitted(committedRef.current);
  }, []);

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
        else if (state === 'idle') {
          if (interimRef.current) {
            commit(interimRef.current);
            updateInterim('');
          }
          setStatus(reason === 'not_granted' ? 'denied' : 'paused');
          if (reason === 'dismissed') setError('Mikrofon izni penceresi kapandı, mikrofona tekrar dokun.');
          else if (reason && !['stopped', 'viewer_stopped', 'not_granted'].includes(reason)) setError(`Dinleme durdu (${reason})`);
        }
      },
    });
    return () => {
      alive = false;
      setDictationListener(null);
      if (['listening', 'starting'].includes(getDictationState())) getDictation()?.stop().catch(() => {});
    };
  }, [artifact, commit]);

  /* ---------- native / browser speech recognition ---------- */
  const available = artifact
    ? dictationReady
    : (() => {
        try {
          return !!Speech && Speech.isRecognitionAvailable();
        } catch {
          return false;
        }
      })();

  const begin = useCallback(() => {
    Speech?.start({
      lang,
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      maxAlternatives: 1,
      iosTaskHint: 'dictation',
      androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 6000 },
    });
  }, [lang]);

  useEffect(() => {
    if (artifact || !Speech) return;
    const subs = [
      Speech.addListener('start', () => setStatus('listening')),
      Speech.addListener('result', (e: ExpoSpeechRecognitionResultEvent) => {
        const text = e.results[0]?.transcript ?? '';
        if (e.isFinal) {
          pendingRef.current = null;
          commit(text);
          updateInterim('');
        } else {
          updateInterim(text);
        }
      }),
      Speech.addListener('error', (e: ExpoSpeechRecognitionErrorEvent) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return; // sessizlik normal
        if (e.error === 'not-allowed') {
          wantListening.current = false;
          setStatus('denied');
          return;
        }
        setError(e.message || e.error);
      }),
      Speech.addListener('end', () => {
        if (pendingRef.current) {
          commit(pendingRef.current);
          pendingRef.current = null;
          updateInterim('');
        }
        // Bazı cihazlar sessizlikte kendiliğinden durur: kullanıcı hâlâ konuşmak istiyorsa yeniden başlat.
        if (wantListening.current) {
          setTimeout(() => wantListening.current && begin(), 250);
        }
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      wantListening.current = false;
      try {
        Speech?.abort();
      } catch {}
    };
  }, [artifact, begin, commit]);

  /**
   * Dinlemeyi başlatır. claude.ai'de mutlaka bir dokunuşun içinden çağrılmalı
   * (tarayıcı izni için, öncesinde hiçbir şey beklenmeden).
   */
  const start = useCallback(async () => {
    if (artifact) {
      const started = startDictationNow(); // dokunuşun içinde, beklemeden
      if (!started) {
        setStatus(getDictation() ? 'idle' : 'loading');
        setError('Ses hazırlanıyor, bir saniye sonra tekrar dokun.');
        return false;
      }
      setError(null);
      setStatus('listening');
      try {
        await started;
        return true;
      } catch (e) {
        const code = (e as { code?: string; message?: string })?.code ?? (e as Error)?.message ?? 'bilinmeyen';
        if (code === 'not_granted') setStatus('denied');
        else {
          setStatus('paused');
          setError(code === 'dismissed' ? 'Mikrofon izni penceresi kapandı, tekrar dokun.' : `Ses başlatılamadı (${code})`);
        }
        return false;
      }
    }

    if (!Speech || !available) {
      setStatus('unavailable');
      return false;
    }
    const perm = await Speech.requestPermissionsAsync();
    if (!perm.granted) {
      setStatus('denied');
      return false;
    }
    setError(null);
    wantListening.current = true;
    setStatus('listening');
    begin();
    return true;
  }, [artifact, available, begin]);

  /** Dinlemeyi durdurur; son ara sonuç kesin sonuçla ya da dinleme bitince metne eklenir. */
  const pause = useCallback(async () => {
    if (artifact) {
      try {
        await getDictation()?.stop(); // son kelimeleri bekler
      } catch {}
      if (interimRef.current) {
        commit(interimRef.current);
        updateInterim('');
      }
      setStatus('paused');
      return;
    }
    wantListening.current = false;
    pendingRef.current = interimRef.current || null;
    try {
      Speech?.stop();
    } catch {}
    setStatus('paused');
  }, [artifact, commit]);

  const setText = useCallback((t: string) => {
    committedRef.current = t;
    setCommitted(t);
    updateInterim('');
  }, []);

  const fullText = [committed, interim].filter(Boolean).join(' ');
  /** En güncel metin (kapanış anında state henüz güncellenmemiş olabilir). */
  const getText = useCallback(() => [committedRef.current, interimRef.current].filter(Boolean).join(' ').trim(), []);

  /** claude.ai'de dinleme kendiliğinden başlatılamaz; kullanıcının dokunması gerekir. */
  const needsTapToStart = artifact;

  return { status, available, committed, interim, fullText, getText, error, start, pause, setText, needsTapToStart };
}
