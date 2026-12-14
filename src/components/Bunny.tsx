import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { foodShapes } from './MascotArt';

export type BunnyMood = 'idle' | 'happy' | 'listening' | 'thinking' | 'sleepy';

const FUR = '#F7F0E8';
const FUR_SHADE = '#EADFD3';
const OUTLINE = '#5A463C';
const INNER_EAR = '#FFC4CB';
const CHEEK = '#FFAEB9';

/**
 * Little Steps ADHD maskotu: Pofuduk tavşan.
 * Kulaklar ayrı katmanlarda çizilir ki bağımsız olarak sallanabilsin.
 * Koordinat sistemi 200x220; `size` genişliği belirler.
 */
export function Bunny({
  size = 180,
  mood = 'idle',
  holding = false,
  lively = false,
}: {
  size?: number;
  mood?: BunnyMood;
  holding?: boolean;
  /** Daha belirgin hareket: daha yüksek zıplama + tabandan hafif sağa sola sallanma (ana sayfa, koleksiyon) */
  lively?: boolean;
}) {
  const s = size / 200;
  const bounce = useRef(new Animated.Value(0)).current;
  const sway = useSway(lively);
  const earL = useRef(new Animated.Value(0)).current;
  const earR = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);

  // Nefes alma / zıplama
  useEffect(() => {
    bounce.setValue(0);
    const speed = bounceSpeed(mood);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: speed, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: speed, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, bounce]);

  // Kulak kıpırdatma
  useEffect(() => {
    const wiggle = (v: Animated.Value, delay: number, amp: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: amp, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: -amp * 0.4, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      );
    const fast = mood === 'listening' || mood === 'happy';
    const a = wiggle(earL, fast ? 200 : 2200, fast ? 1 : 0.6, fast ? 220 : 380);
    const b = wiggle(earR, fast ? 500 : 3100, fast ? 1 : 0.6, fast ? 260 : 420);
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
      earL.setValue(0);
      earR.setValue(0);
    };
  }, [mood, earL, earR]);

  // Düşünürken baş eğme
  useEffect(() => {
    if (mood !== 'thinking') {
      Animated.timing(tilt, { toValue: 0, duration: 300, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(tilt, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(tilt, { toValue: -0.6, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, tilt]);

  // Göz kırpma
  useEffect(() => {
    if (mood === 'sleepy') return;
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        schedule();
      }, 2200 + Math.random() * 2600);
    };
    schedule();
    return () => clearTimeout(t);
  }, [mood]);

  const jump = bounceJump(mood, lively);
  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, jump * s] });
  const scaleY = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, bounceStretch(mood, lively)] });
  const rotate = tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] });
  const earBase = mood === 'listening' ? 4 : mood === 'sleepy' ? 28 : 10;
  const earLRot = earL.interpolate({ inputRange: [-1, 1], outputRange: [`${-earBase - 12}deg`, `${-earBase + 12}deg`] });
  const earRRot = earR.interpolate({ inputRange: [-1, 1], outputRange: [`${earBase - 12}deg`, `${earBase + 12}deg`] });

  const shadowScale = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, mood === 'happy' ? 0.75 : 0.93] });

  return (
    <Animated.View style={{ width: size, height: 230 * s, transformOrigin: '50% 95%', transform: [{ rotate: sway }] }}>
      <Animated.View
        style={[styles.shadow, { left: 45 * s, top: 212 * s, width: 110 * s, height: 14 * s, borderRadius: 999, transform: [{ scaleX: shadowScale }] }]}
      />
      <Animated.View style={{ position: 'absolute', inset: 0, transform: [{ translateY }, { rotate }, { scaleY }] }}>
        <Ear x={50} rot={earLRot} s={s} />
        <Ear x={114} rot={earRRot} s={s} />
        <Svg width={size} height={220 * s} viewBox="0 0 200 220" style={StyleSheet.absoluteFill}>
          {/* Body */}
          <Ellipse cx={100} cy={182} rx={56} ry={36} fill={FUR} stroke={OUTLINE} strokeWidth={3.5} />
          <Ellipse cx={100} cy={190} rx={30} ry={20} fill="#FFFFFF" opacity={0.8} />
          {/* Feet */}
          <Ellipse cx={72} cy={212} rx={18} ry={8} fill={FUR} stroke={OUTLINE} strokeWidth={3} />
          <Ellipse cx={128} cy={212} rx={18} ry={8} fill={FUR} stroke={OUTLINE} strokeWidth={3} />
          {/* Head */}
          <Ellipse cx={100} cy={118} rx={64} ry={56} fill={FUR} stroke={OUTLINE} strokeWidth={3.5} />
          <Path d="M48 140 Q100 182 152 140" fill="none" stroke={FUR_SHADE} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
          {/* Cheeks */}
          <Ellipse cx={62} cy={136} rx={11} ry={7} fill={CHEEK} opacity={mood === 'happy' ? 0.95 : 0.7} />
          <Ellipse cx={138} cy={136} rx={11} ry={7} fill={CHEEK} opacity={mood === 'happy' ? 0.95 : 0.7} />
          <Eyes mood={mood} blink={blink} />
          {/* Nose + mouth */}
          <Ellipse cx={100} cy={130} rx={6} ry={4.5} fill="#FF8FA3" stroke={OUTLINE} strokeWidth={2} />
          <Mouth mood={mood} />
          {/* Elindeki havuç (koleksiyon ve ana sayfa) */}
          {holding && <G transform="translate(100 166) rotate(-28) scale(1.45) translate(-20 -22)">{foodShapes('carrot')}</G>}
          {/* Paws */}
          <Ellipse cx={80} cy={170} rx={11} ry={8} fill={FUR} stroke={OUTLINE} strokeWidth={3} />
          <Ellipse cx={120} cy={170} rx={11} ry={8} fill={FUR} stroke={OUTLINE} strokeWidth={3} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Tüm maskotlar (tavşan ve diğerleri) aynı hareket ayarlarını kullanır, böylece hızları tutarlı olur.
 */
export const bounceSpeed = (mood: BunnyMood) => (mood === 'happy' ? 420 : mood === 'listening' ? 900 : mood === 'sleepy' ? 2200 : 1400);
export const bounceJump = (mood: BunnyMood, lively: boolean) => (mood === 'happy' ? -18 : mood === 'listening' ? -3 : mood === 'sleepy' ? -2 : lively ? -13 : -5);
export const bounceStretch = (mood: BunnyMood, lively: boolean) => (mood === 'happy' ? 1.04 : lively ? 1.035 : 1.015);

/** Tabandan sağa sola yumuşak sallanma (lively). Kapalıyken 0. */
export function useSway(on: boolean, amp = 4, duration = 1700) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) {
      v.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: -1, duration: duration * 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, v, duration]);
  return v.interpolate({ inputRange: [-1, 1], outputRange: [`${-amp}deg`, `${amp}deg`] });
}

