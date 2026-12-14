import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Species } from '../lib/mascots';
import { foodShapes } from './MascotArt';

/**
 * Odak modunda tavşan dışındaki arkadaşların büyüttüğü yiyecekler.
 * Her biri 100x130'luk bir kutuda çizilir (taban y≈126), `growth` 0..1 ile büyür.
 * `active` (sayaç çalışırken) iken her birinin kendi küçük animasyonu oynar:
 *  - Sincap: meşe fidanı ağaca dönüşür, palamutlar belirir, sonbahar yaprakları süzülür
 *  - Panda: bambu boğum boğum uzar, üstünde yağmur bulutu yağdırır
 *  - Ayı: kovanın etrafında arılar uçar, bal damlar ve kavanoz dolar
 *  - Kirpi: elma ağacı önce çiçek açar, sonra elmalar yeşilden kırmızıya döner; güneş parlar
 *  - Tilki: böğürtlen çalısı büyür, meyveler yeşilden mora döner; kelebek uçar
 *  - Koala: okaliptüs dalı uzar, yapraklar teker teker açar; hafif rüzgâr eser
 */
export const GROWER_RATIO = 1.3;

export function Grower({ species, growth, active, width }: { species: Exclude<Species, 'rabbit'>; growth: number; active: boolean; width: number }) {
  const g = Math.max(0, Math.min(1, growth));
  const k = width / 100;
  const props = { g, active, k, width };
  switch (species) {
    case 'squirrel':
      return <OakScene {...props} />;
    case 'panda':
      return <BambooScene {...props} />;
    case 'bear':
      return <HoneyScene {...props} />;
    case 'hedgehog':
      return <AppleScene {...props} />;
    case 'fox':
      return <BerryScene {...props} />;
    case 'koala':
      return <EucalyptusScene {...props} />;
  }
}

type SceneProps = { g: number; active: boolean; k: number; width: number };

// ---------- yardımcılar ----------

function useLoop(active: boolean, duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      v.stopAnimation();
      return;
    }
    v.setValue(0);
    const a = Animated.loop(
      Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true })]),
    );
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  return v;
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * clamp(t)).toString(16).padStart(2, '0')).join('');
}

/** Bitkiyi tabanından hafifçe sallar */
function Sway({ active, width, children, amp = 2.5 }: { active: boolean; width: number; children: React.ReactNode; amp?: number }) {
  const v = useLoop(active, 3200);
  const rotate = v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', `${amp}deg`, '0deg', `${-amp}deg`, '0deg'] });
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width, height: width * GROWER_RATIO, transformOrigin: '50% 97%', transform: [{ rotate }] }}>
      {children}
    </Animated.View>
  );
}

function Canvas({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <Svg width={width} height={width * GROWER_RATIO} viewBox="0 0 100 130">
      {children}
    </Svg>
  );
}

/** Kutu koordinatında (100x130) bir noktaya yerleşen hareketli parça */
function Piece({ k, x, y, style, children }: { k: number; x: number; y: number; style?: object; children: React.ReactNode }) {
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x * k, top: y * k }, style]}>
      {children}
    </Animated.View>
  );
}

/** Ağaç: gövde + yuvarlak taç. Taç merkezi ve yarıçapı döner. */
function treeShape(g: number, crown: [string, string]) {
  const trunkH = 16 + 50 * g;
  const tw = 5 + 5 * g;
  const top = 126 - trunkH;
  const r = 9 + 25 * g;
  const cx = 50;
  const cy = top - r * 0.35;
  const el = (
    <G>
      <Ellipse cx={50} cy={127} rx={16 + 10 * g} ry={3.5} fill="#B9825A" opacity={0.5} />
      <Path d={`M${50 - tw / 2} 127 L${50 - tw / 2 + 1} ${top + 4} L${50 + tw / 2 - 1} ${top + 4} L${50 + tw / 2} 127 Z`} fill="#9B6B4A" stroke="#7A5236" strokeWidth={1.4} strokeLinejoin="round" />
      <Circle cx={cx - r * 0.55} cy={cy + r * 0.2} r={r * 0.68} fill={crown[1]} />
      <Circle cx={cx + r * 0.55} cy={cy + r * 0.2} r={r * 0.68} fill={crown[1]} />
      <Circle cx={cx} cy={cy - r * 0.2} r={r * 0.8} fill={crown[0]} />
      <Circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.22} fill="#FFFFFF" opacity={0.18} />
    </G>
  );
  return { el, cx, cy, r };
}

