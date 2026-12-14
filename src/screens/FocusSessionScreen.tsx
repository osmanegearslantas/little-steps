import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bunny } from '../components/Bunny';
import { FocusScene, type ScenePhase } from '../components/FocusScene';
import { Button, CheckIcon, CloseIcon, PauseIcon, PressableScale, ProgressBar, ProgressRing } from '../components/ui';
import { Wheel } from '../components/Wheel';
import { FoodIcon, MascotArt } from '../components/MascotArt';
import { foodWord, mascotForPoints, type MascotInfo } from '../lib/mascots';
import { FOCUS_MAX_MIN, formatClock, planStepTimes, suggestedMinutes } from '../lib/focus';
import { useBottomInset } from '../lib/layout';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

type Phase = 'setup' | 'ready' | 'running' | 'paused' | 'harvest' | 'celebrate';

const MINUTE_ITEMS = Array.from({ length: FOCUS_MAX_MIN }, (_, i) => `${i + 1} dk`);
const HARVEST_MS = 2200; // havuca dönüşme animasyonu

/**
 * Odak Mod oturumu:
 *  setup → süre seç (önerilen süre + sürgülü seçici)
 *  ready → zamanlayıcı hazır bekler, "Başlat"a basınca sayar
 *  running / paused → gerçek zamanlı sayaç, yuvarlak süre halkası, filiz sulayan arkadaş
 *  harvest → filiz havuca dönüşür
 *  celebrate → "Görev tamamlandı + yiyecek kazandın" ekranı
 */
