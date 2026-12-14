import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { detectLang, dictFor, getLang as getLangNow, isLang, langInfo, setCurrentLang, type Dict, type Lang } from './i18n';
import { translateTexts } from './lib/ai';
import type { DraftTask, Task } from './types';

export const CARROTS_PER_LEVEL = 20;
const STORAGE_KEY = 'little-steps/v1';
/** Dil ayrı saklanır: "her şeyi sıfırla" dili değiştirmez */
const LANG_KEY = 'little-steps/lang';

interface Persisted {
  name: string;
  onboarded: boolean;
  carrots: number; // total carrots ever earned
  tasks: Task[];
}

interface Store extends Persisted {
  ready: boolean;
  /** Uygulama dili */
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Seçili dilin sözlüğü (useT ile de alınabilir) */
  t: Dict;
  /** Dil değişince görevler çevriliyor mu / çeviri başarısız mı */
  translating: 'idle' | 'busy' | 'failed';
  /** Çeviriyi tekrar dene */
  retryTranslate: () => void;
  /** Transcript handed from the Voice screen to the Review screen */
  transcript: string;
  setTranscript: (t: string) => void;
  finishOnboarding: (name: string) => void;
  setName: (name: string) => void;
  resetAll: () => void;
  addTasks: (drafts: DraftTask[]) => void;
  toggleStep: (taskId: string, stepId: string) => { completedTask: boolean };
  deleteTask: (taskId: string) => void;
  completeTask: (taskId: string) => { completedTask: boolean };
  /** Hatırlatmayı kur/değiştir (iso) ya da kaldır (null) */
  setReminder: (taskId: string, at: string | null) => void;
  markReminderFired: (taskId: string) => void;
  level: number;
  carrotsInLevel: number;
  /** Bumped when a carrot is earned so screens can celebrate */
  lastReward: number;
}

const Ctx = createContext<Store | null>(null);

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/**
 * Kayıtlı görevin dilini düzeltir:
 *  - dil seçeneğinden önceki görevler Türkçeydi
 *  - yapay zekasız yedek düzenleyicinin yaptığı görevler (adımları yedek adımlarla birebir aynı)
 *    başlıkta kullanıcının kendi kelimelerini taşır → dili bilinmiyor, çevrilsin
 */
