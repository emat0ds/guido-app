import { useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useBadge } from '@/contexts/BadgeContext';
import { GuidoBubble } from '@/components/GuidoBubble';
import { getBadgeById } from '@/lib/badges';
import { unlockBadge } from '@/lib/storage';
import {
  getOrderExercise,
  gradeOrder,
  saveOrderResult,
  shuffleSteps,
  OrderResult,
  OrderStep,
} from '@/lib/pratica';

export default function OrdinaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { showBadgeUnlock } = useBadge();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const exercise = getOrderExercise(String(id));

  const [pool, setPool] = useState<OrderStep[]>(() => (exercise ? shuffleSteps(exercise.steps) : []));
  const [sequence, setSequence] = useState<OrderStep[]>([]);
  const [result, setResult] = useState<OrderResult | null>(null);

  if (!exercise) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Indietro</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Esercizio non trovato</Text>
        </View>
      </SafeAreaView>
    );
  }

  const pick = (step: OrderStep) => {
    if (result) return;
    setPool((p) => p.filter((s) => s.id !== step.id));
    setSequence((q) => [...q, step]);
  };

  const unpick = (step: OrderStep) => {
    if (result) return;
    setSequence((q) => q.filter((s) => s.id !== step.id));
    setPool((p) => [...p, step]);
  };

  const check = async () => {
    const r = gradeOrder(exercise, sequence.map((s) => s.id));
    setResult(r);
    await saveOrderResult(exercise.id, r);
    if (r.perfect && exercise.badgeId) {
      const isNew = await unlockBadge(exercise.badgeId);
      const badge = getBadgeById(exercise.badgeId);
      if (isNew && badge) setTimeout(() => showBadgeUnlock(badge), 700);
    }
  };

  const retry = () => {
    setResult(null);
    setSequence([]);
    setPool(shuffleSteps(exercise.steps));
  };

  const allPlaced = pool.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>← Indietro</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{exercise.title}</Text>

        {!result && <GuidoBubble text={exercise.intro} />}
        {result && (
          <GuidoBubble
            variant={result.perfect ? 'success' : 'error'}
            text={
              result.perfect
                ? 'Perfetto. Ogni passaggio al posto giusto: è esattamente quello che ti chiederà l\'istruttore.'
                : `Hai rispettato ${result.passed} regole su ${result.total}. Leggi sotto perché l'ordine conta, poi riprova.`
            }
          />
        )}

        <Text style={styles.sectionLabel}>LA TUA SEQUENZA</Text>
        {sequence.length === 0 && <Text style={styles.hint}>Tocca i passaggi qui sotto nell'ordine giusto.</Text>}
        {sequence.map((step, i) => {
          const wrong = result && result.wrongStepIds.has(step.id);
          const right = result && !wrong;
          return (
            <TouchableOpacity
              key={step.id}
              activeOpacity={result ? 1 : 0.7}
              onPress={() => unpick(step)}
              style={[styles.seqItem, wrong && styles.itemWrong, right && styles.itemRight]}
            >
              <Text style={[styles.seqNum, wrong && { color: colors.error }, right && { color: colors.success }]}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemLabel}>{step.label}</Text>
                {step.detail && <Text style={styles.itemDetail}>{step.detail}</Text>}
              </View>
            </TouchableOpacity>
          );
        })}

        {!result && pool.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>PASSAGGI</Text>
            {pool.map((step) => (
              <TouchableOpacity key={step.id} style={styles.poolItem} activeOpacity={0.7} onPress={() => pick(step)}>
                <Text style={styles.itemLabel}>{step.label}</Text>
                {step.detail && <Text style={styles.itemDetail}>{step.detail}</Text>}
              </TouchableOpacity>
            ))}
          </>
        )}

        {!result && (
          <TouchableOpacity
            style={[styles.button, !allPlaced && styles.buttonDisabled]}
            disabled={!allPlaced}
            onPress={check}
          >
            <Text style={styles.buttonText}>{allPlaced ? 'Controlla' : `Mancano ${pool.length} passaggi`}</Text>
          </TouchableOpacity>
        )}

        {result && result.violated.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>PERCHÉ L'ORDINE CONTA</Text>
            {result.violated.map((rule) => (
              <View key={rule.id} style={styles.whyBox}>
                <Text style={styles.whyText}>{rule.why}</Text>
              </View>
            ))}
            <Text style={styles.sectionLabel}>UN ORDINE CORRETTO</Text>
            {exercise.steps.map((step, i) => (
              <View key={step.id} style={styles.seqItem}>
                <Text style={styles.seqNum}>{i + 1}</Text>
                <Text style={[styles.itemLabel, { flex: 1 }]}>{step.label}</Text>
              </View>
            ))}
          </>
        )}

        {result && (
          <View style={styles.actions}>
            <TouchableOpacity style={[styles.button, styles.buttonSecondary]} onPress={retry}>
              <Text style={[styles.buttonText, { color: colors.purple }]}>Riprova</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => router.back()}>
              <Text style={styles.buttonText}>Fatto</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: 40, gap: 12 },
    back: { fontSize: 16, color: colors.purple },
    title: { fontSize: 24, fontWeight: '500', color: colors.textPrimary, lineHeight: 30 },
    sectionLabel: { fontSize: 11, fontWeight: '500', color: colors.textDim, letterSpacing: 0.8, marginTop: 8 },
    hint: { fontSize: 13, color: colors.textMuted },
    seqItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.purple,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    seqNum: { fontSize: 16, fontWeight: '600', color: colors.purple, width: 22, textAlign: 'center' },
    poolItem: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      gap: 2,
    },
    itemWrong: { borderColor: colors.error, backgroundColor: colors.errorDim },
    itemRight: { borderColor: colors.success, backgroundColor: colors.successDim },
    itemLabel: { fontSize: 15, color: colors.textSecondary, lineHeight: 20 },
    itemDetail: { fontSize: 12, color: colors.textMuted, lineHeight: 16 },
    button: {
      flex: 1,
      backgroundColor: colors.purple,
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    buttonDisabled: { opacity: 0.4 },
    buttonSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.purple },
    buttonText: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
    whyBox: {
      backgroundColor: colors.surface,
      borderLeftWidth: 3,
      borderLeftColor: colors.error,
      borderRadius: 8,
      padding: 12,
    },
    whyText: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
    actions: { flexDirection: 'row', gap: 12 },
  });
}
