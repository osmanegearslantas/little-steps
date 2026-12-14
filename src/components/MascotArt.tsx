import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Food, Species } from '../lib/mascots';

/**
 * Maskot koleksiyonu çizimleri — Pofuduk ile aynı tarz:
 * yumuşak renkler, koyu kahve kontur, pembe yanaklar, elinde kendi yiyeceği.
 * Koordinat sistemi 200x220 (Bunny ile aynı).
 */

const OUTLINE = '#5A463C';
const CHEEK = '#FFAEB9';
const INNER_EAR = '#FFC4CB';
const SW = 3;

type Palette = { fur: string; belly: string; dark?: string };

const PALETTES: Record<Exclude<Species, 'rabbit'>, Palette> = {
  squirrel: { fur: '#E8A66B', belly: '#F8E6CF', dark: '#C9844C' },
  panda: { fur: '#FFFFFF', belly: '#FFFFFF', dark: '#3F3A40' },
  bear: { fur: '#C98F5F', belly: '#EFD3AA', dark: '#A8734A' },
  hedgehog: { fur: '#F5E2C6', belly: '#FBEFDD', dark: '#8E6547' },
  fox: { fur: '#F2914F', belly: '#FFF6EC', dark: '#5A463C' },
  koala: { fur: '#B3B9C3', belly: '#E7EAEF', dark: '#4A4550' },
};

const RABBIT: Palette = { fur: '#F7F0E8', belly: '#FFFFFF', dark: '#EADFD3' };

export function MascotArt({ species, size = 120 }: { species: Species; size?: number }) {
  const p = species === 'rabbit' ? RABBIT : PALETTES[species];
  const food = FOOD_OF[species];
  return (
    <Svg width={size} height={size * 1.1} viewBox="0 0 200 220">
      {/* Arkada kalanlar: kuyruk, kulak, diken */}
      {behind(species, p)}

      {/* Gövde */}
      <Ellipse cx={100} cy={166} rx={46} ry={42} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
      <Ellipse cx={100} cy={172} rx={30} ry={28} fill={p.belly} />
      {/* Ayaklar */}
      <Ellipse cx={76} cy={205} rx={17} ry={10} fill={species === 'panda' ? p.dark : p.fur} stroke={OUTLINE} strokeWidth={SW} />
      <Ellipse cx={124} cy={205} rx={17} ry={10} fill={species === 'panda' ? p.dark : p.fur} stroke={OUTLINE} strokeWidth={SW} />

      {/* Kulaklar (başın arkasında) */}
      {ears(species, p)}

      {/* Baş */}
      <Circle cx={100} cy={92} r={52} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
      {face(species, p)}

      {/* Elindeki yiyecek + patiler */}
      <G transform="translate(78 140) scale(1.1)">{foodShapes(food)}</G>
      <Ellipse cx={80} cy={170} rx={12} ry={10} fill={species === 'panda' ? p.dark : p.fur} stroke={OUTLINE} strokeWidth={SW} />
      <Ellipse cx={120} cy={170} rx={12} ry={10} fill={species === 'panda' ? p.dark : p.fur} stroke={OUTLINE} strokeWidth={SW} />
    </Svg>
  );
}

const FOOD_OF: Record<Species, Food> = {
  rabbit: 'carrot',
  squirrel: 'acorn',
  panda: 'bamboo',
  bear: 'honey',
  hedgehog: 'apple',
  fox: 'berries',
  koala: 'leaf',
};