// ---------- Sincap: meşe ağacı + palamutlar + süzülen yapraklar ----------

function OakScene({ g, active, k, width }: SceneProps) {
  const t = treeShape(g, ['#86C27A', '#6FAF63']);
  const spots: [number, number][] = [
    [-0.5, 0.25],
    [0.48, 0.32],
    [0.05, -0.35],
    [-0.15, 0.55],
    [0.62, -0.08],
  ];
  const count = g < 0.25 ? 0 : Math.min(5, Math.floor(((g - 0.25) / 0.7) * 5) + 1);
  const leaves = [useLoop(active, 3600, 0), useLoop(active, 3600, 1200), useLoop(active, 3600, 2400)];
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      <Sway active={active} width={width} amp={1.6}>
        <Canvas width={width}>
          {t.el}
          {spots.slice(0, count).map(([dx, dy], i) => (
            <G key={i} transform={`translate(${t.cx + dx * t.r - 5} ${t.cy + dy * t.r - 5}) scale(0.25)`}>
              {foodShapes('acorn')}
            </G>
          ))}
        </Canvas>
      </Sway>
      {active &&
        leaves.map((v, i) => (
          <Piece
            key={i}
            k={k}
            x={t.cx - 22 + i * 18}
            y={t.cy}
            style={{
              opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, (126 - t.cy) * k] }) },
                { translateX: v.interpolate({ inputRange: [0, 0.33, 0.66, 1], outputRange: [0, 8 * k, -4 * k, 6 * k] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '320deg'] }) },
              ],
            }}
          >
            <Svg width={8 * k} height={8 * k} viewBox="0 0 10 10">
              <Path d="M5 0 C9 2 9 8 5 10 C1 8 1 2 5 0 Z" fill={i === 1 ? '#E8C25A' : '#F2A65A'} />
            </Svg>
          </Piece>
        ))}
    </View>
  );
}

// ---------- Panda: bambu + yağmur bulutu ----------

