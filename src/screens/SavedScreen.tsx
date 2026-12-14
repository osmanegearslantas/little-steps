import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buddy } from '../components/Buddy';
import { BellIcon, Button } from '../components/ui';
import { useBottomInset } from '../lib/layout';
import { colors, font, radius, shadow } from '../theme';

type SavedItem = { e: string; t: string; s: number; r: boolean };

/** Kaydetme sonrası onay: tik animasyonu + kaydedilen görevler + "Ana sayfaya dön" */
export default function SavedScreen() {
  const { items: raw } = useLocalSearchParams<{ items?: string }>();
  const items = useMemo<SavedItem[]>(() => {
    try {
      return JSON.parse(raw ?? '[]') as SavedItem[];
    } catch {
      return [];
    }
  }, [raw]);
  const insets = useSafeAreaInsets();
  const bottom = useBottomInset();

  const pop = useRef(new Animated.Value(0)).current;
  const draw = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, friction: 5, tension: 80 }),
      Animated.timing(draw, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
    const p = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    p.start();
    return () => p.stop();
  }, [pop, draw, pulse, fade]);

  const steps = items.reduce((a, i) => a + i.s, 0);
  const reminders = items.filter((i) => i.r).length;
  const CHECK_LEN = 60;

  const goHome = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/home');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 48, paddingBottom: 24 }]}>
        {/* Tik */}
        <View style={styles.checkArea}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulse,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
              },
            ]}
          />
          <Animated.View style={[styles.checkCircle, { transform: [{ scale: pop }] }]} accessibilityLabel="Kaydedildi">
            <Svg width={64} height={64} viewBox="0 0 64 64">
              <AnimatedPath
                d="M15 33 L27 45 L50 20"
                stroke="#fff"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                strokeDasharray={`${CHECK_LEN} ${CHECK_LEN}`}
                strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [CHECK_LEN, 0] })}
              />
            </Svg>
          </Animated.View>
        </View>

        <Animated.View style={{ opacity: fade, alignItems: 'center', width: '100%' }}>
          <Text style={styles.title}>Görevlerin başarıyla kaydedildi!</Text>
          <Text style={[font.body, { color: colors.inkSoft, textAlign: 'center', marginTop: 6 }]}>
            {items.length} görev · {steps} küçük adım
            {reminders > 0 ? ` · ${reminders} hatırlatma` : ''}
          </Text>

          {items.length > 0 && (
            <View style={styles.list}>
              {items.map((i, k) => (
                <View key={k} style={styles.item}>
                  <Text style={{ fontSize: 20 }}>{i.e}</Text>
                  <Text style={[font.h3, { flex: 1 }]} numberOfLines={2}>
                    {i.t}
                  </Text>
                  {i.r && <BellIcon size={15} color={colors.carrotDeep} />}
                  <View style={styles.tick}>
                    <Text style={styles.tickText}>✓</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={styles.bunnyRow}>
            <Buddy size={64} mood="happy" />
            <Text style={[font.body, { flex: 1 }]}>Harika! Hepsini küçük adımlara böldüm. Hazır olunca ilk adımla başla 🌱</Text>
          </View>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottom + 16 }]}>
        <Button title="Ana sayfaya dön" onPress={goHome} style={{ width: '100%', minHeight: 58 }} />
      </View>
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Kaydettikten sonra onay ekranını aç */
export function openSavedScreen(tasks: { emoji: string; title: string; steps: unknown[]; reminderAt?: string | null }[]) {
  const items: SavedItem[] = tasks.map((t) => ({ e: t.emoji, t: t.title, s: t.steps.length, r: !!t.reminderAt }));
  router.replace({ pathname: '/saved', params: { items: JSON.stringify(items) } });
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
  checkArea: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: colors.leaf },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.leaf,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowColor: colors.leaf,
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  title: { ...font.h1, fontSize: 26, textAlign: 'center', marginTop: 18 },
  list: { alignSelf: 'stretch', backgroundColor: colors.card, borderRadius: radius.lg, padding: 8, marginTop: 22, ...shadow, shadowOpacity: 0.06 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 8 },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.leafSoft, alignItems: 'center', justifyContent: 'center' },
  tickText: { color: colors.leaf, fontWeight: '900', fontSize: 14 },
  bunnyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch', marginTop: 18, backgroundColor: colors.carrotSoft, borderRadius: radius.lg, padding: 12 },
  footer: { paddingHorizontal: 24, paddingTop: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
});