function Ear({ x, rot, s }: { x: number; rot: Animated.AnimatedInterpolation<string>; s: number }) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x * s,
        top: 0,
        width: 36 * s,
        height: 100 * s,
        transformOrigin: '50% 95%',
        transform: [{ rotate: rot }],
      }}
    >
      <Svg width={36 * s} height={100 * s} viewBox="0 0 36 100">
        <Ellipse cx={18} cy={52} rx={15.5} ry={46} fill={FUR} stroke={OUTLINE} strokeWidth={3.5} />
        <Ellipse cx={18} cy={56} rx={7.5} ry={33} fill={INNER_EAR} />
      </Svg>
    </Animated.View>
  );
}

function Eyes({ mood, blink }: { mood: BunnyMood; blink: boolean }) {
  if (mood === 'happy') {
    return (
      <G stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" fill="none">
        <Path d="M70 118 Q78 106 86 118" />
        <Path d="M114 118 Q122 106 130 118" />
      </G>
    );
  }
  if (mood === 'sleepy' || blink) {
    return (
      <G stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" fill="none">
        <Path d="M70 116 Q78 122 86 116" />
        <Path d="M114 116 Q122 122 130 116" />
      </G>
    );
  }
  // thinking: gözler yukarı bakar
  const dy = mood === 'thinking' ? -4 : 0;
  const dx = mood === 'thinking' ? 3 : 0;
  return (
    <G>
      <Ellipse cx={78} cy={114} rx={8.5} ry={10} fill={OUTLINE} />
      <Ellipse cx={122} cy={114} rx={8.5} ry={10} fill={OUTLINE} />
      <Circle cx={80 + dx} cy={110 + dy} r={3.2} fill="#FFFFFF" />
      <Circle cx={124 + dx} cy={110 + dy} r={3.2} fill="#FFFFFF" />
      <Circle cx={75 + dx} cy={118 + dy} r={1.5} fill="#FFFFFF" opacity={0.8} />
      <Circle cx={119 + dx} cy={118 + dy} r={1.5} fill="#FFFFFF" opacity={0.8} />
    </G>
  );
}

function Mouth({ mood }: { mood: BunnyMood }) {
  if (mood === 'happy') {
    return (
      <G>
        <Path d="M88 138 Q100 156 112 138 Z" fill="#E86C7E" stroke={OUTLINE} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M95 139 h10 v5 h-10 z" fill="#FFFFFF" />
      </G>
    );
  }
  if (mood === 'listening') {
    return <Ellipse cx={100} cy={142} rx={4} ry={5} fill="#E86C7E" stroke={OUTLINE} strokeWidth={2} />;
  }
  if (mood === 'thinking') {
    return <Path d="M93 142 Q100 139 108 143" fill="none" stroke={OUTLINE} strokeWidth={2.8} strokeLinecap="round" />;
  }
  return (
    <Path
      d="M100 134 Q100 142 92 143 M100 134 Q100 142 108 143"
      fill="none"
      stroke={OUTLINE}
      strokeWidth={2.8}
      strokeLinecap="round"
    />
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', backgroundColor: 'rgba(90,70,60,0.13)' },
});