function repairLang(t: Task): Task {
  if (!t.lang) return { ...t, lang: 'tr' };
  if (t.lang !== 'tr' && isLang(t.lang)) {
    const fallback = dictFor(t.lang).plan.offlineSteps.map(([s]) => s);
    if (t.steps.length === fallback.length && t.steps.every((s, i) => s.title === fallback[i])) return { ...t, lang: '?' };
  }
  return t;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Persisted>({ name: '', onboarded: false, carrots: 0, tasks: [] });
  const [transcript, setTranscript] = useState('');
  const [lang, setLangState] = useState<Lang>(() => {
    const l = detectLang();
    setCurrentLang(l);
    return l;
  });
  const [lastReward, setLastReward] = useState(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(STORAGE_KEY), AsyncStorage.getItem(LANG_KEY).catch(() => null)])
      .then(([raw, storedLang]) => {
        if (isLang(storedLang)) {
          setCurrentLang(storedLang);
          setLangState(storedLang);
        }
        if (raw) {
          const parsed = JSON.parse(raw) as Persisted;
          // Dil seçeneğinden önceki görevler Türkçe yazılmıştı
          parsed.tasks = (parsed.tasks ?? []).map(repairLang);
          setData(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, ready]);

  // ── Görevleri seçili dile çevirme ─────────────────────────────
  const [translating, setTranslating] = useState<'idle' | 'busy' | 'failed'>('idle');
  const translateRun = useRef(0);
  const translateTo = useCallback(async (l: Lang) => {
    const run = ++translateRun.current;
    const tasks = dataRef.current.tasks.filter((t) => t.lang !== l);
    if (!tasks.length) return setTranslating('idle');

    // 1) Daha önce bu dile çevrilmişse hemen geri koy
    const fromCache = (t: Task) => {
      const c = t.texts?.[l];
      return c && c.steps.length === t.steps.length ? c : null;
    };
    const keep = (t: Task): Task['texts'] => (t.lang && t.lang !== '?' ? { ...t.texts, [t.lang]: { title: t.title, steps: t.steps.map((s) => s.title) } } : t.texts);
    const apply = (t: Task, c: { title: string; steps: string[] }, texts: Task['texts']): Task => ({
      ...t,
      title: c.title,
      steps: t.steps.map((s, i) => ({ ...s, title: c.steps[i] ?? s.title })),
      lang: l,
      texts: { ...texts, [l]: c },
    });
    const cachedIds = new Set(tasks.filter(fromCache).map((t) => t.id));
    if (cachedIds.size) {
      setData((d) => ({ ...d, tasks: d.tasks.map((t) => (cachedIds.has(t.id) && t.lang !== l && fromCache(t) ? apply(t, fromCache(t)!, keep(t)) : t)) }));
    }

    // 2) Kalanları yapay zekayla tek seferde çevir
    const todo = tasks.filter((t) => !cachedIds.has(t.id));
    if (!todo.length) return setTranslating('idle');
    setTranslating('busy');
    const texts = todo.flatMap((t) => [t.title, ...t.steps.map((s) => s.title)]);
    const out = await translateTexts(texts, langInfo(l).english);
    if (run !== translateRun.current) return; // bu arada dil yine değişti
    if (!out) return setTranslating('failed');
    const result = new Map<string, { sent: Task; c: { title: string; steps: string[] } }>();
    let i = 0;
    for (const t of todo) {
      const c = { title: out[i], steps: out.slice(i + 1, i + 1 + t.steps.length) };
      i += 1 + t.steps.length;
      result.set(t.id, { sent: t, c });
    }
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => {
        const r = result.get(t.id);
        // Bu arada değişmiş görevi bozma
        if (!r || t.title !== r.sent.title || t.steps.length !== r.sent.steps.length) return t;
        return apply(t, r.c, keep(t));
      }),
    }));
    setTranslating('idle');
  }, []);

  // Dil değişince ve uygulama açılınca: başka dilde kalan görev varsa çevir
  // (yeni eklenen ama dili bilinmeyen görevler de: pending true olunca)
  const pending = data.tasks.some((t) => t.lang !== lang);
  useEffect(() => {
    if (ready && pending) translateTo(lang);
  }, [ready, lang, pending, translateTo]);
  const retryTranslate = useCallback(() => translateTo(lang), [translateTo, lang]);

  const setLang = useCallback((l: Lang) => {
    setCurrentLang(l);
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  }, []);

  const finishOnboarding = useCallback((name: string) => {
    setData((d) => ({ ...d, name: name.trim(), onboarded: true }));
  }, []);

  const setName = useCallback((name: string) => {
    setData((d) => ({ ...d, name: name.trim().slice(0, 24) }));
  }, []);

  /** Tüm görevleri, havuçları ve ismi siler; karşılama ekranından yeniden başlanır. */
  const resetAll = useCallback(() => {
    const empty = { name: '', onboarded: false, carrots: 0, tasks: [] };
    dataRef.current = empty;
    setData(empty);
  }, []);

  const addTasks = useCallback((drafts: DraftTask[]) => {
    const now = Date.now();
    const tasks: Task[] = drafts.map((d, i) => ({
      id: uid(),
      title: d.title,
      emoji: d.emoji,
      priority: d.priority,
      dueDate: d.dueDate,
      reminderTime: d.reminderTime,
      reminder: !!d.reminderAt,
      reminderAt: d.reminderAt ?? null,
      reminderFired: false,
      steps: d.steps.map((s) => ({ id: uid(), title: s.title, minutes: s.minutes, done: false })),
      done: false,
      createdAt: now + i,
      lang: d.lang ?? getLangNow(),
    }));
    setData((d) => ({ ...d, tasks: [...tasks, ...d.tasks] }));
  }, []);

  const toggleStep = useCallback((taskId: string, stepId: string) => {
    let completedTask = false;
    const d = dataRef.current;
    const tasks = d.tasks.map((t) => {
      if (t.id !== taskId) return t;
      const steps = t.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
      const allDone = steps.length > 0 && steps.every((s) => s.done);
      if (allDone && !t.done) completedTask = true;
      return { ...t, steps, done: allDone, completedAt: allDone ? (t.done ? t.completedAt : Date.now()) : undefined };
    });
    // Bir görev ilk kez tamamlandığında 1 havuç kazanılır.
    const next = { ...d, tasks, carrots: d.carrots + (completedTask ? 1 : 0) };
    dataRef.current = next;
    setData(next);
    if (completedTask) setLastReward(Date.now());
    return { completedTask };
  }, []);

  /** Görevi tümüyle bitir (Odak Mod): tüm adımlar biter, ilk kez bitiyorsa 1 havuç */
  const completeTask = useCallback((taskId: string) => {
    let completedTask = false;
    const d = dataRef.current;
    const tasks = d.tasks.map((t) => {
      if (t.id !== taskId) return t;
      if (!t.done) completedTask = true;
      return { ...t, steps: t.steps.map((st) => ({ ...st, done: true })), done: true, completedAt: t.completedAt ?? Date.now() };
    });
    const next = { ...d, tasks, carrots: d.carrots + (completedTask ? 1 : 0) };
    dataRef.current = next;
    setData(next);
    if (completedTask) setLastReward(Date.now());
    return { completedTask };
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== taskId) }));
  }, []);

  const setReminder = useCallback((taskId: string, at: string | null) => {
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, reminderAt: at, reminder: !!at, reminderFired: false } : t)),
    }));
  }, []);

  const markReminderFired = useCallback((taskId: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, reminderFired: true } : t)) }));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...data,
      ready,
      lang,
      setLang,
      t: dictFor(lang),
      translating,
      retryTranslate,
      transcript,
      setTranscript,
      finishOnboarding,
      setName,
      resetAll,
      addTasks,
      toggleStep,
      deleteTask,
      completeTask,
      setReminder,
      markReminderFired,
      level: Math.floor(data.carrots / CARROTS_PER_LEVEL) + 1,
      carrotsInLevel: data.carrots % CARROTS_PER_LEVEL,
      lastReward,
    }),
    [data, ready, lang, setLang, translating, retryTranslate, transcript, finishOnboarding, setName, resetAll, addTasks, toggleStep, deleteTask, completeTask, setReminder, markReminderFired, lastReward],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Seçili dilin sözlüğü: const t = useT(); t.home.addTask */
export function useT() {
  return useStore().t;
}
