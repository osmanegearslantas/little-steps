import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { fillLetter, moodDictFor, MOOD_EMOJI, MOOD_TINT, MOODS, pickLetter, type Mood } from '../i18n/moods';
import { useBottomInset } from '../lib/layout';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';
import { Buddy } from './Buddy';
import { Button, CloseIcon, PressableScale } from './ui';

const native = Platform.OS !== 'web';
/** Mektup yazısı için el yazısına yakın, sıcak bir serif yazı tipi */
const LETTER_FONT = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });

/**
 * Odak Mod'dan önce: "Şu an nasıl hissediyorsun?" → seçilen duyguya özel animasyonlu mektup.
 * onDone: mektup okundu (ya da soru geçildi), süre seçimine geç. onClose: odak modundan çık.
 */
export function MoodCheck({ taskTitle, onDone, onClose }: { taskTitle: string; onDone: (mood: Mood | null) => void; onClose: () => void }) {
  const { lang, name, t } = useStore();
  const m = moodDictFor(lang);
  const [mood, setMood] = useState<Mood | null>(null);
  const [letter, setLetter] = useState(0);
  const insets = useSafeAreaInsets();
  const bottom = useBottomInset();

  const choose = (md: Mood) => {
    setLetter(pickLetter(md));
    setMood(md);
  };

  return (
    <View style={{ flex: 1, backgroundColor: mood ? MOOD_TINT[mood].paper : colors.bg }}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <PressableScale onPress={mood ? () => setMood(null) : onClose} style={styles.iconBtn} accessibilityLabel={mood ? t.common.back : t.common.close}>
          {mood ? <Text style={styles.backArrow}>‹</Text> : <CloseIcon />}
        </PressableScale>
        <Text style={font.h3}>{t.focus.title}</Text>
        <View style={{ width: 44 }} />
      </View>

      {mood ? (
        <LetterView
          key={`${mood}-${letter}`}
          mood={mood}
          title={m.opening}
          greeting={fillLetter(m.greeting, { task: taskTitle, name: name || t.common.defaultName })}
          body={fillLetter(m.letters[mood][letter], { task: taskTitle, name: name || t.common.defaultName })}
          signature={m.signature}
          bottom={bottom}
          footer={
            <>
              <Button title={m.start} onPress={() => onDone(mood)} style={{ minHeight: 56 }} />
              <PressableScale onPress={() => setLetter(pickLetter(mood, letter))} style={styles.anotherBtn} accessibilityLabel={m.another}>
                <Text style={[font.h3, { color: MOOD_TINT[mood].ink }]}>✉️ {m.another}</Text>
              </PressableScale>
            </>
          }
        />
      ) : (
        <MoodPicker question={m.question} hint={m.hint} skip={m.skip} labels={m.labels} onPick={choose} onSkip={() => onDone(null)} bottom={bottom} />
      )}
    </View>
  );
}

/* ─────────────── Duygu seçimi ─────────────── */

