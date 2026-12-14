import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { PushNudge, PushSetupSheet, usePushStatus } from '../components/PushSetup';
import { Bunny, BunnyMood } from '../components/Bunny';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { FoodIcon, MascotArt } from '../components/MascotArt';
import { currentMascot, foodWord, mascotForPoints, type MascotInfo } from '../lib/mascots';
import { TaskCard } from '../components/TaskCard';
import { Chip, PlusIcon, PressableScale, ProgressRing, UserIcon } from '../components/ui';
import { startListeningNow } from '../lib/useSpeech';
import { greeting, longToday } from '../lib/dates';
import { sortTasks } from '../lib/sortTasks';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, tasks, carrots, carrotsInLevel, level, lastReward } = useStore();
  const [mood, setMood] = useState<BunnyMood>('idle');
  const [expanded, setExpanded] = useState<string | null>(null);

  // Ödül kazanınca maskot sevinir
  useEffect(() => {
    if (!lastReward) return;
    setMood('happy');
    const t = setTimeout(() => setMood('idle'), 2200);
    return () => clearTimeout(t);
  }, [lastReward]);

  // Ana sayfada sadece bekleyen görevler (tamamlananlar "Görevlerim"de)
  const open = useMemo(() => sortTasks(tasks).filter((t) => !t.done), [tasks]);
  const doneCount = tasks.length - open.length;

  const remaining = CARROTS_PER_LEVEL - carrotsInLevel;
  const buddy = currentMascot(level);

  // Web: hatırlatma var ama telefon bildirimi kapalıysa öneri kartı
  const push = usePushStatus();
  const [pushSheet, setPushSheet] = useState(false);
  const [nudgeHidden, setNudgeHidden] = useState(() => typeof localStorage !== 'undefined' && localStorage.getItem(NUDGE_KEY) === '1');
  const hasUpcoming = tasks.some((t) => !t.done && t.reminderAt && !t.reminderFired);
  const showNudge = hasUpcoming && !nudgeHidden && (push.status === 'needs-install' || push.status === 'available');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 100 }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={font.small}>{longToday()}</Text>
            <Text style={styles.hello}>
              {greeting()}
              {name ? `, ${name}` : ''} 👋
            </Text>
          </View>
          <View style={styles.carrotPill}>
            <FoodIcon food={buddy.food} size={20} />
            <Text style={styles.carrotPillText}>{carrotsInLevel}</Text>
          </View>
          <PressableScale onPress={() => router.push('/profile')} style={styles.profileBtn} accessibilityLabel="Profil">
            {name ? <Text style={styles.profileInitial}>{name.trim().charAt(0).toLocaleUpperCase('tr')}</Text> : <UserIcon size={20} color={colors.carrotDeep} />}
          </PressableScale>
        </View>

        {/* Mascot card */}
        <LinearGradient colors={['#FFD9BC', '#FFEBDB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mascotCard}>
          {/* Arkadaşın etrafında yiyecek ilerleme halkası (her seviyede 20) */}
          <View style={styles.mascotWrap} accessibilityLabel={`${buddy.foodName} ilerlemesi: ${carrotsInLevel} / ${CARROTS_PER_LEVEL}`}>
            <ProgressRing value={carrotsInLevel / CARROTS_PER_LEVEL} size={128} stroke={9} color={colors.carrot} track="rgba(255,255,255,0.75)">
              {buddy.species === 'rabbit' ? <Bunny holding size={92} mood={mood} /> : <MascotArt species={buddy.species} size={84} />}
            </ProgressRing>
            <View style={styles.ringBadge}>
              <FoodIcon food={buddy.food} size={14} />
              <Text style={styles.ringBadgeText}>
                {carrotsInLevel}/{CARROTS_PER_LEVEL}
              </Text>
            </View>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={font.tiny}>SEVİYE {level} · {buddy.animal.toLocaleUpperCase('tr')}</Text>
            <Text style={styles.mascotName}>{buddy.name}</Text>
            <Text style={styles.mascotHint}>
              {open.length === 0 ? `${buddy.name} acıktı! Bir görev ekleyelim mi?` : `Yeni arkadaşa ${remaining} ${foodWord(buddy)} kaldı`}
            </Text>
          </View>
        </LinearGradient>

        {/* Tasks */}
        {showNudge && (
          <View style={{ marginTop: -10, marginBottom: 22 }}>
            <PushNudge
              onOpen={() => setPushSheet(true)}
              onDismiss={() => {
                localStorage.setItem(NUDGE_KEY, '1');
                setNudgeHidden(true);
              }}
            />
          </View>
        )}

        <View style={styles.sectionHead}>
          <Text style={font.h2}>Küçük adımların</Text>
          {open.length > 0 && <Chip label={`${open.length} görev`} bg={colors.carrotSoft} color={colors.carrotDeep} />}
        </View>

        {open.length === 0 && <EmptyState allDone={doneCount > 0} />}

        <View style={{ gap: 12 }}>
          {open.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              expanded={expanded === t.id}
              onToggle={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setExpanded((e) => (e === t.id ? null : t.id));
              }}
            />
          ))}
        </View>

      </ScrollView>

      {/* Ödülü az önce kazanan arkadaş (seviye atlamadan önceki) */}
      <RewardToast trigger={lastReward} giver={mascotForPoints(carrots - 1)} />

      <PushSetupSheet
        visible={pushSheet}
        onClose={() => {
          setPushSheet(false);
          push.refresh();
        }}
      />
      <BottomBar
        active="home"
        above={
          <PressableScale
            onPress={() => {
              // Tarayıcıda dinlemeyi bu dokunuşun içinde başlat (izin penceresi için)
              startListeningNow();
              router.push('/voice');
            }}
            style={styles.addBtn}
            accessibilityLabel="Görev ekle"
          >
            <View style={styles.addPlus}>
              <PlusIcon size={20} color={colors.carrot} />
            </View>
            <Text style={styles.addText}>Görev ekle</Text>
          </PressableScale>
        }
      />
    </View>
  );
}