function BambooScene({ g, active, k, width }: SceneProps) {
  const stalks = [
    { x: 34, max: 6 },
    { x: 52, max: 7 },
    { x: 69, max: 5 },
  ];
  const seg = 12.5;
  const cloud = useLoop(active, 2600);
  const drops = [useLoop(active, 900, 0), useLoop(active, 900, 300), useLoop(active, 900, 600)];
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      <Canvas width={width}>
        <Ellipse cx={52} cy={127} rx={30} ry={3.5} fill="#B9825A" opacity={0.5} />
        {stalks.map((s, i) => {
          const n = Math.max(1, Math.round(0.6 + g * s.max));
          const h = n * seg;
          const top = 126 - h;
          return (
            <G key={i}>
              <Rect x={s.x - 3.5} y={top} width={7} height={h} rx={3} fill={i === 1 ? '#8CCB7E' : '#9AD38C'} stroke="#4E9A52" strokeWidth={1.4} />
              {Array.from({ length: n - 1 }, (_, j) => (
                <Path key={j} d={`M${s.x - 3.5} ${126 - (j + 1) * seg} h7`} stroke="#4E9A52" strokeWidth={1.6} />
              ))}
              {/* tepe yaprakları */}
              <Path d={`M${s.x} ${top + 3} C${s.x + 6} ${top - 3} ${s.x + 13} ${top - 3} ${s.x + 16} ${top - 2} C${s.x + 12} ${top + 2} ${s.x + 6} ${top + 4} ${s.x} ${top + 3} Z`} fill="#6CBF7A" />
              {n > 2 && (
                <Path d={`M${s.x} ${top + seg + 3} C${s.x - 6} ${top + seg - 3} ${s.x - 13} ${top + seg - 3} ${s.x - 16} ${top + seg - 2} C${s.x - 12} ${top + seg + 2} ${s.x - 6} ${top + seg + 4} ${s.x} ${top + seg + 3} Z`} fill="#58A867" />
              )}
            </G>
          );
        })}
      </Canvas>
      {active && (
        <>
          <Piece
            k={k}
            x={26}
            y={-2}
            style={{ transform: [{ translateX: cloud.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 6 * k, 0] }) }] }}
          >
            <Svg width={52 * k} height={22 * k} viewBox="0 0 52 22">
              <Circle cx={16} cy={13} r={9} fill="#CCDBE8" />
              <Circle cx={28} cy={9} r={9} fill="#DAE6F0" />
              <Circle cx={38} cy={13} r={8} fill="#CCDBE8" />
              <Rect x={10} y={12} width={34} height={9} rx={4.5} fill="#CCDBE8" />
            </Svg>
          </Piece>
          {drops.map((d, i) => (
            <Piece
              key={i}
              k={k}
              x={36 + i * 12}
              y={18}
              style={{
                opacity: d.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, 34 * k] }) }],
              }}
            >
              <Svg width={3.6 * k} height={5 * k} viewBox="0 0 10 14">
                <Path d="M5 0 C5 0 0 7 0 9.5 A5 5 0 0 0 10 9.5 C10 7 5 0 5 0 Z" fill="#7EC4EA" />
              </Svg>
            </Piece>
          ))}
        </>
      )}
    </View>
  );
}

// ---------- Ayı: arı kovanı + arılar + dolan bal kavanozu ----------

