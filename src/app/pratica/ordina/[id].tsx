import { useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { IconBack, IconCheck, TriangleSign } from '@/components/Sign';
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
  const scrollRef = useRef<ScrollView>(null);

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
    scrollRef.current?.scrollTo({ y: 0, animated: true });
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
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const allPlaced = pool.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} style={styles.backRow} accessibilityRole="button" accessibilityLabel="Torna a Pratica">
          <IconBack color={SIGN.blue} />
          <Text style={styles.back}>Pratica</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{exercise.title}</Text>

        {!result && <GuidoBubble size="small" text={exercise.intro} />}
        {result && (
          <View style={styles.scoreSign}>
            <View style={styles.scoreInner}>
              <Text style={styles.scoreBig}>
                {result.passed}
                <Text style={styles.scoreOf}>/{result.total}</Text>
              </Text>
              <Text style={styles.scoreText}>
                {result.perfect ? 'regole rispettate. Perfetto, è proprio così!' : 'regole rispettate. Leggi perché e riprova.'}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.sectionLabel}>
          LA TUA SEQUENZA{!result ? ` · ${sequence.length} DI ${exercise.steps.length}` : ''}
        </Text>
        {sequence.map((step, i) => {
          const wrong = !!result && result.wrongStepIds.has(step.id);
          const right = !!result && !wrong;
          return (
            <TouchableOpacity
              key={step.id}
              activeOpacity={result ? 1 : 0.7}
              onPress={() => unpick(step)}
              style={[styles.seqItem, wrong && styles.itemWrong, right && styles.itemRight]}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}. ${step.label}${wrong ? ', da rivedere' : right ? ', giusto' : ', tocca per togliere'}`}
            >
              {wrong ? (
                <TriangleSign size={24} />
              ) : right ? (
                <View style={[styles.num, { backgroundColor: SIGN.green }]}><IconCheck size={13} /></View>
              ) : (
                <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.itemLabel}>{result ? `${i + 1} · ` : ''}{step.label}</Text>
                {!result && step.detail && <Text style={styles.itemDetail}>{step.detail}</Text>}
              </View>
            </TouchableOpacity>
          );
        })}
        {!result && pool.length > 0 && (
          <View style={styles.dropHint}>
            <Text style={styles.dropHintText}>{sequence.length === 0 ? 'Tocca il primo passaggio' : 'Tocca il prossimo passaggio'}</Text>
          </View>
        )}

        {!result && pool.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>PASSAGGI</Text>
            <View style={styles.chips}>
              {pool.map((step) => (
                <TouchableOpacity key={step.id} style={styles.chip} activeOpacity={0.7} onPress={() => pick(step)} accessibilityRole="button">
                  <Text style={styles.chipText}>{step.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {result && result.violated.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>PERCHÉ L'ORDINE CONTA</Text>
            {result.violated.map((rule) => (
              <GuidoBubble key={rule.id} size="small" text={rule.why} />
            ))}
            <Text style={styles.sectionLabel}>UN ORDINE CORRETTO</Text>
            {exercise.steps.map((step, i) => (
              <View key={step.id} style={styles.seqItem}>
                <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
                <Text style={[styles.itemLabel, { flex: 1 }]}>{step.label}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {!result ? (
          <TouchableOpacity
            style={[styles.button, { flex: 0 }, !allPlaced && styles.buttonDisabled]}
            disabled={!allPlaced}
            onPress={check}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, !allPlaced && { color: SIGN.ink }]}>
              {allPlaced ? 'Controlla' : `Mancano ${pool.length} passaggi`}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.actions}>
            <TouchableOpacity style={[styles.button, styles.buttonSecondary]} onPress={retry} accessibilityRole="button">
              <Text style={[styles.buttonText, { color: SIGN.blue }]}>Riprova</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => router.back()} accessibilityRole="button">
              <Text style={styles.buttonText}>Fatto</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 20, paddingTop: spacing.md, paddingBottom: 24, gap: 10 },
    backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
    back: { fontSize: 16, fontWeight: '600', color: SIGN.blue },
    title: { fontFamily: DISPLAY_FONT, fontSize: 28, color: colors.textPrimary, lineHeight: 32 },
    sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, marginTop: 8 },
    scoreSign: { backgroundColor: SIGN.yellow, borderRadius: 14, padding: 4 },
    scoreInner: { borderWidth: 2, borderColor: SIGN.ink, borderRadius: 11, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
    scoreBig: { fontFamily: DISPLAY_FONT, fontSize: 34, color: SIGN.ink, lineHeight: 38 },
    scoreOf: { fontSize: 18 },
    scoreText: { flex: 1, fontSize: 14, fontWeight: '500', color: SIGN.ink, lineHeight: 20 },
    seqItem: {
      flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface,
      borderWidth: 2, borderColor: SIGN.blue, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, minHeight: 48,
    },
    num: { width: 26, height: 26, borderRadius: 13, backgroundColor: SIGN.blue, alignItems: 'center', justifyContent: 'center' },
    numText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
    itemWrong: { borderColor: SIGN.red },
    itemRight: { borderColor: SIGN.green },
    itemLabel: { fontSize: 15, fontWeight: '500', color: colors.textPrimary, lineHeight: 20 },
    itemDetail: { fontSize: 12, color: colors.textMuted, lineHeight: 16 },
    dropHint: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.textDisabled, borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    dropHintText: { fontSize: 13, color: colors.textMuted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      backgroundColor: colors.surface, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center',
      shadowColor: '#14171F', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1,
    },
    chipText: { fontSize: 14, fontWeight: '500', color: colors.textPrimary },
    footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
    actions: { flexDirection: 'row', gap: 12 },
    button: { flex: 1, backgroundColor: SIGN.blue, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
    buttonDisabled: { backgroundColor: colors.textDisabled },
    buttonSecondary: { backgroundColor: 'transparent', borderWidth: 2, borderColor: SIGN.blue },
    buttonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  });
}