function EmptyState({ allDone }: { allDone: boolean }) {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 40 }}>{allDone ? '🎉' : '🌱'}</Text>
      <Text style={[font.h3, { textAlign: 'center' }]}>{allDone ? 'Bekleyen görevin kalmadı!' : 'Burası henüz boş'}</Text>
      <Text style={[font.small, { textAlign: 'center', lineHeight: 19 }]}>
        {allDone
          ? 'Harika iş çıkardın. Bitenleri “Görevlerim”de görebilirsin.\nYeni bir şey için aşağıdaki “Görev ekle”ye bas.'
          : 'Aşağıdaki “Görev ekle”ye bas ve aklındaki her şeyi söyle.\nDüzenlemeyi ve küçük adımlara bölmeyi ben yaparım.'}
      </Text>
    </View>
  );
}

function RewardToast({ trigger, giver }: { trigger: number; giver: MascotInfo }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
      Animated.delay(1600),
      Animated.timing(v, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [trigger, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] },
      ]}
    >
      <FoodIcon food={giver.food} size={26} />
      <Text style={styles.toastText}>
        +1 {foodWord(giver)}! {giver.name} çok mutlu
      </Text>
    </Animated.View>
  );
}

const NUDGE_KEY = 'little-steps/push-nudge-hidden';

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  hello: { ...font.h1, fontSize: 26, marginTop: 2 },
  carrotPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, ...shadow, shadowOpacity: 0.08 },
  profileBtn: { width: 42, height: 42, borderRadius: 21, marginLeft: 8, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center' },
  profileInitial: { fontSize: 18, fontWeight: '800', color: colors.carrotDeep },
  carrotPillText: { fontSize: 16, fontWeight: '800', color: colors.carrotDeep },
  mascotCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: 18, gap: 14, marginBottom: 26 },
  mascotWrap: { width: 128, alignItems: 'center' },
  ringBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: -14,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    ...shadow,
    shadowOpacity: 0.1,
  },
  ringBadgeText: { fontSize: 13, fontWeight: '800', color: colors.carrotDeep },
  mascotName: { ...font.h2, marginTop: -2 },
  carrotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  carrotCount: { fontSize: 15, fontWeight: '800', color: colors.ink },
  mascotHint: { ...font.small, fontSize: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  empty: { alignItems: 'center', gap: 8, padding: 28, borderRadius: radius.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: 'rgba(255,255,255,0.5)' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.carrot,
    paddingLeft: 10,
    paddingRight: 26,
    paddingVertical: 10,
    borderRadius: radius.pill,
    ...shadow,
    shadowColor: colors.carrotDeep,
    shadowOpacity: 0.35,
    shadowRadius: 14,
  },
  addPlus: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  addText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  toast: { position: 'absolute', top: 60, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink, paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.pill },
  toastText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
