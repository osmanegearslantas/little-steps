import { dict } from '../i18n';
import { CARROTS_PER_LEVEL } from '../store';

export type Species = 'rabbit' | 'squirrel' | 'panda' | 'bear' | 'hedgehog' | 'fox' | 'koala';
export type Food = 'carrot' | 'acorn' | 'bamboo' | 'honey' | 'apple' | 'berries' | 'leaf';

export interface MascotInfo {
  species: Species;
  name: string;
  animal: string;
  food: Food;
  foodName: string;
  /** Cümle içinde kullanılan küçük harfli hali (ör. "palamut") */
  foodLower: string;
  /** Tekil: "+1 acorn" */
  foodOne: string;
  /** Hangi seviyede açılır */
  level: number;
  /** Kart arka planı */
  tint: string;
  about: string;
  /** Odak modunda ne yaptığı: "{name} {focusAction}" */
  focusAction: string;
  /** Süre bitince çıkan yazı */
  harvestText: string;
}

/** İsimler (name) burada sadece yedek; ekranda seçili dilin ismi görünür. Her seviyede (20 yiyecekte bir) yeni bir arkadaş katılır. Yazılar seçili dilden gelir (i18n mascotData). */
const BASE: Pick<MascotInfo, 'species' | 'name' | 'food' | 'level' | 'tint'>[] = [
  { species: 'rabbit', name: 'Pofuduk', food: 'carrot', level: 1, tint: '#FFE6D3' },
  { species: 'squirrel', name: 'Fıstık', food: 'acorn', level: 2, tint: '#FCE3C8' },
  { species: 'panda', name: 'Boncuk', food: 'bamboo', level: 3, tint: '#E3F1E1' },
  { species: 'bear', name: 'Ballı', food: 'honey', level: 4, tint: '#FCEBC4' },
  { species: 'hedgehog', name: 'Diken', food: 'apple', level: 5, tint: '#FBE0DC' },
  { species: 'fox', name: 'Kızıl', food: 'berries', level: 6, tint: '#FFE0CC' },
  { species: 'koala', name: 'Mışıl', food: 'leaf', level: 7, tint: '#E4EEF2' },
];

const localize = (b: (typeof BASE)[number]): MascotInfo => {
  const d = dict().mascotData[b.species];
  return { ...b, name: d.name, animal: d.animal, foodName: d.foodName, foodLower: d.food, foodOne: d.one, about: d.about, focusAction: d.focusAction, harvestText: d.harvestText };
};

/** Tüm arkadaşlar, seçili dilde */
export const allMascots = (): MascotInfo[] => BASE.map(localize);
export const MASCOT_COUNT = BASE.length;

/** Bu arkadaşın açılması için gereken toplam havuç */
export const carrotsToUnlock = (m: MascotInfo) => (m.level - 1) * CARROTS_PER_LEVEL;

/** Şu anki arkadaş: açılmış en yüksek seviyeli maskot */
export const currentMascot = (level: number): MascotInfo => localize([...BASE].reverse().find((m) => m.level <= level) ?? BASE[0]);

/** Toplam puandan (biten görev sayısı) o anki arkadaş: her 20'de bir sonraki */
export const mascotForPoints = (points: number) => currentMascot(Math.floor(Math.max(0, points) / CARROTS_PER_LEVEL) + 1);

/** Cümle içi yiyecek adı: "palamut", "acorns"… */
export const foodWord = (m: MascotInfo) => m.foodLower;
