import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { Bunny } from '../components/Bunny';
import { FoodIcon, MascotArt } from '../components/MascotArt';
import { CloseIcon, PressableScale, ProgressBar } from '../components/ui';
import { useBottomInset } from '../lib/layout';
import { MASCOTS, currentMascot, foodWord, type MascotInfo } from '../lib/mascots';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

/** Maskotlarım: şu anki arkadaşın yiyeceğinden 20 toplayınca yeni arkadaş gelir */
export default function MascotsScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { carrotsInLevel, level } = useStore();
  const [open, setOpen] = useState<MascotInfo | null>(null);

  const buddy = currentMascot(level);
  const next = MASCOTS.find((m) => m.level > level);
  const left = CARROTS_PER_LEVEL - carrotsInLevel;
  const unlocked = MASCOTS.filter((m) => m.level <= level).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 20 }]}>
        <View style={styles.header}>
          <Text style={[font.h1, { flex: 1 }]}>Maskotlarım</Text>
          <View style={styles.carrotPill}>
            <FoodIcon food={buddy.food} size={18} />
            <Text style={styles.carrotPillText}>
              {carrotsInLevel}/{CARROTS_PER_LEVEL}
            </Text>
          </View>
        </View>
        <Text style={[font.body, { color: colors.inkSoft, marginTop: 6 }]}>
          Şu an {buddy.name} için {foodWord(buddy)} topluyorsun. 20 olunca yeni arkadaş katılır ve sayaç sıfırlanır; sonra onun sevdiği yiyeceği toplarsın. Arkadaşların asla gitmez.
        </Text>

        {/* Sıradaki arkadaş */}
        {next ? (
          <View style={styles.nextCard}>
            <View style={[styles.nextArt, { backgroundColor: next.tint }]}>
              <View style={{ opacity: 0.35 }}>
                <MascotArt species={next.species} size={58} />
              </View>
              <Text style={styles.lockOnArt}>🔒</Text>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={font.tiny}>SIRADAKİ ARKADAŞ</Text>
              <Text style={font.h3}>
                {next.name} {next.animal}
              </Text>
              <ProgressBar value={carrotsInLevel / CARROTS_PER_LEVEL} height={8} />
              <Text style={font.small}>{left} {foodWord(buddy)} kaldı · görev bitirdikçe dolar</Text>
            </View>
          </View>
        ) : (
          <View style={styles.nextCard}>
            <Text style={{ fontSize: 30 }}>🏆</Text>
            <Text style={[font.h3, { flex: 1 }]}>Tüm arkadaşları topladın! Harikasın.</Text>
          </View>
        )}

        <Text style={[font.tiny, { marginTop: 24, marginBottom: 10 }]}>
          KOLEKSİYON · {unlocked}/{MASCOTS.length}
        </Text>

        <View style={styles.grid}>
          {MASCOTS.map((m) => {
            const isCurrent = m.species === currentMascot(level).species;
            const isOpen = m.level <= level;
            return (
              <View key={m.species} style={styles.cell}>
              <PressableScale onPress={() => setOpen(m)} style={[styles.card, isCurrent && styles.cardCurrent]} accessibilityLabel={`${m.name} ${m.animal}`}>
                <View style={[styles.art, { backgroundColor: isOpen ? m.tint : colors.bgDeep }]}>
                  <View style={{ opacity: isOpen ? 1 : 0.38 }}>
                    {m.species === 'rabbit' && isOpen ? <Bunny holding size={92} mood={isCurrent ? 'happy' : 'idle'} /> : <MascotArt species={m.species} size={92} />}
                  </View>
                </View>
                <Text style={styles.name} numberOfLines={1}>
                  {m.name} {m.animal}
                </Text>
                <View style={styles.foodRow}>
                  <FoodIcon food={m.food} size={16} />
                  <Text style={font.small}>
                    Seviye {m.level} · {m.foodName}
                  </Text>
                </View>
                {isCurrent ? (
                  <View style={[styles.badge, { backgroundColor: colors.carrotSoft }]}>
                    <Text style={[styles.badgeText, { color: colors.carrotDeep }]}>✦ Şu anki arkadaşın</Text>
                  </View>
                ) : isOpen ? (
                  <View style={[styles.badge, { backgroundColor: colors.leafSoft }]}>
                    <Text style={[styles.badgeText, { color: '#3E8F4C' }]}>✓ Açıldı</Text>
                  </View>
                ) : (
                  <View style={[styles.badge, { backgroundColor: colors.bgDeep }]}>
                    <Text style={styles.badgeText}>🔒 Seviye {m.level}</Text>
                  </View>
                )}
              </PressableScale>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <MascotSheet mascot={open} level={level} buddy={buddy} left={left} onClose={() => setOpen(null)} />
      <BottomBar active="mascots" />
    </View>
  );
}

function MascotSheet({ mascot, level, buddy, left, onClose }: { mascot: MascotInfo | null; level: number; buddy: MascotInfo; left: number; onClose: () => void }) {
  const bottom = useBottomInset();
  if (!mascot) return null;
  const isOpen = mascot.level <= level;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[styles.sheet, { paddingBottom: bottom + 20 }]}>
        <View style={styles.closeWrap}>
          <PressableScale onPress={onClose} style={styles.close} accessibilityLabel="Kapat">
            <CloseIcon size={18} />
          </PressableScale>
        </View>
        <View style={[styles.sheetArt, { backgroundColor: isOpen ? mascot.tint : colors.bgDeep }]}>
          <View style={{ opacity: isOpen ? 1 : 0.38 }}>
            {mascot.species === 'rabbit' ? <Bunny holding size={150} mood="happy" /> : <MascotArt species={mascot.species} size={150} />}
          </View>
        </View>
        <Text style={[font.h2, { textAlign: 'center', marginTop: 14 }]}>
          {mascot.name} {mascot.animal}
        </Text>
        <View style={[styles.foodRow, { justifyContent: 'center', marginTop: 6 }]}>
          <FoodIcon food={mascot.food} size={20} />
          <Text style={font.body}>Sevdiği yiyecek: {mascot.foodName}</Text>
        </View>
        <Text style={[font.body, { textAlign: 'center', color: colors.inkSoft, marginTop: 12 }]}>{mascot.about}</Text>
        <View style={[styles.sheetStatus, { backgroundColor: isOpen ? colors.leafSoft : colors.carrotSoft }]}>
          <Text style={[font.h3, { color: isOpen ? '#3E8F4C' : colors.carrotDeep, textAlign: 'center' }]}>
            {isOpen ? '✓ Bu arkadaş seninle!' : mascot.level === level + 1
              ? `🔒 Seviye ${mascot.level}${levelSuffix(mascot.level)} açılır · ${buddy.name} için ${left} ${foodWord(buddy)} kaldı`
              : `🔒 Seviye ${mascot.level}${levelSuffix(mascot.level)} açılır · önce önceki arkadaşları aç`}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

/** Türkçe bulunma eki: 1'de, 3'te, 6'da… */
function levelSuffix(n: number) {
  const last = n % 10;
  const back = [0, 6, 9].includes(last); // sıfır, altı, dokuz → kalın ünlü
  const hard = [3, 4, 5].includes(last); // üç, dört, beş → sert ünsüz
  return `'${hard ? 't' : 'd'}${back ? 'a' : 'e'}`;
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center' },
  carrotPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.carrotSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  carrotPillText: { fontSize: 15, fontWeight: '800', color: colors.carrotDeep },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, marginTop: 18, ...shadow, shadowOpacity: 0.07 },
  nextArt: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  lockOnArt: { position: 'absolute', fontSize: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { width: '47.5%', flexGrow: 1 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 10, borderWidth: 2, borderColor: 'transparent', ...shadow, shadowOpacity: 0.06 },
  cardCurrent: { borderColor: colors.carrot },
  art: { height: 120, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { ...font.h3, fontSize: 16, marginTop: 10 },
  foodRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, marginTop: 8 },
  badgeText: { fontSize: 12, fontWeight: '800', color: colors.inkSoft },
  backdrop: { flex: 1, backgroundColor: 'rgba(30,20,40,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  closeWrap: { position: 'absolute', right: 16, top: 16, zIndex: 2 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  sheetArt: { alignSelf: 'center', width: 200, height: 190, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  sheetStatus: { borderRadius: radius.lg, padding: 14, marginTop: 16 },
});