function behind(species: Species, p: Palette) {
  if (species === 'squirrel')
    return (
      <Path
        d="M128 196 C182 200 204 140 182 98 C166 68 128 70 130 100 C132 122 162 122 160 146 C158 168 140 176 128 184 Z"
        fill={p.dark}
        stroke={OUTLINE}
        strokeWidth={SW}
        strokeLinejoin="round"
      />
    );
  if (species === 'fox')
    return (
      <G>
        <Path d="M132 200 C186 204 200 150 176 118 C160 150 142 168 124 180 Z" fill={PALETTES.fox.fur} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />
        <Path d="M176 118 C186 132 188 146 184 160 C176 150 170 140 168 130 Z" fill="#FFF6EC" />
      </G>
    );
  if (species === 'hedgehog') {
    // Başın ve sırtın etrafında dikenler
    const pts: string[] = [];
    const cx = 100;
    const cy = 100;
    const n = 15;
    for (let i = 0; i <= n * 2; i++) {
      const a = Math.PI * (0.95 + (i / (n * 2)) * 1.1);
      const r = i % 2 === 0 ? 56 : 74;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return <Path d={`M${pts.join(' L')} Z`} fill={p.dark} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />;
  }
  return null;
}

function ears(species: Species, p: Palette) {
  switch (species) {
    case 'rabbit':
      return (
        <G>
          <Path d="M70 60 C58 20 66 -2 80 4 C92 10 90 40 86 58 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Path d="M74 52 C68 26 72 12 79 14 C85 18 84 38 82 52 Z" fill={INNER_EAR} />
          <Path d="M130 60 C142 20 134 -2 120 4 C108 10 110 40 114 58 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Path d="M126 52 C132 26 128 12 121 14 C115 18 116 38 118 52 Z" fill={INNER_EAR} />
        </G>
      );
    case 'squirrel':
      return (
        <G>
          <Path d="M58 66 L64 22 L92 50 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />
          <Path d="M66 56 L68 34 L84 50 Z" fill={INNER_EAR} />
          <Path d="M142 66 L136 22 L108 50 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />
          <Path d="M134 56 L132 34 L116 50 Z" fill={INNER_EAR} />
        </G>
      );
    case 'fox':
      return (
        <G>
          <Path d="M54 70 L58 16 L94 48 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />
          <Path d="M58 30 L58 16 L70 27 Z" fill={OUTLINE} />
          <Path d="M146 70 L142 16 L106 48 Z" fill={p.fur} stroke={OUTLINE} strokeWidth={SW} strokeLinejoin="round" />
          <Path d="M142 30 L142 16 L130 27 Z" fill={OUTLINE} />
        </G>
      );
    case 'panda':
      return (
        <G>
          <Circle cx={56} cy={50} r={18} fill={p.dark} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={144} cy={50} r={18} fill={p.dark} stroke={OUTLINE} strokeWidth={SW} />
        </G>
      );
    case 'bear':
      return (
        <G>
          <Circle cx={58} cy={50} r={18} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={58} cy={50} r={9} fill={p.belly} />
          <Circle cx={142} cy={50} r={18} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={142} cy={50} r={9} fill={p.belly} />
        </G>
      );
    case 'hedgehog':
      return (
        <G>
          <Circle cx={66} cy={56} r={11} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={134} cy={56} r={11} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
        </G>
      );
    case 'koala':
      return (
        <G>
          <Circle cx={50} cy={66} r={27} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={52} cy={68} r={15} fill="#F6DDE2" />
          <Circle cx={150} cy={66} r={27} fill={p.fur} stroke={OUTLINE} strokeWidth={SW} />
          <Circle cx={148} cy={68} r={15} fill="#F6DDE2" />
        </G>
      );
  }
}

function eyes(cy = 92, white = false) {
  return (
    <G>
      <Circle cx={80} cy={cy} r={6.5} fill={white ? '#FFFFFF' : OUTLINE} />
      <Circle cx={120} cy={cy} r={6.5} fill={white ? '#FFFFFF' : OUTLINE} />
      {white && <Circle cx={80} cy={cy} r={4} fill="#2C2730" />}
      {white && <Circle cx={120} cy={cy} r={4} fill="#2C2730" />}
      <Circle cx={82.5} cy={cy - 2.5} r={2} fill="#FFFFFF" />
      <Circle cx={122.5} cy={cy - 2.5} r={2} fill="#FFFFFF" />
    </G>
  );
}

const cheeks = (
  <G>
    <Ellipse cx={66} cy={108} rx={10} ry={6.5} fill={CHEEK} opacity={0.75} />
    <Ellipse cx={134} cy={108} rx={10} ry={6.5} fill={CHEEK} opacity={0.75} />
  </G>
);

const smile = <Path d="M92 112 Q100 119 108 112" stroke={OUTLINE} strokeWidth={2.6} fill="none" strokeLinecap="round" />;

function face(species: Species, p: Palette) {
  switch (species) {
    case 'panda':
      return (
        <G>
          <Ellipse cx={79} cy={94} rx={13} ry={17} fill={p.dark} transform="rotate(25 79 94)" />
          <Ellipse cx={121} cy={94} rx={13} ry={17} fill={p.dark} transform="rotate(-25 121 94)" />
          {eyes(94, true)}
          {cheeks}
          <Ellipse cx={100} cy={106} rx={6} ry={4.5} fill={p.dark} />
          {smile}
        </G>
      );
    case 'bear':
      return (
        <G>
          {eyes(88)}
          {cheeks}
          <Ellipse cx={100} cy={110} rx={21} ry={16} fill={p.belly} />
          <Ellipse cx={100} cy={104} rx={7} ry={5} fill={OUTLINE} />
          <Path d="M93 114 Q100 120 107 114" stroke={OUTLINE} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'fox':
      return (
        <G>
          <Path d="M52 98 C64 124 86 130 100 112 C114 130 136 124 148 98 C140 132 118 144 100 144 C82 144 60 132 52 98 Z" fill={p.belly} />
          {eyes(90)}
          {cheeks}
          <Ellipse cx={100} cy={108} rx={6} ry={4.5} fill={OUTLINE} />
          {smile}
        </G>
      );
    case 'koala':
      return (
        <G>
          {eyes(90)}
          {cheeks}
          <Ellipse cx={100} cy={106} rx={11} ry={14} fill={p.dark} />
          <Ellipse cx={97} cy={100} rx={3} ry={4} fill="#FFFFFF" opacity={0.5} />
          <Path d="M93 124 Q100 128 107 124" stroke={OUTLINE} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'hedgehog':
      return (
        <G>
          {eyes(94)}
          {cheeks}
          <Circle cx={100} cy={108} r={6} fill={OUTLINE} />
          {smile}
        </G>
      );
    default:
      return (
        <G>
          {eyes(92)}
          {cheeks}
          <Ellipse cx={100} cy={104} rx={5} ry={3.8} fill="#F48FA0" />
          {smile}
        </G>
      );
  }
}

/** Yiyecek şekilleri: 40x40 kutuda */
export function foodShapes(food: Food) {
  switch (food) {
    case 'carrot':
      return (
        <G>
          <Path d="M20 10 C12 10 10 15 12 21 L18 36 Q20 38 22 36 L28 21 C30 15 28 10 20 10 Z" fill="#FF8A3D" stroke="#C9531A" strokeWidth={1.6} />
          <Path d="M15 17 h4 M16 23 h4 M21 20 h4" stroke="#C9531A" strokeWidth={1.4} strokeLinecap="round" />
          <Path d="M20 10 C18 5 15 4 12 4 C14 7 16 9 19 10 Z" fill="#6CBF7A" />
          <Path d="M20 10 C20 5 22 2 24 1 C24 5 23 8 21 10 Z" fill="#58A867" />
        </G>
      );
    case 'acorn':
      return (
        <G>
          <Ellipse cx={20} cy={25} rx={11} ry={12} fill="#D9A066" stroke="#8E6547" strokeWidth={1.6} />
          <Path d="M7 18 C8 10 32 10 33 18 C33 21 7 21 7 18 Z" fill="#8E6547" />
          <Path d="M12 15 h16 M14 12.5 h12" stroke="#6E4C35" strokeWidth={1.2} />
          <Path d="M20 11 C20 7 22 5 24 5" stroke="#6E4C35" strokeWidth={2} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'bamboo':
      return (
        <G>
          <Rect x={16} y={2} width={8} height={36} rx={3} fill="#8CCB7E" stroke="#4E9A52" strokeWidth={1.6} />
          <Path d="M16 14 h8 M16 26 h8" stroke="#4E9A52" strokeWidth={1.8} />
          <Path d="M24 13 C30 8 36 8 39 9 C35 13 30 15 24 15 Z" fill="#6CBF7A" />
          <Path d="M16 25 C10 20 4 20 1 21 C5 25 10 27 16 27 Z" fill="#6CBF7A" />
        </G>
      );
    case 'honey':
      return (
        <G>
          <Path d="M8 16 C6 34 12 38 20 38 C28 38 34 34 32 16 Z" fill="#F4B942" stroke="#B9812A" strokeWidth={1.6} />
          <Rect x={7} y={10} width={26} height={7} rx={3} fill="#E9A23A" stroke="#B9812A" strokeWidth={1.6} />
          <Path d="M12 17 C12 22 15 22 15 18 M24 17 C24 25 28 25 27 18" stroke="#FFD36B" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Rect x={13} y={24} width={14} height={8} rx={2} fill="#FFF3D6" />
        </G>
      );
    case 'apple':
      return (
        <G>
          <Path d="M20 13 C12 8 4 13 5 23 C6 33 13 38 20 35 C27 38 34 33 35 23 C36 13 28 8 20 13 Z" fill="#F06B6B" stroke="#B84545" strokeWidth={1.6} />
          <Path d="M20 13 C20 9 21 6 23 4" stroke="#7A5236" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M22 8 C26 4 31 4 33 5 C30 9 26 10 22 9 Z" fill="#6CBF7A" />
          <Ellipse cx={12} cy={20} rx={2.5} ry={4} fill="#FFFFFF" opacity={0.45} />
        </G>
      );
    case 'berries':
      return (
        <G>
          <Path d="M20 4 C16 8 10 9 6 8 C10 4 16 2 20 4 Z" fill="#6CBF7A" />
          <Circle cx={14} cy={20} r={7} fill="#6B5CC9" stroke="#463A93" strokeWidth={1.4} />
          <Circle cx={26} cy={20} r={7} fill="#7A6BD8" stroke="#463A93" strokeWidth={1.4} />
          <Circle cx={20} cy={30} r={7} fill="#6B5CC9" stroke="#463A93" strokeWidth={1.4} />
          <Circle cx={12} cy={18} r={1.6} fill="#FFFFFF" opacity={0.6} />
          <Circle cx={24} cy={18} r={1.6} fill="#FFFFFF" opacity={0.6} />
        </G>
      );
    case 'leaf':
      return (
        <G>
          <Path d="M20 38 C20 26 20 14 21 2" stroke="#6E8B5E" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M20 30 C10 30 5 24 4 18 C12 18 18 22 20 30 Z" fill="#8FC1A8" stroke="#5E9479" strokeWidth={1.3} />
          <Path d="M21 22 C31 22 36 16 37 10 C29 10 23 14 21 22 Z" fill="#9CCDB3" stroke="#5E9479" strokeWidth={1.3} />
          <Path d="M21 12 C14 11 11 6 11 2 C17 3 20 7 21 12 Z" fill="#8FC1A8" stroke="#5E9479" strokeWidth={1.3} />
        </G>
      );
  }
}

/** Tek başına yiyecek simgesi (kartlardaki etiketler için) */
export function FoodIcon({ food, size = 18 }: { food: Food; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {foodShapes(food)}
    </Svg>
  );
}