export default function FocusSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, completeTask, carrots, carrotsInLevel, level } = useStore();
  // Bu oturumda filizi sulayan ve ödülü alan arkadaş (oturum başındaki)
  const [buddy] = useState(() => mascotForPoints(carrots));
  const task = tasks.find((t) => t.id === id);
  const insets = useSafeAreaInsets();
  const bottom = useBottomInset();
  const { width, height } = useWindowDimensions();

  const suggested = task ? suggestedMinutes(task) : 25;
  const [minutes, setMinutes] = useState(suggested);
  const [phase, setPhase] = useState<Phase>('setup');
  const [totalMs, setTotalMs] = useState(suggested * 60000);
  const endAt = useRef<number | null>(null);
  const [leftMs, setLeftMs] = useState(suggested * 60000);
  const [confirmExit, setConfirmExit] = useState(false);
  const [earned, setEarned] = useState(false);

  // Gerçek zamanlı sayaç: bitiş anına göre hesaplanır (arka planda da doğru kalır)
  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      if (endAt.current == null) return;
      const left = Math.max(0, endAt.current - Date.now());
      setLeftMs(left);
      if (left <= 0) finish();
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /** Süre seçildi: zamanlayıcı ekranına geç ama henüz sayma */
  const confirmDuration = () => {
    const ms = minutes * 60000;
    setTotalMs(ms);
    setLeftMs(ms);
    endAt.current = null;
    setPhase('ready');
  };

  /** "Başlat": sayaç şimdi başlar */
  const start = () => {
    endAt.current = Date.now() + totalMs;
    setLeftMs(totalMs);
    setPhase('running');
  };

  const pause = () => {
    if (endAt.current != null) setLeftMs(Math.max(0, endAt.current - Date.now()));
    endAt.current = null;
    setPhase('paused');
  };

  const resume = () => {
    endAt.current = Date.now() + leftMs;
    setConfirmExit(false);
    setPhase('running');
  };

  const finish = useCallback(() => {
    if (!task) return;
    endAt.current = null;
    const { completedTask } = completeTask(task.id);
    setEarned(completedTask);
    setPhase('harvest');
    setTimeout(() => setPhase('celebrate'), HARVEST_MS);
  }, [task, completeTask]);

  const exit = () => router.back();

  if (!task) {
    return (
      <View style={[styles.center, { flex: 1, padding: 24 }]}>
        <Text style={font.h3}>Bu görev bulunamadı</Text>
        <Button title="Geri dön" onPress={() => router.back()} style={{ marginTop: 16, minWidth: 180 }} />
      </View>
    );
  }

  if (phase === 'celebrate') {
    return <Celebrate
        title={task.title}
        emoji={task.emoji}
        earned={earned}
        giver={buddy}
        now={mascotForPoints(carrots)}
        carrotsInLevel={carrotsInLevel}
        level={level}
        bottom={bottom}
        top={insets.top}
      />;
  }

  const ring = Math.min(width - 48, height * 0.42, 340);
  // Seçilen süre, bitmemiş adımlara yapay zekanın tahminleriyle orantılı paylaştırılır
  const openSteps = task.steps.filter((st) => !st.done);
  const times = planStepTimes(openSteps.map((st) => st.minutes), Math.round(totalMs / 60000));
  const stepPlan: Record<string, string> = Object.fromEntries(openSteps.map((st, i) => [st.id, times[i]]));
  const elapsed = 1 - leftMs / totalMs;
  const growth = phase === 'harvest' ? 1 : elapsed;
  const scenePhase: ScenePhase = phase === 'setup' || phase === 'ready' ? 'idle' : phase;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: bottom + 24 }]} bounces={false}>
        {/* Üst bar */}
        <View style={styles.topBar}>
          <PressableScale
            onPress={() => {
              if (phase === 'setup' || phase === 'ready') exit();
              else if (phase === 'running' || phase === 'paused') {
                if (phase === 'running') pause();
                setConfirmExit(true);
              }
            }}
            style={styles.iconBtn}
            accessibilityLabel="Kapat"
          >
            <CloseIcon />
          </PressableScale>
          <Text style={font.h3}>Odak Mod</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Görev */}
        <View style={styles.taskRow}>
          <Text style={{ fontSize: 24 }}>{task.emoji}</Text>
          <Text style={[font.h2, { flex: 1 }]} numberOfLines={2}>
            {task.title}
          </Text>
        </View>

        {phase === 'setup' ? (
          <>
            <View style={styles.sceneSetup}>
              <FocusScene size={Math.min(ring, 230)} growth={0.05} phase="idle" species={buddy.species} food={buddy.food} />
            </View>

            <View style={styles.suggestBox}>
              <Text style={styles.suggestLabel}>⏱ Önerilen süre</Text>
              <Text style={styles.suggestValue}>{suggested} dk</Text>
              <Text style={[font.small, { textAlign: 'center' }]}>Adımlarının toplam süresine göre</Text>
            </View>

            <Text style={[font.tiny, { textAlign: 'center', marginTop: 18, marginBottom: 6 }]}>KAÇ DAKİKA ODAKLANACAKSIN? (KAYDIR)</Text>
            <View style={styles.wheelBox}>
              <Wheel label="Süre" items={MINUTE_ITEMS} index={minutes - 1} onChange={(i) => setMinutes(i + 1)} />
            </View>
            {minutes !== suggested && (
              <PressableScale onPress={() => setMinutes(suggested)} style={styles.resetLink}>
                <Text style={[font.small, { color: colors.carrotDeep }]}>Önerilen süreye dön ({suggested} dk)</Text>
              </PressableScale>
            )}

            <Button title={`${minutes} dakikayı seç`} onPress={confirmDuration} style={{ marginTop: 18, minHeight: 58 }} />
          </>
        ) : (
          <>
            {/* Yuvarlak süre halkası + sahne */}
            <View style={styles.center}>
              <ProgressRing value={growth} size={ring} stroke={14} color={phase === 'paused' ? colors.inkFaint : colors.leaf} track={colors.leafSoft}>
                <View style={[styles.sceneInner, { width: ring - 40, height: ring - 40, borderRadius: ring }]}>
                  <FocusScene size={(ring - 40) * 0.86} growth={growth} phase={scenePhase} species={buddy.species} food={buddy.food} />
                </View>
              </ProgressRing>
            </View>

            <Text style={[styles.clock, phase === 'harvest' && { fontSize: 32 }]} accessibilityLabel="Kalan süre">
              {phase === 'harvest' ? `${buddy.foodName} hazır! 🎉` : formatClock(leftMs)}
            </Text>
            <Text style={[font.small, { textAlign: 'center' }]}>
              {phase === 'ready'
                ? 'Hazır olduğunda “Başlat”a bas, sayaç o zaman başlar.'
                : phase === 'paused'
                ? 'Mola verdin. Hazır olunca kaldığın yerden devam et.'
                : phase === 'harvest'
                  ? 'Filizin büyüdü ve meyvesini verdi!'
                  : `${Math.round(totalMs / 60000)} dakikalık odak · ${buddy.name} filizini suluyor`}
            </Text>

            {phase === 'ready' && (
              <View style={styles.actions}>
                <Button title="Süre değiştir" variant="secondary" onPress={() => setPhase('setup')} style={{ flex: 1, minHeight: 56, paddingHorizontal: 10 }} />
                <Button title="Başlat" icon={<PlayIcon />} onPress={start} style={{ flex: 1, minHeight: 56 }} />
              </View>
            )}

            {phase !== 'harvest' && phase !== 'ready' && !confirmExit && (
              <View style={styles.actions}>
                {phase === 'running' ? (
                  <Button title="Duraklat" variant="secondary" icon={<PauseIcon size={18} color={colors.ink} />} onPress={pause} style={{ flex: 1, minHeight: 56 }} />
                ) : (
                  <Button title="Devam et" icon={<PlayIcon />} onPress={resume} style={{ flex: 1, minHeight: 56 }} />
                )}
                <Button
                  title="Görev bitti"
                  icon={<CheckIcon size={18} />}
                  onPress={finish}
                  style={{ flex: 1, minHeight: 56, backgroundColor: colors.leaf, shadowColor: colors.leaf }}
                />
              </View>
            )}

            {phase !== 'harvest' && task.steps.length > 0 && (
              <View style={styles.stepsBox}>
                <Text style={styles.stepsTitle}>📝 Görevin adımları</Text>
                <Text style={[font.small, { marginTop: -6 }]}>Seçtiğin {Math.round(totalMs / 60000)} dakikaya göre planlandı</Text>
                {task.steps.map((st, i) => (
                  <View key={st.id} style={styles.stepLine}>
                    <Text style={styles.stepNum}>{i + 1}.</Text>
                    <Text style={[styles.stepText, st.done && { color: colors.inkFaint }]}>{st.title}</Text>
                    <Text style={[font.small, st.done && { color: colors.leaf }]}>{st.done ? 'bitti' : stepPlan[st.id]}</Text>
                  </View>
                ))}
              </View>
            )}

            {confirmExit && (
              <View style={styles.confirm}>
                <Text style={[font.body, { textAlign: 'center' }]}>Odak modundan çıkılsın mı? Görev tamamlanmış sayılmaz.</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <Button title="Devam et" onPress={resume} style={{ flex: 1 }} />
                  <Button title="Çık" variant="secondary" onPress={exit} style={{ flex: 1 }} />
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function PlayIcon() {
  return <Text style={{ color: '#fff', fontSize: 16, fontWeight: '900' }}>▶</Text>;
}

/** "Görev tamamlandı + yiyecek kazandın" ekranı */
function Celebrate({
  title,
  emoji,
  earned,
  giver,
  now,
  carrotsInLevel,
  level,
  bottom,
  top,
}: {
  title: string;
  emoji: string;
  earned: boolean;
  /** Ödülü kazanan (oturumdaki) arkadaş */
  giver: MascotInfo;
  /** Şu anki arkadaş (seviye atladıysa yenisi) */
  now: MascotInfo;
  carrotsInLevel: number;
  level: number;
  bottom: number;
  top: number;
}) {
  const pop = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const confetti = useRef(Array.from({ length: 14 }, () => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, friction: 4, tension: 70 }),
      Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
    const w = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: -1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    w.start();
    confetti.forEach((c, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 140),
          Animated.timing(c, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(c, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ).start(),
    );
    return () => w.stop();
  }, [pop, wiggle, fade, confetti]);

  const pieces = ['🎊', '✨', '🎉', '🌱', '⭐', '💛', '✨'];
  const leveledUp = earned && carrotsInLevel === 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* konfeti */}
      {confetti.map((c, i) => (
        <Animated.Text
          key={i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${(i * 37) % 92 + 2}%`,
            top: 0,
            fontSize: 20 + (i % 3) * 6,
            opacity: c.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: c.interpolate({ inputRange: [0, 1], outputRange: [top + 20, 520 + (i % 4) * 60] }) },
              { rotate: c.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 200 : -200}deg`] }) },
            ],
          }}
        >
          {pieces[i % pieces.length]}
        </Animated.Text>
      ))}

      <View style={[styles.celebrate, { paddingTop: top + 40, paddingBottom: bottom + 24 }]}>
        <Animated.View
          style={{
            transform: [{ scale: pop }, { rotate: wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] }) }],
          }}
        >
          <View style={styles.carrotHalo}>
            <FoodIcon food={giver.food} size={110} />
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fade, alignItems: 'center', width: '100%' }}>
          <Text style={styles.bigTitle}>Görev tamamlandı! 🎉</Text>
          <Text style={[font.body, { textAlign: 'center', color: colors.inkSoft, marginTop: 6 }]}>
            {emoji} {title}
          </Text>

          {earned ? (
            <View style={styles.reward}>
              <FoodIcon food={giver.food} size={26} />
              <Text style={styles.rewardText}>+1 {foodWord(giver)} kazandın!</Text>
            </View>
          ) : (
            <Text style={[font.small, { marginTop: 16 }]}>Bu görevin ödülünü daha önce kazanmıştın.</Text>
          )}

          <View style={styles.levelBox}>
            {now.species === 'rabbit' ? <Bunny size={70} mood="happy" /> : <MascotArt species={now.species} size={66} />}
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={font.h3}>{leveledUp ? `Yeni arkadaş: ${now.name} ${now.animal}! 🎊` : `${now.name} çok mutlu!`}</Text>
              <ProgressBar value={carrotsInLevel / CARROTS_PER_LEVEL} />
              <Text style={font.small}>
                {leveledUp
                  ? `${giver.name} 20 ${foodWord(giver)} topladı! Seviye ${level}: şimdi ${foodWord(now)} toplama zamanı.`
                  : `${carrotsInLevel} / ${CARROTS_PER_LEVEL} ${foodWord(now)} · Yeni arkadaşa ${CARROTS_PER_LEVEL - carrotsInLevel} ${foodWord(now)} kaldı`}
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={{ flex: 1 }} />
        <Button title="Ana sayfaya dön" onPress={() => {
            // Odak sayfalarını kapat, ana sayfaya geç
            if (router.canDismiss()) router.dismissAll();
            router.replace('/home');
          }} style={{ width: '100%', minHeight: 58 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center', flexGrow: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow, shadowOpacity: 0.06 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 14 },
  sceneSetup: { alignItems: 'center', backgroundColor: colors.leafSoft, borderRadius: radius.xl, paddingTop: 6 },
  suggestBox: { alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, marginTop: 14, gap: 2, ...shadow, shadowOpacity: 0.06 },
  suggestLabel: { fontSize: 13, fontWeight: '800', color: colors.inkSoft },
  suggestValue: { fontSize: 30, fontWeight: '800', color: colors.carrotDeep },
  wheelBox: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 60, paddingVertical: 6, ...shadow, shadowOpacity: 0.05 },
  resetLink: { alignSelf: 'center', paddingVertical: 8 },
  sceneInner: { backgroundColor: '#EAF7EC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  clock: { fontSize: 52, fontWeight: '800', color: colors.ink, textAlign: 'center', marginTop: 14, fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 12, marginTop: 22 },
  stepsBox: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginTop: 22, gap: 10, ...shadow, shadowOpacity: 0.05 },
  stepsTitle: { ...font.h3, marginBottom: 2 },
  stepLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepNum: { fontSize: 15, fontWeight: '800', color: colors.carrotDeep, minWidth: 20 },
  stepText: { ...font.body, flex: 1 },
  confirm: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginTop: 18, borderWidth: 2, borderColor: colors.line },
  celebrate: { flex: 1, alignItems: 'center', paddingHorizontal: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
  carrotHalo: { width: 170, height: 170, borderRadius: 85, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { ...font.h1, textAlign: 'center', marginTop: 22 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.carrotSoft, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill, marginTop: 18 },
  rewardText: { fontSize: 18, fontWeight: '800', color: colors.carrotDeep },
  levelBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, marginTop: 22, alignSelf: 'stretch', ...shadow, shadowOpacity: 0.06 },
});
