import { CARROTS_PER_LEVEL } from '../store';

export type Species = 'rabbit' | 'squirrel' | 'panda' | 'bear' | 'hedgehog' | 'fox' | 'koala';
export type Food = 'carrot' | 'acorn' | 'bamboo' | 'honey' | 'apple' | 'berries' | 'leaf';

export interface MascotInfo {
  species: Species;
  name: string;
  animal: string;
  food: Food;
  foodName: string;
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

/** Her seviyede (20 havuçta bir) yeni bir arkadaş katılır */
export const MASCOTS: MascotInfo[] = [
  { species: 'rabbit', name: 'Pofuduk', animal: 'Tavşan', food: 'carrot', foodName: 'Havuç', level: 1, tint: '#FFE6D3', about: 'İlk arkadaşın. Küçük adımları ve çıtır havuçları çok sever.', focusAction: 'filizini suluyor', harvestText: 'Filiz büyüdü, havuç topraktan çıktı!' },
  { species: 'squirrel', name: 'Fıstık', animal: 'Sincap', food: 'acorn', foodName: 'Palamut', level: 2, tint: '#FCE3C8', about: 'Her bitirdiğin işi palamut gibi biriktirir, hiçbirini unutmaz.', focusAction: 'meşe fidanını büyütüyor', harvestText: 'Meşe ağacı büyüdü, palamutlar düştü!' },
  { species: 'panda', name: 'Boncuk', animal: 'Panda', food: 'bamboo', foodName: 'Bambu', level: 3, tint: '#E3F1E1', about: 'Sakin ve sabırlı. Odak modunda yanında olmayı sever.', focusAction: 'yağmurla bambuları uzatıyor', harvestText: 'Bambular boy attı!' },
  { species: 'bear', name: 'Ballı', animal: 'Ayı', food: 'honey', foodName: 'Bal', level: 4, tint: '#FCEBC4', about: 'Tatlı mı tatlı. Zor günlerde sana sarılmaya hazır.', focusAction: 'arılarla bal kavanozunu dolduruyor', harvestText: 'Kavanoz balla doldu!' },
  { species: 'hedgehog', name: 'Diken', animal: 'Kirpi', food: 'apple', foodName: 'Elma', level: 5, tint: '#FBE0DC', about: 'Dışı dikenli, içi yumuşacık. Dağınık işleri toparlar.', focusAction: 'güneşte elmaları olgunlaştırıyor', harvestText: 'Elmalar kıpkırmızı oldu!' },
  { species: 'fox', name: 'Kızıl', animal: 'Tilki', food: 'berries', foodName: 'Böğürtlen', level: 6, tint: '#FFE0CC', about: 'Meraklı ve zeki. Erteleme tuzaklarını hemen fark eder.', focusAction: 'kelebekle böğürtlenleri olgunlaştırıyor', harvestText: 'Böğürtlenler olgunlaştı!' },
  { species: 'koala', name: 'Mışıl', animal: 'Koala', food: 'leaf', foodName: 'Okaliptüs', level: 7, tint: '#E4EEF2', about: 'Mola vermenin de bir başarı olduğunu sana hatırlatır.', focusAction: 'rüzgârda okaliptüs yaprakları açtırıyor', harvestText: 'Okaliptüs yaprakları açtı!' },
];

/** Bu arkadaşın açılması için gereken toplam havuç */
export const carrotsToUnlock = (m: MascotInfo) => (m.level - 1) * CARROTS_PER_LEVEL;

/** Şu anki arkadaş: açılmış en yüksek seviyeli maskot */
export const currentMascot = (level: number) => [...MASCOTS].reverse().find((m) => m.level <= level) ?? MASCOTS[0];

/** Toplam puandan (biten görev sayısı) o anki arkadaş: her 20'de bir sonraki */
export const mascotForPoints = (points: number) => currentMascot(Math.floor(Math.max(0, points) / CARROTS_PER_LEVEL) + 1);

/** "Palamut" → "palamut" */
export const foodWord = (m: MascotInfo) => m.foodName.toLocaleLowerCase('tr');
