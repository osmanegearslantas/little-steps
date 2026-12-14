import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { currentMascot, type MascotInfo } from '../lib/mascots';
import { useStore } from '../store';
import { Bunny, bounceJump, bounceSpeed, bounceStretch, useSway, type BunnyMood } from './Bunny';
import { MascotArt } from './MascotArt';

/**
 * Şu anki seviyenin arkadaşı. Maskotun göründüğü her ekranda bunu kullan:
 * seviye 1'de Pofuduk (tavşan), sonra Fıstık (sincap), Boncuk (panda)…
 * Yer kaplaması Bunny ile aynıdır (genişlik `size`, yükseklik size*1.15), böylece ekran düzeni değişmez.
 * `mascot` verilirse o arkadaş çizilir (ör. ödülü veren eski arkadaş).
 */
export function Buddy({
  size = 120,
  mood = 'idle',
  holding = true,
  mascot,
  lively = false,
}: {
  size?: number;
  mood?: BunnyMood;
  holding?: boolean;
  mascot?: MascotInfo;
  /** Daha belirgin hareket (ana sayfa kartı, koleksiyon) */
  lively?: boolean;
}) {
  const { level } = useStore();
  const m = mascot ?? currentMascot(level);
  if (m.species === 'rabbit') return <Bunny size={size} mood={mood} holding={holding} lively={lively} />;
  return <AnimatedMascot m={m} size={size} mood={mood} lively={lively} />;
}

/** Tavşan dışındakiler için ruh haline göre hafif hareket (zıplama, sallanma, uykulu nefes) */
function AnimatedMascot({ m, size, mood, lively }: { m: MascotInfo; size: number; mood: BunnyMood; lively: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  const sway = useSway(lively);
  useEffect(() => {
    v.setValue(0);
    const speed = bounceSpeed(mood);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: speed, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: speed, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, v]);

  const s = size / 200;
  const jump = bounceJump(mood, lively);
  const art = size * 0.95;
  return (
    <Animated.View style={{ width: size, height: 230 * s, alignItems: 'center', justifyContent: 'flex-end', transformOrigin: '50% 95%', transform: [{ rotate: sway }] }}>
      <Animated.View
        style={{
          opacity: mood === 'sleepy' ? 0.85 : 1,
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, jump * s] }) },
            { rotate: mood === 'thinking' ? v.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '5deg'] }) : '0deg' },
            { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, bounceStretch(mood, lively)] }) },
          ],
        }}
      >
        <MascotArt species={m.species} size={art} />
      </Animated.View>
    </Animated.View>
  );
}
