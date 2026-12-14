import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { detectLang, dictFor, isLang, setCurrentLang, type Dict, type Lang } from './i18n';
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
          setData(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, ready]);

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
    [data, ready, lang, setLang, transcript, finishOnboarding, setName, resetAll, addTasks, toggleStep, deleteTask, completeTask, setReminder, markReminderFired, lastReward],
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
