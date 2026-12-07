import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { GuidoBubble } from '@/components/GuidoBubble';
import { SignCard, SquareSign, TriangleSign } from '@/components/Sign';
import { ORDER_EXERCISES, getOrderResults, StoredOrderResult } from '@/lib/pratica';
import type { TabScreenProps } from './_layout';

export default function PraticaScreen({ refreshKey }: TabScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [results, setResults] = useState<Record<string, StoredOrderResult>>({});

  useEffect(() => {
    getOrderResults().then(setResults);
  }, [refreshKey]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Pratica</Text>
        <GuidoBubble text="La teoria ti fa passare il quiz. Qui iniziamo a pensare come chi guida davvero." />

        <Text style={styles.sectionLabel}>PRIMA DI PARTIRE</Text>
        {ORDER_EXERCISES.map((ex) => {
          const r = results[ex.id];
          const done = !!r?.perfect;
          return (
            <SignCard
              key={ex.id}
              tone={done ? 'blue' : 'white'}
              style={!done ? { backgroundColor: '#FFFFFF' } : undefined}
              innerStyle={[{ gap: 6 }, !done && { borderColor: SIGN.blue }]}
              onPress={() => router.push(`/pratica/ordina/${ex.id}` as any)}
              accessibilityLabel={`${ex.title}, ${done ? 'completato' : 'da fare'}`}
            >
              <View style={styles.cardRow}>
                <Text style={[styles.cardTitle, { color: done ? '#FFFFFF' : SIGN.ink }]}>{ex.title}</Text>
                {done ? (
                  <View style={[styles.tag, { backgroundColor: SIGN.green, borderColor: '#FFFFFF' }]}>
                    <Text style={[styles.tagText, { color: '#FFFFFF' }]}>Fatto ✓</Text>
                  </View>
                ) : (
                  <View style={[styles.tag, { backgroundColor: SIGN.yellow, borderColor: SIGN.ink }]}>
                    <Text style={styles.tagText}>{r ? `${r.best}/${r.total}` : 'Da fare'}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.cardSub, { color: done ? '#DCE6FA' : colors.textMuted }]}>{ex.subtitle}</Text>
              <Text style={[styles.cardCta, { color: done ? '#FFFFFF' : SIGN.blue }]}>{done ? 'Rifallo →' : 'Metti in ordine →'}</Text>
            </SignCard>
          );
        })}

        <Text style={styles.sectionLabel}>IN ARRIVO</Text>
        <SoonRow styles={styles} sign={<SquareSign glyph="P" />} title="Simulatore di parcheggio" sub="In parallelo, a pettine, a spina" />
        <SoonRow styles={styles} sign={<TriangleSign mark="cross" />} title="Scenari dal posto di guida" sub="Incroci, rotonde, immissioni" />
        <SoonRow styles={styles} sign={<SquareSign glyph="route" color={SIGN.green} />} title="Le mie guide" sub="Registra la guida e rivedi gli errori" />
      </ScrollView>
    </SafeAreaView>
  );
}

function SoonRow({ styles, sign, title, sub }: { styles: any; sign: React.ReactNode; title: string; sub: string }) {
  return (
    <View style={styles.soonRow}>
      {sign}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.soonTitle}>{title}</Text>
        <Text style={styles.soonSub}>{sub}</Text>
      </View>
      <View style={styles.soonTag}>
        <Text style={styles.soonTagText}>Presto</Text>
      </View>
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: 14 },
    title: { fontFamily: DISPLAY_FONT, fontSize: 32, color: colors.textPrimary, lineHeight: 38 },
    sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, marginTop: 4 },
    cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    cardTitle: { fontFamily: DISPLAY_FONT, fontSize: 19, lineHeight: 23, flexShrink: 1 },
    cardSub: { fontSize: 13 },
    cardCta: { fontSize: 14, fontWeight: '700', marginTop: 2 },
    tag: { borderWidth: 1.5, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    tagText: { fontSize: 12, fontWeight: '700', color: SIGN.ink },
    soonRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface,
      borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14,
    },
    soonTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    soonSub: { fontSize: 13, color: colors.textMuted },
    soonTag: { backgroundColor: SIGN.yellow, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3 },
    soonTagText: { fontSize: 11, fontWeight: '700', color: SIGN.ink },
  });
}
