import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { Buddy } from '../components/Buddy';
import { PlanList, PlanThinking } from '../components/PlanPanel';
import { Button, CheckIcon, CloseIcon, KeyboardIcon, MicIcon, PauseIcon, PencilIcon, PressableScale } from '../components/ui';
import { organizeTasks, rememberPlan } from '../lib/ai';
import { maskProfanity } from '../lib/contentFilter';
import { useSpeech } from '../lib/useSpeech';
import { openSavedScreen } from './SavedScreen';
import { useStore } from '../store';
import { colors, font, radius } from '../theme';
import type { OrganizeResult } from '../types';

const TIPS = ['“Yarın faturayı ödemem lazım”', '“Cuma annemi arayacağım”', '“Bir ara odamı toplamalıyım”'];

export default function VoiceScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { setTranscript, addTasks } = useStore();
  const speech = useSpeech();
  const [typing, setTyping] = useState(false);
  // input: konuşma/yazma · thinking: yapay zeka düşünüyor · plan: adımlar hazır
  const [phase, setPhase] = useState<'input' | 'thinking' | 'plan'>('input');
  const [plan, setPlan] = useState<OrganizeResult | null>(null);
  const runId = useRef(0);
  const [seconds, setSeconds] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const listening = speech.status === 'listening';
  const denied = speech.status === 'denied';
  const blocked = speech.status === 'unavailable' || denied;
  const waitingForTap = speech.needsTapToStart && !listening && !blocked && !speech.fullText && !typing;

  // Telefonda ekran açılır açılmaz dinlemeye başla (claude.ai'de tarayıcı bir dokunuş ister)
  useEffect(() => {
    if (speech.needsTapToStart) return;
    speech.start().then((ok) => {
      if (!ok) setTyping(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ses kullanılamıyorsa yazma moduna geç
  useEffect(() => {
    if (blocked) setTyping(true);
  }, [blocked]);

  useEffect(() => {
    if (!listening) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listening]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [speech.fullText]);

  const toggleMic = () => {
    if (listening) speech.pause();
    else {
      setTyping(false);
      speech.start().then((ok) => !ok && setTyping(true));
    }
  };

  const toggleTyping = () => {
    if (listening) speech.pause();
    setTyping((t) => !t);
  };

  /** Bitti: söylenenleri/yazılanları yapay zekaya gönder, adımları aynı ekranda göster */
  const finish = async () => {
    if (listening) await speech.pause();
    const text = speech.getText();
    if (!text) return;
    setTranscript(text);
    setPlan(null);
    setPhase('thinking');
    const id = ++runId.current;
    const res = await organizeTasks(text);
    if (id !== runId.current) return;
    setPlan(res);
    setPhase('plan');
  };

  /** Metni değiştirmek için konuşma/yazma ekranına dön */
  const editText = () => {
    runId.current++;
    setPlan(null);
    setPhase('input');
    setTyping(true);
  };

  const savePlan = () => {
    if (!plan?.tasks.length) return;
    addTasks(plan.tasks);
    openSavedScreen(plan.tasks);
  };

  if (phase !== 'input') {
    const thinking = phase === 'thinking';
    const count = plan?.tasks.length ?? 0;
    return (
      <LinearGradient colors={[colors.night, '#4A3A6B']} style={{ flex: 1 }}>
        <View style={[styles.wrap, { paddingTop: insets.top + 12, paddingBottom: bottomInset + 16 }]}>
          <View style={styles.topBar}>
            <PressableScale onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Kapat">
              <CloseIcon color="#fff" />
            </PressableScale>
            <View style={styles.timer}>
              <Text style={styles.timerText}>{thinking ? 'Düşünüyorum' : count ? `${count} görev` : 'Plan'}</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 14, paddingTop: 12, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
            <View style={styles.planHead}>
              <Buddy size={74} mood={thinking ? 'thinking' : count ? 'happy' : 'sleepy'} />
              <View style={{ flex: 1 }}>
                <Text style={styles.planTitle}>{thinking ? 'Bir saniye…' : count ? 'İşte adım adım planın' : 'Bunu anlayamıyorum'}</Text>
                <Text style={styles.planSub}>
                  {thinking ? 'Söylediklerini anlamaya çalışıyorum.' : count ? 'İlk adım hep en kolayı. Oradan başla!' : 'Sadece yapılacak işleri planlayabilirim.'}
                </Text>
              </View>
            </View>

            <View style={styles.saidCard}>
              <View style={styles.saidHead}>
                <Text style={styles.saidLabel}>Söylediklerin</Text>
                <PressableScale onPress={editText} style={styles.saidEdit} accessibilityLabel="Metni değiştir">
                  <PencilIcon size={14} color="#fff" />
                  <Text style={styles.saidEditText}>Değiştir</Text>
                </PressableScale>
              </View>
              <Text style={styles.saidText} numberOfLines={5}>
                {maskProfanity(speech.getText())}
              </Text>
            </View>

            {thinking ? <PlanThinking /> : plan && (
              <PlanList
                plan={plan}
                onReminderChange={(i, at) => setPlan((p) => (p ? { ...p, tasks: p.tasks.map((t, j) => (j === i ? { ...t, reminderAt: at } : t)) } : p))}
              />
            )}
          </ScrollView>

          {!thinking && (
            <View style={styles.planActions}>
              {count ? (
                <>
                  <Button title="Düzenle" variant="secondary" icon={<PencilIcon size={16} color={colors.ink} />} onPress={() => {
                      if (plan) rememberPlan(speech.getText(), plan);
                      router.replace('/review');
                    }} style={{ flex: 1, minHeight: 56 }} />
                  <Button title="Kaydet" icon={<CheckIcon size={18} />} onPress={savePlan} style={{ flex: 1.4, minHeight: 56 }} />
                </>
              ) : (
                <Button title="Tekrar anlat" onPress={editText} style={{ flex: 1, minHeight: 56 }} />
              )}
            </View>
          )}
        </View>
      </LinearGradient>
    );
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const hasText = speech.fullText.trim().length > 0;

  return (
    <LinearGradient colors={[colors.night, '#4A3A6B']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.wrap, { paddingTop: insets.top + 12, paddingBottom: bottomInset + 20 }]}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <PressableScale onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Kapat">
              <CloseIcon color="#fff" />
            </PressableScale>
            <View style={styles.timer}>
              <View style={[styles.recDot, { backgroundColor: listening ? '#FF6B7A' : 'rgba(255,255,255,0.35)' }]} />
              <Text style={styles.timerText}>{listening ? `${mm}:${ss}` : typing ? 'Yazma modu' : waitingForTap || speech.status === 'loading' ? 'Hazır' : 'Duraklatıldı'}</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>

          {/* Mascot + rings */}
          <View style={styles.stage}>
            <Rings active={listening} />
            <Buddy size={150} mood={listening ? 'listening' : 'idle'} />
          </View>

          <Text style={styles.title}>
            {listening ? 'Seni dinliyorum…' : typing ? 'Yazarak anlat' : waitingForTap ? 'Mikrofona dokun ve konuş' : 'Aklındakileri boşalt'}
          </Text>
          <Text style={styles.subtitle}>
            {denied
              ? 'Mikrofon izni verilmedi. İzni açınca konuşarak devam edebilirsin; şimdilik yazabilirsin.'
              : blocked
                ? Platform.OS === 'web'
                  ? 'Bu tarayıcıda ses tanıma yok. iPhone’da Safari ile, bilgisayarda Chrome ile aç ya da yazarak devam et.'
                  : 'Bu cihazda ses tanıma kullanılamıyor. Yazarak devam edebilirsin.'
                : 'Sırası, düzeni önemli değil. Hepsini söyle, gerisini ben hallederim.'}
          </Text>
          {denied && <PermissionHelp canAskAgain={speech.canAskAgain} />}

          {/* Transcript */}
          <View style={styles.transcriptCard}>
            {typing ? (
              <TextInput
                value={speech.fullText}
                onChangeText={speech.setText}
                placeholder="Örn: Yarın faturayı ödemem lazım, cuma annemi arayacağım…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                multiline
                autoFocus
                style={styles.input}
              />
            ) : (
              <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 18 }}>
                {hasText ? (
                  <Text style={styles.transcript}>
                    {maskProfanity(speech.committed)}
                    {speech.interim ? <Text style={styles.interim}>{speech.committed ? ' ' : ''}{maskProfanity(speech.interim)}</Text> : null}
                  </Text>
                ) : (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.tipsHead}>Şöyle şeyler söyleyebilirsin:</Text>
                    {TIPS.map((t) => (
                      <Text key={t} style={styles.tip}>
                        {t}
                      </Text>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}
          </View>
          {speech.error ? <Text style={styles.error}>{speech.error}</Text> : null}

          {/* Controls */}
          <View style={styles.controls}>
            <View style={styles.sideCtl}>
              <PressableScale onPress={toggleTyping} style={[styles.smallBtn, typing && { backgroundColor: 'rgba(255,255,255,0.3)' }]} accessibilityLabel="Yazarak ekle">
                <KeyboardIcon color="#fff" />
              </PressableScale>
              <Text style={styles.ctlLabel}>Yaz</Text>
            </View>

            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              {waitingForTap && <TapHalo />}
              <PressableScale
                onPress={toggleMic}
                disabled={speech.status === 'unavailable' || speech.status === 'loading'}
                style={[styles.micBtn, listening && { backgroundColor: '#FF6B7A' }]}
                accessibilityLabel={listening ? 'Duraklat' : 'Konuşmaya başla'}
              >
                {listening ? <PauseIcon size={30} /> : <MicIcon size={34} />}
              </PressableScale>
            </View>

            <View style={styles.sideCtl}>
              <PressableScale onPress={finish} disabled={!hasText} style={[styles.smallBtn, styles.doneBtn]} accessibilityLabel="Adımlara ayır">
                <CheckIcon size={24} />
              </PressableScale>
              <Text style={styles.ctlLabel}>Adımlara ayır</Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

/** Mikrofon izni reddedildiğinde: nasıl açılacağını göster */
function PermissionHelp({ canAskAgain }: { canAskAgain: boolean }) {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    return (
      <View style={styles.help}>
        <Text style={styles.helpText}>
          {canAskAgain
            ? 'Mikrofona tekrar dokunduğunda izin penceresi yeniden açılır.'
            : Platform.OS === 'ios'
              ? 'iPhone’da: Ayarlar → Little Steps ADHD → Mikrofon ve Konuşma Tanıma’yı aç.'
              : 'Ayarlar → Uygulamalar → Little Steps ADHD → İzinler → Mikrofon’u aç.'}
        </Text>
        {!canAskAgain && (
          <PressableScale onPress={() => Linking.openSettings()} style={styles.helpBtn}>
            <Text style={styles.helpBtnText}>Ayarları aç</Text>
          </PressableScale>
        )}
      </View>
    );
  }
  return (
    <View style={styles.help}>
      <Text style={styles.helpText}>
        iPhone Safari’de: adres çubuğundaki “aA” → Web Sitesi Ayarları → Mikrofon → İzin Ver. Sonra mikrofona tekrar dokun.
      </Text>
    </View>
  );
}

/** "Buraya dokun" diye nefes alan halka */
function TapHalo() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.micBtn,
        { position: 'absolute', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] },
      ]}
    />
  );
}

/** Dinlerken maskotun arkasında yayılan halkalar */
function Rings({ active }: { active: boolean }) {
  const rings = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (!active) {
      rings.forEach((r) => r.setValue(0));
      return;
    }
    const loops = rings.map((r, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 600),
          Animated.timing(r, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(r, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [active, rings]);

  return (
    <>
      <View style={styles.glow} />
      {rings.map((r, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.ring,
            {
              opacity: r.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.5, 0] }),
              transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.7] }) }],
            },
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  recDot: { width: 10, height: 10, borderRadius: 5 },
  timerText: { color: '#fff', fontWeight: '800', fontSize: 14, fontVariant: ['tabular-nums'] },
  stage: { alignItems: 'center', justifyContent: 'center', height: 200, marginTop: 8 },
  glow: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(156,140,242,0.35)' },
  ring: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 3, borderColor: '#C9BEFF' },
  title: { ...font.h2, color: '#fff', textAlign: 'center', marginTop: 4 },
  subtitle: { ...font.body, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 6, marginBottom: 16, paddingHorizontal: 12 },
  transcriptCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  transcript: { color: '#fff', fontSize: 20, lineHeight: 30, fontWeight: '600' },
  interim: { color: 'rgba(255,255,255,0.5)' },
  tipsHead: { color: 'rgba(255,255,255,0.55)', fontWeight: '700', fontSize: 13, marginBottom: 4 },
  tip: { color: 'rgba(255,255,255,0.8)', fontSize: 17, fontWeight: '600', fontStyle: 'italic' },
  input: { flex: 1, color: '#fff', fontSize: 19, lineHeight: 28, fontWeight: '600', padding: 18, textAlignVertical: 'top' },
  help: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radius.md, padding: 12, marginBottom: 12, gap: 10, alignItems: 'center' },
  helpText: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center', lineHeight: 20 },
  helpBtn: { backgroundColor: colors.carrot, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill },
  helpBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  error: { color: '#FFB3BD', textAlign: 'center', marginTop: 8, fontWeight: '600' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, paddingHorizontal: 12 },
  sideCtl: { alignItems: 'center', gap: 6, width: 80 },
  ctlLabel: { color: 'rgba(255,255,255,0.75)', fontWeight: '700', fontSize: 12 },
  smallBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  doneBtn: { backgroundColor: colors.leaf },
  planHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  planTitle: { ...font.h2, color: '#fff' },
  planSub: { ...font.body, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  saidCard: { backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: 14, gap: 6 },
  saidHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  saidLabel: { color: 'rgba(255,255,255,0.6)', fontWeight: '800', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  saidEdit: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  saidEditText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  saidText: { color: '#fff', fontSize: 16, lineHeight: 23, fontWeight: '600' },
  planActions: { flexDirection: 'row', gap: 12, paddingTop: 10, flexShrink: 0 },
  micBtn: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
});