function HoneyScene({ g, active, k, width }: SceneProps) {
  const orbit = [useLoop(active, 2400, 0), useLoop(active, 3000, 500)];
  const drip = useLoop(active, 1400);
  const jarTop = 90;
  const jarH = 36;
  const fill = (jarH - 6) * (0.06 + 0.94 * g);
  const hx = 60;
  const hy = 38;
  const pts = 9;
  const ring = (r: number, flip: number) => ({
    x: Array.from({ length: pts }, (_, i) => Math.cos((i / (pts - 1)) * Math.PI * 2) * r * k),
    y: Array.from({ length: pts }, (_, i) => Math.sin((i / (pts - 1)) * Math.PI * 2) * r * 0.55 * k * flip),
  });
  const rings = [ring(26, 1), ring(20, -1)];
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      <Canvas width={width}>
        {/* dal */}
        <Path d="M104 10 C80 8 60 12 36 9" stroke="#8B5E3C" strokeWidth={5} strokeLinecap="round" fill="none" />
        <Path d="M78 9 C80 4 86 2 90 3 C86 6 82 8 78 9 Z" fill="#6CBF7A" />
        <Path d={`M${hx} 11 v6`} stroke="#8B5E3C" strokeWidth={2} />
        {/* kovan */}
        <G>
          <Ellipse cx={hx} cy={hy + 16} rx={14} ry={7} fill="#E9A23A" stroke="#B9812A" strokeWidth={1.4} />
          <Ellipse cx={hx} cy={hy + 6} rx={18} ry={8} fill="#F4B942" stroke="#B9812A" strokeWidth={1.4} />
          <Ellipse cx={hx} cy={hy - 4} rx={16} ry={7.5} fill="#F7C65A" stroke="#B9812A" strokeWidth={1.4} />
          <Ellipse cx={hx} cy={hy - 13} rx={11} ry={6} fill="#F9D27A" stroke="#B9812A" strokeWidth={1.4} />
          <Ellipse cx={hx} cy={hy + 8} rx={4} ry={3.4} fill="#6E4C35" />
        </G>
        {/* kavanoz */}
        <Ellipse cx={hx} cy={127} rx={22} ry={3.5} fill="#B9825A" opacity={0.45} />
        <Rect x={hx - 16} y={jarTop} width={32} height={jarH} rx={8} fill="#FFF8EA" stroke="#C99A4A" strokeWidth={1.6} />
        <Rect x={hx - 13} y={jarTop + jarH - 3 - fill} width={26} height={fill} rx={5} fill="#F4B942" />
        <Rect x={hx - 10} y={jarTop + 6} width={4} height={12} rx={2} fill="#FFFFFF" opacity={0.6} />
        <Rect x={hx - 18} y={jarTop - 3} width={36} height={6} rx={3} fill="#E3C79A" stroke="#C99A4A" strokeWidth={1.4} />
      </Canvas>
      {active && (
        <>
          <Piece
            k={k}
            x={hx - 1.6}
            y={hy + 18}
            style={{
              opacity: drip.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [{ translateY: drip.interpolate({ inputRange: [0, 1], outputRange: [0, (jarTop - hy - 20) * k] }) }],
            }}
          >
            <Svg width={3.4 * k} height={5 * k} viewBox="0 0 10 14">
              <Path d="M5 0 C5 0 0 7 0 9.5 A5 5 0 0 0 10 9.5 C10 7 5 0 5 0 Z" fill="#F4B942" />
            </Svg>
          </Piece>
          {orbit.map((v, i) => {
            const steps = Array.from({ length: pts }, (_, j) => j / (pts - 1));
            return (
              <Piece
                key={i}
                k={k}
                x={hx - 5}
                y={hy - 4}
                style={{
                  transform: [
                    { translateX: v.interpolate({ inputRange: steps, outputRange: rings[i].x }) },
                    { translateY: v.interpolate({ inputRange: steps, outputRange: rings[i].y }) },
                  ],
                }}
              >
                <Bee size={10 * k} />
              </Piece>
            );
          })}
        </>
      )}
    </View>
  );
}

function Bee({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Ellipse cx={8} cy={6} rx={4} ry={5} fill="#FFFFFF" opacity={0.85} transform="rotate(-20 8 6)" />
      <Ellipse cx={13} cy={6} rx={4} ry={5} fill="#FFFFFF" opacity={0.85} transform="rotate(20 13 6)" />
      <Ellipse cx={10} cy={12} rx={7} ry={5} fill="#FFD36B" stroke="#5A463C" strokeWidth={1.2} />
      <Path d="M8 7.5 v9 M12 7.5 v9" stroke="#5A463C" strokeWidth={2} />
      <Circle cx={15.5} cy={11} r={1} fill="#5A463C" />
    </Svg>
  );
}

// ---------- Kirpi: elma ağacı (çiçek → yeşil → kırmızı elma) + güneş ----------

