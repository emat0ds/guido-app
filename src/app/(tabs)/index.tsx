import { ScrollView, View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { EXAM_TOTAL_QUESTIONS, EXAM_DURATION_MINUTES, EXAM_MAX_ERRORS } from '@/lib/exam';
import { useTheme } from '@/contexts/ThemeContext';
import { StreakBar } from '@/components/StreakBar';
import { DailyGoalCard } from '@/components/DailyGoalCard';
import { GuidoBubble } from '@/components/GuidoBubble';
import { SignCard, IconArrow } from '@/components/Sign';
import { MacroSign, macroBarColor } from '@/components/MacroSign';
import { MACROS } from '@/constants/macros';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useReviewQueue } from '@/hooks/useReviewQueue';
import { useDailyGoal } from '@/hooks/useDailyGoal';
import type { TabScreenProps } from './_layout';

function guidoMessage(name: string, progress: number, reviewCount: number): string {
  if (!name) return 'Ciao! Non so ancora come ti chiami: scrivilo nel Profilo, così ti chiamo per nome.';
  if (progress === 0) return `Iniziamo, ${name}! Parti da "La strada": è la base di tutto il resto.`;
  if (reviewCount > 0) return `Hai ${reviewCount} ${reviewCount === 1 ? 'domanda' : 'domande'} da ripassare. Prima sistemiamo quelle, poi andiamo avanti.`;
  return 'Ottimo ritmo. Scegli un argomento e continuiamo da dove eri rimasto.';
}

export default function HomeScreen({ refreshKey }: TabScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { progress, loading, loadProgress } = useUserProgress();
  const { errorCount: reviewCount } = useReviewQueue(refreshKey);
  const { count: dailyCount, goal: dailyGoal, completed: dailyCompleted, celebrated: dailyCelebrated, markCelebrated } = useDailyGoal(refreshKey);

  useEffect(() => {
    loadProgress();
  }, [refreshKey]);

  const totalProgress = progress?.totalProgress ?? 0;
  const currentStreak = progress?.currentStreak ?? 0;
  const userName = progress?.userName || '';

  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 18, fontWeight: '500', color: colors.textMuted }}>Caricamento...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const r = 25;
  const circ = 2 * Math.PI * r;
  const filled = (Math.min(Math.max(totalProgress, 0), 100) / 100) * circ;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.greeting} numberOfLines={1}>
            {userName ? `Ciao, ${userName}` : 'Ciao!'}
          </Text>
          <StreakBar streak={currentStreak} />
        </View>

        <GuidoBubble text={guidoMessage(userName, totalProgress, reviewCount)} />

        <SignCard tone="green" innerStyle={styles.progressInner}>
          <Svg width={56} height={56} viewBox="0 0 64 64">
            <Circle cx="32" cy="32" r={r} fill="none" stroke="#2E8F61" strokeWidth={9} />
            <Circle
              cx="32" cy="32" r={r} fill="none" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round"
              strokeDasharray={`${filled} ${circ}`} transform="rotate(-90 32 32)"
            />
          </Svg>
          <View style={{ gap: 2 }}>
            <Text style={styles.onSignDim}>Progresso totale</Text>
            <Text style={styles.progressNumber}>{totalProgress}%</Text>
          </View>
        </SignCard>

        <SignCard tone="blue" onPress={() => router.push('/esame' as any)} innerStyle={styles.examInner} accessibilityLabel="Esame simulato">
          <View style={styles.speedSign}>
            <Text style={styles.speedSignText}>{EXAM_TOTAL_QUESTIONS}</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.examTitle}>Esame simulato</Text>
            <Text style={styles.examSub}>{EXAM_TOTAL_QUESTIONS} domande · {EXAM_DURATION_MINUTES} minuti · {EXAM_MAX_ERRORS} errori max</Text>
          </View>
          <IconArrow color="#FFFFFF" />
        </SignCard>

        <View style={styles.row2}>
          {reviewCount > 0 && (
            <SignCard tone="yellow" onPress={() => router.push('/ripasso' as any)} style={{ flex: 1 }} innerStyle={styles.smallInner} accessibilityLabel="Ripassiamo">
              <Text style={styles.smallTitleDark}>Ripassiamo</Text>
              <Text style={styles.smallSubDark}>
                {reviewCount} {reviewCount === 1 ? 'domanda' : 'domande'}
              </Text>
            </SignCard>
          )}
          <SignCard tone="white" onPress={() => router.push('/lezione/random' as any)} style={{ flex: 1 }} innerStyle={styles.smallInner} accessibilityLabel="Quiz casuali">
            <Text style={styles.smallTitleDark}>Quiz casuali</Text>
            <Text style={styles.smallSubMuted}>10 a sorpresa</Text>
          </SignCard>
        </View>

        <DailyGoalCard
          count={dailyCount}
          goal={dailyGoal}
          completed={dailyCompleted}
          celebrated={dailyCelebrated}
          onCelebrationDone={markCelebrated}
        />

        <Text style={styles.sectionLabel}>ARGOMENTI</Text>

        {MACROS.map((macro) => {
          const mp = progress?.macroProgress[macro.id];
          const answered = (mp?.correctAnswers ?? 0) + (mp?.wrongAnswers ?? 0);
          const pct = macro.totalQuestions > 0 ? Math.min(100, (answered / macro.totalQuestions) * 100) : 0;
          return (
            <TouchableOpacity
              key={macro.id}
              style={styles.macroRow}
              activeOpacity={0.75}
              onPress={() => router.push(`/lezione/${macro.id}` as any)}
              accessibilityRole="button"
              accessibilityLabel={`${macro.title}, ${answered} su ${macro.totalQuestions} domande`}
            >
              <MacroSign id={macro.id} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.macroTitle}>{macro.title}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: macroBarColor(macro.id) }]} />
                </View>
              </View>
              <Text style={styles.macroCount}>
                {answered}/{macro.totalQuestions}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.bg },
    scrollView: { flex: 1 },
    contentContainer: { paddingHorizontal: 20, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: 14 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    greeting: { flex: 1, fontFamily: DISPLAY_FONT, fontSize: 32, color: colors.textPrimary, lineHeight: 38 },
    progressInner: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
    onSignDim: { fontSize: 13, color: '#D5EDE0' },
    progressNumber: { fontFamily: DISPLAY_FONT, fontSize: 30, color: '#FFFFFF', lineHeight: 34 },
    examInner: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    speedSign: {
      width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFFFFF', borderWidth: 7, borderColor: SIGN.red,
      alignItems: 'center', justifyContent: 'center',
    },
    speedSignText: { fontFamily: DISPLAY_FONT, fontSize: 21, color: SIGN.ink, lineHeight: 26 },
    examTitle: { fontFamily: DISPLAY_FONT, fontSize: 20, color: '#FFFFFF', lineHeight: 24 },
    examSub: { fontSize: 13, color: '#DCE6FA', lineHeight: 18 },
    row2: { flexDirection: 'row', gap: 12 },
    smallInner: { paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
    smallTitleDark: { fontSize: 15, fontWeight: '700', color: SIGN.ink },
    smallSubDark: { fontSize: 13, fontWeight: '500', color: SIGN.ink },
    smallSubMuted: { fontSize: 13, color: '#4A5261' },
    sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, marginTop: 4 },
    macroRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface,
      borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14,
    },
    macroTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    barTrack: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
    barFill: { height: 6, borderRadius: 3 },
    macroCount: { fontSize: 13, color: colors.textMuted },
  });
}
