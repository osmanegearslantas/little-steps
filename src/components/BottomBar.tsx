import { router } from 'expo-router';
import { useT } from '../store';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useBottomInset } from '../lib/layout';
import { colors, shadow } from '../theme';
import { FocusIcon, HomeIcon, ListIcon, PawIcon, PressableScale, SettingsIcon } from './ui';

export type Tab = 'home' | 'tasks' | 'focus' | 'mascots' | 'settings';

/**
 * En alttaki bar: Görevlerim · Odak Mod · Ev (ortada) · Maskotlarım · Ayarlar
 * `above`: barın hemen üstünde duracak içerik (ör. ana sayfadaki "Görev ekle" düğmesi)
 */
export function BottomBar({ active, above }: { active: Tab; above?: React.ReactNode }) {
  const bottom = useBottomInset();
  const t = useT();

  const go = (tab: Tab) => {
    if (tab === active) return;
    const path = { home: '/home', tasks: '/tasks', focus: '/focus', mascots: '/mascots', settings: '/settings' } as const;
    router.replace(path[tab]);
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(bottom, 10) }]}>
      {above ? <View style={styles.above} pointerEvents="box-none">{above}</View> : null}
      <View style={styles.row}>
        <TabButton label={t.tabs.tasks} on={active === 'tasks'} onPress={() => go('tasks')} icon={(c) => <ListIcon color={c} />} />
        <TabButton label={t.tabs.focus} on={active === 'focus'} onPress={() => go('focus')} icon={(c) => <FocusIcon color={c} />} />
        <TabButton label={t.tabs.home} on={active === 'home'} onPress={() => go('home')} icon={(c) => <HomeIcon size={26} color={c} />} />
        <TabButton label={t.tabs.mascots} on={active === 'mascots'} onPress={() => go('mascots')} icon={(c) => <PawIcon color={c} />} />
        <TabButton label={t.tabs.settings} on={active === 'settings'} onPress={() => go('settings')} icon={(c) => <SettingsIcon color={c} />} />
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

/** Bar yüksekliği: sayfaların altında bu kadar boşluk bırak */
export const BOTTOM_BAR_SPACE = 80;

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
  row: { flexDirection: 'row', alignItems: 'center', maxWidth: 560, width: '100%', alignSelf: 'center', paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 6 },
  tabText: { fontSize: 11, fontWeight: '800' },
  above: { position: 'absolute', bottom: '100%', left: 0, right: 0, alignItems: 'center', paddingBottom: 14 },
});