function MoodPicker({
  question,
  hint,
  skip,
  labels,
  onPick,
  onSkip,
  bottom,
}: {
  question: string;
  hint: string;
  skip: string;
  labels: Record<Mood, string>;
  onPick: (m: Mood) => void;
  onSkip: () => void;
  bottom: number;
}) {
  // Seçenekler sırayla, hafif zıplayarak gelir
  const anims = useRef(MOODS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      45,
      anims.map((a) => Animated.spring(a, { toValue: 1, useNativeDriver: native, speed: 14, bounciness: 9 })),
    ).start();
  }, [anims]);

  return (
    <ScrollView contentContainerStyle={[styles.pickerScroll, { paddingBottom: bottom + 24 }]}>
      <View style={{ alignItems: 'center' }}>
        <Buddy size={110} mood="listening" lively />
      </View>
      <Text style={[font.h2, styles.center, { marginTop: 8 }]}>{question}</Text>
      <Text style={[font.small, styles.center, { marginTop: 6 }]}>{hint}</Text>

      <View style={styles.grid}>
        {MOODS.map((md, i) => (
          <Animated.View
            key={md}
            style={[
              styles.cell,
              { opacity: anims[i], transform: [{ scale: anims[i].interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
            ]}
          >
            <PressableScale onPress={() => onPick(md)} style={[styles.moodBtn, { borderColor: MOOD_TINT[md].envelope }]} accessibilityLabel={labels[md]}>
              <Text style={styles.moodEmoji}>{MOOD_EMOJI[md]}</Text>
              <Text style={styles.moodLabel} numberOfLines={2} adjustsFontSizeToFit>
                {labels[md]}
              </Text>
            </PressableScale>
          </Animated.View>
        ))}
      </View>

      <PressableScale onPress={onSkip} style={styles.skipBtn} accessibilityLabel={skip}>
        <Text style={[font.small, { textDecorationLine: 'underline' }]}>{skip}</Text>
      </PressableScale>
    </ScrollView>
  );
}

/* ─────────────── Zarf açılıp mektup çıkar ─────────────── */

function LetterView({
  mood,
  title,
  greeting,
  body,
  signature,
  bottom,
  footer,
}: {
  mood: Mood;
  title: string;
  greeting: string;
  body: string;
  signature: string;
  bottom: number;
  footer: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const tint = MOOD_TINT[mood];
  const W = Math.min(width - 48, 360);
  const EH = Math.round(W * 0.64); // zarf yüksekliği
  const FLAP = Math.round(EH * 0.55);

  // Zaman çizelgesi: zarf gelir → kapak açılır → kâğıt yükselir → zarf kaybolur, mektup büyür → yazılar belirir
  const appear = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  const swap = useRef(new Animated.Value(0)).current;
  const paragraphs = useMemo(() => body.split(/\n\n+/), [body]);
  const lines = useRef([0, 1, 2, 3, 4, 5].map(() => new Animated.Value(0))).current; // selamlama + paragraflar + imza + düğmeler
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const seq = Animated.sequence([
      Animated.spring(appear, { toValue: 1, useNativeDriver: native, speed: 12, bounciness: 10 }),
      Animated.delay(150),
      Animated.timing(flap, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
      Animated.timing(rise, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.2)), useNativeDriver: native }),
      Animated.delay(120),
      Animated.timing(swap, { toValue: 1, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]);
    seq.start(({ finished }) => {
      if (!finished) return;
      setOpened(true);
      Animated.stagger(
        260,
        lines.map((a) => Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: native })),
      ).start();
    });
    return () => seq.stop();
  }, [appear, flap, rise, swap, lines]);

  // Kapağı üst kenarından çevir: scaleY 1 → -1 (üst kenar sabit)
  const flapScale = flap.interpolate({ inputRange: [0, 1], outputRange: [1, -1] });
  const flapFront = flap.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const flapBack = flap.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] });
  const paperY = rise.interpolate({ inputRange: [0, 1], outputRange: [EH * 0.12, -EH * 0.4] });
  const envOpacity = swap.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const envY = swap.interpolate({ inputRange: [0, 1], outputRange: [0, 60] });
  const fade = (a: Animated.Value) => ({
    opacity: a,
    transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  });

  const envelopeDark = shade(tint.envelope, -18);

  return (
    <ScrollView contentContainerStyle={[styles.letterScroll, { paddingBottom: bottom + 24 }]} scrollEnabled={opened}>
      <Animated.Text style={[font.h3, styles.center, { color: tint.ink, opacity: appear, marginBottom: 14 }]}>{title}</Animated.Text>

      <View style={{ width: W, alignSelf: 'center', minHeight: Math.round(EH * 1.5) }}>
        {/* Açılmış mektup kartı (zarf kaybolurken büyüyerek gelir) */}
        <Animated.View
          style={[
            styles.letterCard,
            {
              backgroundColor: '#FFFFFF',
              borderColor: tint.envelope,
              opacity: swap,
              transform: [{ scale: swap.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }],
            },
          ]}
          accessibilityLiveRegion="polite"
        >
          <View style={[styles.stamp, { borderColor: tint.envelope, backgroundColor: tint.paper }]}>
            <Text style={{ fontSize: 22 }}>{MOOD_EMOJI[mood]}</Text>
          </View>
          <Animated.Text style={[styles.greeting, { color: tint.ink }, fade(lines[0])]}>{greeting}</Animated.Text>
          {paragraphs.slice(0, 3).map((p, i) => (
            <Animated.Text key={i} style={[styles.letterBody, fade(lines[1 + i])]}>
              {p}
            </Animated.Text>
          ))}
          <Animated.Text style={[styles.signature, { color: tint.ink }, fade(lines[4])]}>{signature}</Animated.Text>
        </Animated.View>

        {/* Zarf: arka, kâğıt, ön cep, kapak */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.envelopeWrap,
            { width: W, height: EH, top: Math.round(EH * 0.42), opacity: envOpacity, transform: [{ translateY: envY }, { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
          ]}
        >
          <View style={[styles.envBack, { backgroundColor: envelopeDark }]} />
          {/* Açıldıktan sonra kapağın içi (kâğıdın arkasında kalır) */}
          <Animated.View style={[styles.abs, { height: FLAP, opacity: flapBack, transform: [{ translateY: -FLAP / 2 }, { scaleY: flapScale }, { translateY: FLAP / 2 }] }]}>
            <Svg width={W} height={FLAP}>
              <Path d={`M0 0 L${W} 0 L${W / 2} ${FLAP} Z`} fill={shade(tint.envelope, -8)} />
            </Svg>
          </Animated.View>
          {/* Kâğıt */}
          <Animated.View style={[styles.paper, { left: W * 0.07, width: W * 0.86, height: EH * 0.8, backgroundColor: '#FFFFFF', transform: [{ translateY: paperY }] }]}>
            <View style={[styles.paperLine, { width: '50%', backgroundColor: tint.envelope }]} />
            <View style={[styles.paperLine, { width: '82%' }]} />
            <View style={[styles.paperLine, { width: '74%' }]} />
            <View style={[styles.paperLine, { width: '64%' }]} />
          </Animated.View>
          {/* Ön cep */}
          <Svg width={W} height={EH} style={StyleSheet.absoluteFill}>
            <Path d={`M0 ${EH * 0.28} L${W / 2} ${EH * 0.66} L${W} ${EH * 0.28} L${W} ${EH} L0 ${EH} Z`} fill={tint.envelope} />
            <Path d={`M0 ${EH} L${W / 2} ${EH * 0.56} L${W} ${EH}`} stroke={envelopeDark} strokeWidth={2} fill="none" opacity={0.6} />
          </Svg>
          {/* Kapalı kapak + mühür */}
          <Animated.View style={[styles.abs, { height: FLAP, opacity: flapFront, transform: [{ translateY: -FLAP / 2 }, { scaleY: flapScale }, { translateY: FLAP / 2 }] }]}>
            <Svg width={W} height={FLAP}>
              <Path d={`M0 0 L${W} 0 L${W / 2} ${FLAP} Z`} fill={shade(tint.envelope, 6)} />
            </Svg>
            <View style={[styles.seal, { left: W / 2 - 18, top: FLAP - 26, backgroundColor: colors.danger }]}>
              <Text style={{ fontSize: 16 }}>💛</Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>

      <Animated.View style={[{ marginTop: 22, gap: 10 }, fade(lines[5])]} pointerEvents={opened ? 'auto' : 'none'}>
        {footer}
      </Animated.View>
    </ScrollView>
  );
}

/** Rengi biraz koyulaştır (-) ya da açıklaştır (+) */
function shade(hex: string, pct: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (pct / 100) * (pct < 0 ? c : 255 - c))));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow },
  backArrow: { fontSize: 30, lineHeight: 32, color: colors.ink, fontWeight: '600', marginTop: -2 },
  center: { textAlign: 'center' },
  pickerScroll: { paddingHorizontal: 20, paddingTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, marginHorizontal: -5 },
  cell: { width: '33.333%', padding: 5 },
  moodBtn: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    minHeight: 104,
    justifyContent: 'center',
    ...shadow,
  },
  moodEmoji: { fontSize: 34 },
  moodLabel: { ...font.small, color: colors.ink, textAlign: 'center', marginTop: 6, fontWeight: '700' },
  skipBtn: { alignSelf: 'center', padding: 14, marginTop: 8 },
  letterScroll: { paddingHorizontal: 24, paddingTop: 8 },
  letterCard: { borderRadius: radius.lg, borderWidth: 2, padding: 22, paddingTop: 26, minHeight: 260, ...shadow },
  stamp: { position: 'absolute', top: 12, right: 12, width: 46, height: 52, borderRadius: 6, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  greeting: { fontFamily: LETTER_FONT, fontSize: 20, fontWeight: '700', marginBottom: 12, marginRight: 56 },
  letterBody: { fontFamily: LETTER_FONT, fontSize: 17, lineHeight: 27, color: colors.ink, marginBottom: 12 },
  signature: { fontFamily: LETTER_FONT, fontSize: 16, fontStyle: 'italic', textAlign: 'right', marginTop: 4, lineHeight: 24 },
  envelopeWrap: { position: 'absolute', left: 0 },
  envBack: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 },
  abs: { position: 'absolute', left: 0, top: 0, right: 0 },
  paper: { position: 'absolute', top: 0, borderRadius: 10, padding: 16, gap: 10, ...shadow },
  paperLine: { height: 6, borderRadius: 3, backgroundColor: '#EDE6DE' },
  seal: { position: 'absolute', width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  anotherBtn: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 16 },
});
