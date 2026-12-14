import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useBottomInset } from '../lib/layout';
import { startListeningNow } from '../lib/useSpeech';
import { colors, radius, shadow } from '../theme';
import { FocusIcon, HomeIcon, ListIcon, PawIcon, PlusIcon, PressableScale } from './ui';

export type Tab = 'home' | 'tasks' | 'focus' | 'mascots';

/**
 * En alttaki bar: Ev · Görevlerim · [Görev ekle] · Odak · Maskotlarım
 * Ortadaki büyük düğme görev söyleme ekranını açar.
 */
export function BottomBar({ active }: { active: Tab }) {
  const bottom = useBottomInset();
  const [soon, setSoon] = useState<string | null>(null);

  const go = (tab: Tab) => {
    if (tab === active) return;
    if (tab === 'focus' || tab === 'mascots') {
      setSoon(tab === 'focus' ? 'Odak modu çok yakında geliyor 🎯' : 'Maskot koleksiyonu çok yakında geliyor 🐰');
      return;
    }
    router.replace(tab === 'home' ? '/home' : '/tasks');
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(bottom, 10) }]}>
      <SoonToast text={soon} onDone={() => setSoon(null)} />
      <View style={styles.row}>
        <TabButton label="Ev" on={active === 'home'} onPress={() => go('home')} icon={(c) => <HomeIcon color={c} />} />
        <TabButton label="Görevlerim" on={active === 'tasks'} onPress={() => go('tasks')} icon={(c) => <ListIcon color={c} />} />
        <View style={styles.center}>
          <PressableScale
            onPress={() => {
              // Tarayıcıda dinlemeyi bu dokunuşun içinde başlat (izin penceresi için)
              startListeningNow();
              router.push('/voice');
            }}
            style={styles.add}
            accessibilityLabel="Görev ekle"
          >
            <PlusIcon size={30} color="#fff" />
          </PressableScale>
          <Text style={styles.addLabel}>Görev ekle</Text>
        </View>
        <TabButton label="Odak" on={active === 'focus'} onPress={() => go('focus')} icon={(c) => <FocusIcon color={c} />} />
        <TabButton label="Maskotlarım" on={active === 'mascots'} onPress={() => go('mascots')} icon={(c) => <PawIcon color={c} />} />
      </View>
    </View>
  );
}

function TabButton({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon: (color: string) => React.ReactNode }) {
  const c = on ? colors.carrotDeep : colors.inkFaint;
  return (
    <PressableScale onPress={onPress} style={styles.tab} accessibilityLabel={label}>
      {icon(c)}
      <Text style={[styles.tabText, { color: c }]} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

function SoonToast({ text, onDone }: { text: string | null; onDone: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!text) return;
    v.setValue(0);
    const a = Animated.sequence([
      Animated.spring(v, { toValue: 1, useNativeDriver: true, bounciness: 8 }),
      Animated.delay(1500),
      Animated.timing(v, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]);
    a.start(() => onDone());
    return () => a.stop();
  }, [text, v, onDone]);
  if (!text) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
      <Text style={styles.toastText}>{text}</Text>
    </Animated.View>
  );
}

/** Bar yüksekliği: sayfaların altında bu kadar boşluk bırak */
export const BOTTOM_BAR_SPACE = 110;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 8,
    ...shadow,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -4 },
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', maxWidth: 560, width: '100%', alignSelf: 'center', paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 6 },
  tabText: { fontSize: 11, fontWeight: '800' },
  center: { flex: 1.1, alignItems: 'center' },
  add: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginTop: -30,
    backgroundColor: colors.carrot,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.bg,
    ...shadow,
    shadowColor: colors.carrotDeep,
    shadowOpacity: 0.4,
    shadowRadius: 14,
  },
  addLabel: { fontSize: 11, fontWeight: '800', color: colors.carrotDeep, marginTop: 3, marginBottom: 6 },
  toast: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 12,
    alignSelf: 'center',
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  toastText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
