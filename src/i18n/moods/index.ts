import type { Lang } from '../index';
import { deMood } from './de';
import { enMood } from './en';
import { esMood } from './es';
import { frMood } from './fr';
import { itMood } from './it';
import { jaMood } from './ja';
import { ptMood } from './pt';
import { ruMood } from './ru';
import { trMood, type Mood, type MoodDict } from './tr';
import { zhMood } from './zh';

export { MOODS, MOOD_EMOJI, MOOD_TINT, type Mood, type MoodDict } from './tr';

const MOOD_DICTS: Record<Lang, MoodDict> = { tr: trMood, en: enMood, es: esMood, fr: frMood, de: deMood, pt: ptMood, it: itMood, ru: ruMood, zh: zhMood, ja: jaMood };

export const moodDictFor = (l: Lang): MoodDict => MOOD_DICTS[l];

// Art arda aynı mektup çıkmasın
const last: Partial<Record<Mood, number>> = {};
/** Bu duygu için bir mektup seç (bir önceki hariç); istenirse belirli bir sonrakine geç */
export function pickLetter(mood: Mood, after?: number): number {
  const n = 3;
  let i: number;
  if (after != null) i = (after + 1) % n;
  else {
    const prev = last[mood];
    const options = [0, 1, 2].filter((x) => x !== prev);
    i = options[Math.floor(Math.random() * options.length)];
  }
  last[mood] = i;
  return i;
}

export const fillLetter = (s: string, vars: { task: string; name: string }) =>
  s.replace(/\{task\}/g, vars.task).replace(/\{name\}/g, vars.name);
