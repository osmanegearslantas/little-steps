import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExpoSpeechRecognitionErrorEvent, ExpoSpeechRecognitionResultEvent } from 'expo-speech-recognition';

/**
 * Cihazın kendi ses tanıma motoru (iOS: Apple Speech, Android: Google, Web: Web Speech API).
 * Native modül Expo Go'da yoktur; o durumda uygulama çökmesin diye güvenli şekilde yüklenir
 * ve ekran "yazarak ekle" moduna düşer.
 */
type SpeechModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

let Speech: SpeechModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Speech = require('expo-speech-recognition').ExpoSpeechRecognitionModule as SpeechModule;
} catch {
  Speech = null;
}

export type SpeechStatus = 'idle' | 'listening' | 'paused' | 'unavailable' | 'denied' | 'error';

export function useSpeech(lang = 'tr-TR') {
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [committed, setCommitted] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const wantListening = useRef(false);
  const committedRef = useRef('');
  const interimRef = useRef('');
  /** Durdur'a basıldığında henüz kesinleşmemiş metin; motor son sonucu göndermezse bu eklenir. */
  const pendingRef = useRef<string | null>(null);
  const updateInterim = (t: string) => {
    interimRef.current = t;
    setInterim(t);
  };

  const available = (() => {
    try {
      return !!Speech && Speech.isRecognitionAvailable();
    } catch {
      return false;
    }
  })();

  const commit = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    committedRef.current = committedRef.current ? `${committedRef.current} ${t}` : t;
    setCommitted(committedRef.current);
  }, []);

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
    if (!Speech) return;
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
    return () => subs.forEach((s) => s.remove());
  }, [begin, commit]);

  useEffect(
    () => () => {
      wantListening.current = false;
      try {
        Speech?.abort();
      } catch {}
    },
    [],
  );

  const start = useCallback(async () => {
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
  }, [available, begin]);

  /** Dinlemeyi durdurur; son ara sonuç motorun kesin sonucuyla ya da 'end' olayında metne eklenir. */
  const pause = useCallback(() => {
    wantListening.current = false;
    pendingRef.current = interimRef.current || null;
    try {
      Speech?.stop();
    } catch {}
    setStatus('paused');
  }, [commit]);

  const setText = useCallback((t: string) => {
    committedRef.current = t;
    setCommitted(t);
    updateInterim('');
  }, []);

  const fullText = [committed, interim].filter(Boolean).join(' ');

  return { status, available, committed, interim, fullText, error, start, pause, setText };
}