function AppleScene({ g, active, k, width }: SceneProps) {
  const t = treeShape(g, ['#8ACB7C', '#74B868']);
  const spots: [number, number][] = [
    [-0.5, 0.2],
    [0.45, 0.28],
    [0, -0.4],
    [-0.12, 0.5],
    [0.6, -0.12],
    [-0.62, -0.2],
  ];
  const sun = useLoop(active, 9000);
  const pulse = useLoop(active, 2000);
  const flowers = g >= 0.2 && g < 0.5;
  const apples = g >= 0.5;
  const ar = 2.6 + ((g - 0.5) / 0.5) * 2.6;
  const color = mix('#A8D26A', '#F06B6B', (g - 0.62) / 0.33);
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      {active && (
        <Piece
          k={k}
          x={70}
          y={-4}
          style={{
            transform: [
              { rotate: sun.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
              { scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.08, 1] }) },
            ],
          }}
        >
          <Svg width={28 * k} height={28 * k} viewBox="0 0 28 28">
            {Array.from({ length: 8 }, (_, i) => (
              <Rect key={i} x={13} y={1} width={2.4} height={5} rx={1.2} fill="#FFC94D" transform={`rotate(${i * 45} 14 14)`} />
            ))}
            <Circle cx={14} cy={14} r={7} fill="#FFD36B" />
          </Svg>
        </Piece>
      )}
      <Sway active={active} width={width} amp={1.2}>
        <Canvas width={width}>
          {t.el}
          {spots.map(([dx, dy], i) => {
            const x = t.cx + dx * t.r;
            const y = t.cy + dy * t.r;
            if (flowers && i < 1 + Math.floor(((g - 0.2) / 0.3) * 6))
              return (
                <G key={i}>
                  {[0, 72, 144, 216, 288].map((a) => (
                    <Circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 2.2} cy={y + Math.sin((a * Math.PI) / 180) * 2.2} r={1.8} fill="#FFFFFF" />
                  ))}
                  <Circle cx={x} cy={y} r={1.3} fill="#F59BB0" />
                </G>
              );
            if (apples)
              return (
                <G key={i}>
                  <Circle cx={x} cy={y} r={ar} fill={color} stroke={mix('#7FA84A', '#B84545', (g - 0.62) / 0.33)} strokeWidth={0.9} />
                  <Path d={`M${x} ${y - ar} l1 -2`} stroke="#7A5236" strokeWidth={1} />
                  <Circle cx={x - ar * 0.35} cy={y - ar * 0.3} r={ar * 0.25} fill="#FFFFFF" opacity={0.45} />
                </G>
              );
            return null;
          })}
        </Canvas>
      </Sway>
    </View>
  );
}

// ---------- Tilki: böğürtlen çalısı + kelebek ----------

function BerryScene({ g, active, k, width }: SceneProps) {
  const s = 0.4 + 0.6 * g;
  const fly = useLoop(active, 4200);
  const flap = useLoop(active, 260);
  const berries: [number, number][] = [
    [38, 104],
    [58, 98],
    [48, 112],
    [66, 112],
    [30, 116],
    [52, 88],
    [70, 102],
    [40, 92],
  ];
  const count = g < 0.12 ? 0 : Math.min(berries.length, Math.ceil(((g - 0.12) / 0.8) * berries.length));
  const ripe = (g - 0.45) / 0.45;
  const fillC = mix('#A8D26A', '#6B5CC9', ripe);
  const strokeC = mix('#7FA84A', '#463A93', ripe);
  const steps = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
  const fx = steps.map((t) => Math.sin(t * Math.PI * 2) * 30 * k);
  const fy = steps.map((t) => Math.sin(t * Math.PI * 4) * 10 * k);
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      <Canvas width={width}>
        <Ellipse cx={50} cy={127} rx={34 * s} ry={3.5} fill="#B9825A" opacity={0.5} />
        <G transform={`translate(50 126) scale(${s}) translate(-50 -126)`}>
          <Circle cx={32} cy={110} r={17} fill="#5FA35C" />
          <Circle cx={68} cy={110} r={17} fill="#5FA35C" />
          <Circle cx={50} cy={96} r={20} fill="#6FB46A" />
          <Ellipse cx={50} cy={114} rx={30} ry={14} fill="#6FB46A" />
          <Circle cx={44} cy={90} r={5} fill="#FFFFFF" opacity={0.15} />
          {berries.slice(0, count).map(([x, y], i) => (
            <G key={i}>
              <Circle cx={x} cy={y} r={4.2} fill={fillC} stroke={strokeC} strokeWidth={1} />
              <Circle cx={x - 1.3} cy={y - 1.3} r={1} fill="#FFFFFF" opacity={0.6} />
            </G>
          ))}
        </G>
      </Canvas>
      {active && (
        <Piece
          k={k}
          x={44}
          y={58}
          style={{
            transform: [
              { translateX: fly.interpolate({ inputRange: steps, outputRange: fx }) },
              { translateY: fly.interpolate({ inputRange: steps, outputRange: fy }) },
            ],
          }}
        >
          <Animated.View style={{ transform: [{ scaleX: flap.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.35, 1] }) }] }}>
            <Svg width={13 * k} height={11 * k} viewBox="0 0 26 22">
              <Path d="M13 11 C8 0 0 2 2 9 C3 13 9 13 13 11 Z" fill="#FF9FB8" stroke="#D96A8A" strokeWidth={1.2} />
              <Path d="M13 11 C18 0 26 2 24 9 C23 13 17 13 13 11 Z" fill="#FF9FB8" stroke="#D96A8A" strokeWidth={1.2} />
              <Path d="M13 11 C9 14 5 20 9 20 C11 20 12 16 13 11 Z" fill="#FFC1D2" />
              <Path d="M13 11 C17 14 21 20 17 20 C15 20 14 16 13 11 Z" fill="#FFC1D2" />
              <Rect x={12} y={7} width={2} height={11} rx={1} fill="#5A463C" />
            </Svg>
          </Animated.View>
        </Piece>
      )}
    </View>
  );
}

