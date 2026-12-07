import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { GuidoBubble } from '@/components/GuidoBubble';
import { ORDER_EXERCISES, getOrderResults, StoredOrderResult } from '@/lib/pratica';
import type { TabScreenProps } from './_layout';

const COMING_SOON = [
  { title: 'Simulatore di parcheggio', sub: 'In parallelo, a pettine e a spina, con specchietti e punti di riferimento', emoji: '🅿️' },
  { title: 'Scenari dal posto di guida', sub: 'Incroci, rotonde e immissioni: cosa fai adesso?', emoji: '🛣️' },
  { title: 'Le mie guide', sub: 'Registra le guide con mamma, papà o l\'istruttore e rivedi gli errori', emoji: '📍' },
];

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
          const status = r?.perfect ? '✓ Completato' : r ? `${r.best}/${r.total} regole rispettate` : 'Da fare';
          return (
            <TouchableOpacity
              key={ex.id}
              style={[styles.card, r?.perfect && styles.cardDone]}
              activeOpacity={0.75}
              onPress={() => router.push(`/pratica/ordina/${ex.id}` as any)}
            >
              <View style={styles.cardRow}>
                <Text style={styles.cardTitle}>{ex.title}</Text>
                <Text style={[styles.status, r?.perfect && { color: colors.success }]}>{status}</Text>
              </View>
              <Text style={styles.cardSub}>{ex.subtitle}</Text>
              <Text style={styles.cardCta}>Metti in ordine →</Text>
            </TouchableOpacity>
          );
        })}

        <Text style={styles.sectionLabel}>IN ARRIVO</Text>
        {COMING_SOON.map((c) => (
          <View key={c.title} style={[styles.card, styles.cardSoon]}>
            <Text style={styles.cardTitle}>{c.emoji}  {c.title}</Text>
            <Text style={styles.cardSub}>{c.sub}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: 16 },
    title: { fontSize: 26, fontWeight: '500', color: colors.textPrimary, lineHeight: 32 },
    sectionLabel: { fontSize: 11, fontWeight: '500', color: colors.textDim, letterSpacing: 0.8, marginTop: 4 },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: spacing.lg,
      gap: 6,
    },
    cardDone: { borderColor: colors.success },
    cardSoon: { opacity: 0.5 },
    cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    cardTitle: { fontSize: 16, fontWeight: '500', color: colors.textSecondary, flexShrink: 1 },
    cardSub: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
    cardCta: { fontSize: 12, color: colors.purple, marginTop: 2 },
    status: { fontSize: 11, color: colors.textDim },
  });
}
