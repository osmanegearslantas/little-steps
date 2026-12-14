import React, { useCallback, useEffect, useRef } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { colors } from '../theme';

export const WHEEL_ITEM = 40;
const VISIBLE = 5; // ortadaki seçili + üstte 2 + altta 2
const PAD = ((VISIBLE - 1) / 2) * WHEEL_ITEM;

/**
 * iPhone saat seçicisi gibi sürgülü çark.
 * Parmakla (ya da fareyle) kaydır, ortadaki seçilir; bir öğeye dokunmak da onu seçer.
 */
export function Wheel({
  items,
  index,
  onChange,
  flex = 1,
  label,
  compact,
}: {
  items: string[];
  index: number;
  onChange: (i: number) => void;
  flex?: number;
  label: string;
  /** uzun yazılar için (gün çarkı) daha küçük yazı */
  compact?: boolean;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const current = useRef(index);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placed = useRef(false);

  const clamp = useCallback((i: number) => Math.max(0, Math.min(items.length - 1, i)), [items.length]);

  // Dışarıdan değer değişince (ör. ilk açılış) çarkı oraya getir
  useEffect(() => {
    // Kaydırırken seçilen değer zaten burada: tekrar kaydırma (zıplamasın)
    if (placed.current && index === current.current) return;
    placed.current = true;
    current.current = index;
    const t = setTimeout(() => ref.current?.scrollTo({ y: index * WHEEL_ITEM, animated: false }), 0);
    return () => clearTimeout(t);
  }, [index]);

  useEffect(() => () => {
    if (settle.current) clearTimeout(settle.current);
  }, []);

  const pick = (y: number, snap: boolean) => {
    const i = clamp(Math.round(y / WHEEL_ITEM));
    if (snap && Math.abs(y - i * WHEEL_ITEM) > 1) ref.current?.scrollTo({ y: i * WHEEL_ITEM, animated: true });
    if (i !== current.current) {
      current.current = i;
      onChange(i);
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (settle.current) clearTimeout(settle.current);
    // Kaydırma bitince en yakın öğeye otur (web'de "momentum bitti" olayı yok)
    settle.current = setTimeout(() => {
      pick(y, true);
    }, Platform.OS === 'web' ? 110 : 160);
  };

  return (
    <View style={[styles.col, { flex }]} accessibilityLabel={label}>
      <View pointerEvents="none" style={styles.band} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM}
        decelerationRate="fast"
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={(e) => pick(e.nativeEvent.contentOffset.y, false)}
        contentContainerStyle={{ paddingVertical: PAD }}
        style={{ height: WHEEL_ITEM * VISIBLE }}
      >
        {items.map((it, i) => {
          const d = Math.abs(i - index);
          return (
            <Pressable
              key={i}
              onPress={() => {
                ref.current?.scrollTo({ y: i * WHEEL_ITEM, animated: true });
                current.current = i;
                onChange(i);
              }}
              style={styles.item}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${it}`}
            >
              <Text
                numberOfLines={1}
                style={[styles.text, d === 0 ? styles.sel : d === 1 ? styles.near : styles.far, compact && (d === 0 ? styles.selSm : styles.sm)]}
              >
                {it}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  col: { position: 'relative', overflow: 'hidden' },
  band: {
    position: 'absolute',
    left: 2,
    right: 2,
    top: PAD,
    height: WHEEL_ITEM,
    borderRadius: 12,
    backgroundColor: colors.carrotSoft,
  },
  item: { height: WHEEL_ITEM, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  text: { fontVariant: ['tabular-nums'], color: colors.ink },
  sel: { fontSize: 20, fontWeight: '800', color: colors.carrotDeep },
  near: { fontSize: 17, fontWeight: '600', opacity: 0.55 },
  far: { fontSize: 15, fontWeight: '600', opacity: 0.25 },
  selSm: { fontSize: 16 },
  sm: { fontSize: 14 },
});