// ---------- Koala: okaliptüs dalı + rüzgâr ----------

function EucalyptusScene({ g, active, k, width }: SceneProps) {
  const h = 22 + 84 * g;
  const top = 126 - h;
  const leafCount = 1 + Math.floor(g * 7);
  const wind = [useLoop(active, 2600, 0), useLoop(active, 2600, 900), useLoop(active, 2600, 1700)];
  const leaves = Array.from({ length: leafCount }, (_, i) => {
    const f = 0.25 + (i / 8) * 0.8;
    const y = 126 - h * Math.min(0.97, f);
    const side = i % 2 === 0 ? -1 : 1;
    const size = 0.75 + 0.35 * clamp(g * 1.5 - i * 0.1);
    return { y, side, size };
  });
  return (
    <View style={{ width, height: width * GROWER_RATIO }}>
      <Sway active={active} width={width} amp={3}>
        <Canvas width={width}>
          <Ellipse cx={50} cy={127} rx={18} ry={3.5} fill="#B9825A" opacity={0.5} />
          <Path d={`M50 127 C47 ${126 - h * 0.4} 54 ${126 - h * 0.7} 50 ${top}`} stroke="#A99A8A" strokeWidth={4} strokeLinecap="round" fill="none" />
          {leaves.map((l, i) => (
            <G key={i} transform={`translate(50 ${l.y}) scale(${l.side * l.size} ${l.size})`}>
              <Path d="M0 0 C6 -6 16 -6 24 2 C16 8 6 6 0 0 Z" fill={i % 3 === 0 ? '#8FC1A8' : '#9CCDB3'} stroke="#5E9479" strokeWidth={1.1} />
              <Path d="M2 0 C9 0 16 1 22 2" stroke="#5E9479" strokeWidth={0.8} fill="none" />
            </G>
          ))}
          <G transform={`translate(50 ${top}) rotate(-90) scale(0.8)`}>
            <Path d="M0 0 C6 -5 14 -5 20 1 C14 6 6 5 0 0 Z" fill="#B4DCC6" stroke="#5E9479" strokeWidth={1.1} />
          </G>
        </Canvas>
      </Sway>
      {active &&
        wind.map((v, i) => (
          <Piece
            key={i}
            k={k}
            x={-10}
            y={30 + i * 22}
            style={{
              opacity: v.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 0.9, 0.9, 0] }),
              transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 80 * k] }) }],
            }}
          >
            <Svg width={26 * k} height={8 * k} viewBox="0 0 26 8">
              <Path d="M1 5 C6 1 10 1 14 4 C18 7 22 6 25 3" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" />
            </Svg>
          </Piece>
        ))}
    </View>
  );
}
