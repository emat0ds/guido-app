import { ScrollView, View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { SignCard } from '@/components/Sign';
import { MacroSign, macroBarColor } from '@/components/MacroSign';
import { useTheme } from '@/contexts/ThemeContext';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useReviewQueue } from '@/hooks/useReviewQueue';
import { getMacroDetailStats, MacroDetailStats } from '@/lib/storage';
import { getAllQuestions } from '@/lib/questions';
import { getRecentDailyStats, getRecentExamResults } from '@/lib/analytics';
import { GuidoBubble } from '@/components/GuidoBubble';
import { BadgesSection } from '@/components/BadgesSection';
import { generateGuidoSummary } from '@/lib/guidoSummary';
import { MACROS } from '@/constants/macros';
import type { TabScreenProps } from './_layout';

// Tutte le domande ministeriali (somma delle macro-aree, circa 7.100).
const TOTAL_QUESTIONS = MACROS.reduce((sum, m) => sum + m.totalQuestions, 0);

// Percentuale "onesta" ma mai ferma a 0: appena si risponde a qualcosa si parte da 1%.
function pctAtLeastOne(part: number, total: number): number {
  if (part <= 0 || total <= 0) return 0;
  return Math.max(1, Math.round(Math.min(part / total, 1) * 100));
}

function calcReadiness(
  totalAnswered: number,
  globalAccuracy: number,
  streak: number,
  masteredCount: number
): number {
  if (totalAnswered <= 0) return 0;
  const coverage = Math.min((totalAnswered / TOTAL_QUESTIONS) * 100, 100);
  const mastery = Math.min((masteredCount / TOTAL_QUESTIONS) * 100, 100);
  const consistency = Math.min(streak * 5, 100);
  // L'accuratezza conta davvero solo dopo un numero sufficiente di risposte:
  // con 5 risposte giuste su 5 non si è "pronti al 35%".
  const confidence = Math.min(1, totalAnswered / 300);
  const score = coverage * 0.35 + globalAccuracy * 0.35 * confidence + mastery * 0.2 + consistency * 0.1 * confidence;
  return Math.max(1, Math.round(score));
}

function readinessLabel(score: number): { label: string; color: string } {
  if (score >= 85) return { label: "Pronto per l'esame", color: SIGN.green };
  if (score >= 70) return { label: 'Quasi pronto', color: SIGN.green };
  if (score >= 50) return { label: 'Buona strada', color: SIGN.green };
  return { label: 'Continua a studiare', color: SIGN.green };
}

export default function ProgressiScreen({ refreshKey }: TabScreenProps) {
  const router = useRouter();
  const { colors } = useTheme();
  const { progress, loading, loadProgress } = useUserProgress();
  const { errorCount: reviewCount } = useReviewQueue(refreshKey);
  const [macroStats, setMacroStats] = useState<Record<string, MacroDetailStats>>({});
  const [weekData, setWeekData] = useState<Array<{
    short: string; isToday: boolean;
    questions: number; accuracy: number; minutes: number;
  }>>([]);
  const [weekVsLastWeek, setWeekVsLastWeek] = useState<{ thisWeek: number; lastWeek: number }>({ thisWeek: 0, lastWeek: 0 });
  const [guidoText, setGuidoText] = useState<string>('');
  const [statsLoading, setStatsLoading] = useState(true);
  // Testo delle domande più difficili: "Domanda #2249" non diceva niente.
  const [questionTexts, setQuestionTexts] = useState<Record<number, string>>({});

  useEffect(() => {
    loadProgress();
    loadDetailedStats();
  }, [refreshKey]);

  const loadDetailedStats = useCallback(async () => {
    setStatsLoading(true);
    const [macroResults, recent14, examResults] = await Promise.all([
      Promise.all(MACROS.map((m) => getMacroDetailStats(m.id))),
      getRecentDailyStats(14),
      getRecentExamResults(1),
    ]);

    const map: Record<string, MacroDetailStats> = {};
    macroResults.forEach((s) => { map[s.macroId] = s; });
    setMacroStats(map);

    const hardIds = macroResults.flatMap((s) => (s.hardestQuestions ?? []).map((q) => q.id));
    if (hardIds.length > 0) {
      const all = await getAllQuestions();
      const texts: Record<number, string> = {};
      for (const q of all) if (hardIds.includes(q.id)) texts[q.id] = q.question;
      setQuestionTexts(texts);
    }

    // Ultimi 7 giorni (indice 0 = 6 giorni fa, indice 6 = oggi)
    const days = Object.entries(recent14)
      .map(([dateStr, stats]) => {
        const d = new Date(dateStr);
        const short = ['D', 'L', 'M', 'M', 'G', 'V', 'S'][d.getDay()];
        const isToday = dateStr === new Date().toDateString();
        const acc = stats.questionsAnswered > 0
          ? Math.round((stats.correctCount / stats.questionsAnswered) * 100)
          : 0;
        return { day: dateStr, short, isToday, questions: stats.questionsAnswered, accuracy: acc, minutes: stats.minutesStudied ?? 0 };
      })
      .sort((a, b) => new Date(a.day).getTime() - new Date(b.day).getTime());

    setWeekData(days.slice(-7));

    // Confronto settimane
    const thisWeekTotal = days.slice(-7).reduce((sum, d) => sum + d.questions, 0);
    const lastWeekTotal = days.slice(0, 7).reduce((sum, d) => sum + d.questions, 0);
    setWeekVsLastWeek({ thisWeek: thisWeekTotal, lastWeek: lastWeekTotal });

    setStatsLoading(false);
  }, []);

  const styles = useMemo(() => makeStyles(colors), [colors]);

  const totalAnswered = useMemo(
    () => Object.values(macroStats).reduce((sum, s) => sum + s.answeredCount, 0),
    [macroStats]
  );
  const totalCorrect = useMemo(
    () => Object.values(macroStats).reduce((sum, s) => sum + s.correctCount, 0),
    [macroStats]
  );
  const totalRecovery = useMemo(
    () => Object.values(macroStats).reduce((sum, s) => sum + s.recoveryCount, 0),
    [macroStats]
  );
  // Accuratezza = risposte giuste su tutti i tentativi (non "domande azzeccate almeno una volta").
  const totalAttempts = Object.values(macroStats).reduce((sum, s) => sum + (s.totalAttempts ?? 0), 0);
  const correctAttempts = Object.values(macroStats).reduce((sum, s) => sum + (s.correctAttempts ?? 0), 0);
  const globalAccuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

  // Aggiorna il testo di Guido quando anche streak e masteredCount sono disponibili
  useEffect(() => {
    if (statsLoading || !progress || Object.keys(macroStats).length === 0) return;
    const totAnswered = Object.values(macroStats).reduce((s, m) => s + m.answeredCount, 0);
    const totAtt = Object.values(macroStats).reduce((s, m) => s + (m.totalAttempts ?? 0), 0);
    const totAttOk = Object.values(macroStats).reduce((s, m) => s + (m.correctAttempts ?? 0), 0);
    const gAccuracy = totAtt > 0 ? Math.round((totAttOk / totAtt) * 100) : 0;
    const avgQ = weekVsLastWeek.thisWeek / 7;
    const avgMin = weekData.reduce((s, d) => s + (d.minutes || 0), 0) / 7;

    const eligible = Object.values(macroStats).filter((m) => m.answeredCount >= 10);
    const strongest = eligible.length > 0 ? eligible.reduce((b, m) => m.accuracy > b.accuracy ? m : b) : null;
    const weakest = eligible.length > 0 ? eligible.reduce((w, m) => m.accuracy < w.accuracy ? m : w) : null;
    const readiness = calcReadiness(totAnswered, gAccuracy, progress.currentStreak, progress.masteredCount);

    setGuidoText(generateGuidoSummary({
      globalAccuracy: gAccuracy,
      totalAnswered: totAnswered,
      masteredCount: progress.masteredCount,
      streak: progress.currentStreak,
      weeklyAvgMinutes: avgMin,
      weeklyAvgQuestions: avgQ,
      strongestMacroTitle: strongest ? MACROS.find((m) => m.id === strongest.macroId)?.title : undefined,
      weakestMacroTitle: weakest ? MACROS.find((m) => m.id === weakest.macroId)?.title : undefined,
      readinessScore: readiness,
    }));
  }, [statsLoading, progress, macroStats, weekVsLastWeek, weekData]);

  const weakestMacro = useMemo(() => {
    const eligible = MACROS.filter((m) => (macroStats[m.id]?.answeredCount ?? 0) >= 10);
    if (eligible.length === 0) return null;
    return eligible.reduce((worst, m) =>
      (macroStats[m.id]?.accuracy ?? 100) < (macroStats[worst.id]?.accuracy ?? 100) ? m : worst
    );
  }, [macroStats]);

  const streak = progress?.currentStreak ?? 0;
  const masteredCount = progress?.masteredCount ?? 0;
  const totalStudyDays = progress?.totalStudyDays ?? 0;
  const totalMinutesWeek = weekData.reduce((sum, d) => {
    // minutesStudied not directly in weekData, but we used questions as proxy
    return sum;
  }, 0);

  const maxQuestions = Math.max(...weekData.map((d) => d.questions), 1);
  const readinessScore = calcReadiness(totalAnswered, globalAccuracy, streak, masteredCount);
  const { label: readinessLabelText, color: readinessColor } = readinessLabel(readinessScore);

  const weekDelta = weekVsLastWeek.thisWeek - weekVsLastWeek.lastWeek;

  if (loading || statsLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 20, fontWeight: '500', color: colors.textSecondary }}>
            Caricamento...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const accColor = (acc: number, answered: number) =>
    answered === 0 ? colors.textMuted : acc >= 80 ? SIGN.green : acc >= 60 ? colors.textPrimary : SIGN.red;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>Progressi</Text>

        {guidoText ? <GuidoBubble key={guidoText} text={guidoText} /> : null}

        <SignCard tone="green" innerStyle={{ gap: 10 }}>
          <View style={styles.readinessRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.onGreenLabel}>PRONTEZZA ESAME</Text>
              <Text style={styles.readinessLabelText}>{readinessLabelText}</Text>
            </View>
            <Text style={styles.readinessScore}>{readinessScore}%</Text>
          </View>
          <View style={styles.greenTrack}>
            <View style={[styles.greenFill, { width: `${readinessScore}%` }]} />
          </View>
          <Text style={styles.onGreenSmall}>
            Copertura {pctAtLeastOne(totalAnswered, TOTAL_QUESTIONS)}% · Accuratezza {globalAccuracy}% · Dominate {pctAtLeastOne(masteredCount, TOTAL_QUESTIONS)}%
          </Text>
        </SignCard>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: SIGN.blue }]}>{totalAnswered}</Text>
            <Text style={styles.statLabel}>Domande viste</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: SIGN.green }]}>{globalAccuracy}%</Text>
            <Text style={styles.statLabel}>Risposte giuste</Text>
          </View>
        </View>
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: SIGN.yellow }]}
            activeOpacity={0.8}
            disabled={reviewCount === 0}
            onPress={() => router.push('/ripasso' as any)}
            accessibilityRole="button"
            accessibilityLabel={`${reviewCount} domande da ripassare`}
          >
            <Text style={[styles.statNumber, { color: SIGN.ink }]}>{reviewCount}</Text>
            <Text style={[styles.statLabel, { color: SIGN.ink, fontWeight: '500' }]}>Da ripassare{reviewCount > 0 ? ' →' : ''}</Text>
          </TouchableOpacity>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{totalStudyDays}</Text>
            <Text style={styles.statLabel}>Giorni di studio</Text>
          </View>
        </View>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{masteredCount}</Text>
            <Text style={styles.statLabel}>Dominate</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, totalRecovery > 0 && { color: SIGN.green }]}>{totalRecovery}</Text>
            <Text style={styles.statLabel}>In ripresa ↑</Text>
          </View>
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.sectionLabel}>ULTIMI 7 GIORNI · DOMANDE</Text>
          <View style={styles.chartBars}>
            {weekData.map((d, i) => {
              const heightPct = d.questions > 0 ? d.questions / maxQuestions : 0;
              return (
                <View key={i} style={styles.chartBarCol}>
                  <Text style={styles.chartBarValue}>{d.questions > 0 ? d.questions : ''}</Text>
                  <View style={styles.chartBarTrack}>
                    <View
                      style={[
                        styles.chartBarFill,
                        {
                          height: `${Math.max(heightPct * 100, d.questions > 0 ? 6 : 4)}%`,
                          backgroundColor: d.questions === 0 ? colors.border : d.isToday ? SIGN.yellow : SIGN.blue,
                        },
                        d.isToday && d.questions > 0 && { borderWidth: 1.5, borderBottomWidth: 0, borderColor: SIGN.ink },
                      ]}
                    />
                  </View>
                  <Text style={[styles.chartBarLabel, d.isToday && { color: colors.textPrimary, fontWeight: '700' }]}>
                    {d.isToday ? 'Oggi' : d.short}
                  </Text>
                </View>
              );
            })}
          </View>
          {weekVsLastWeek.lastWeek > 0 && (
            <View style={[styles.weekCompare, { borderTopColor: colors.border }]}>
              <Text style={styles.weekCompareText}>
                Questa settimana: <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{weekVsLastWeek.thisWeek}</Text> domande
              </Text>
              <Text style={[styles.weekCompareDelta, { color: weekDelta >= 0 ? SIGN.green : SIGN.red }]}>
                {weekDelta >= 0 ? '+' : ''}{weekDelta} vs settimana scorsa
              </Text>
            </View>
          )}
        </View>

        {weakestMacro && (
          <SignCard
            tone="white"
            innerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            onPress={() => router.push(`/lezione/${weakestMacro.id}` as any)}
            accessibilityLabel={`Area da rafforzare: ${weakestMacro.title}`}
          >
            <MacroSign id={weakestMacro.id} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.sectionLabel}>AREA DA RAFFORZARE</Text>
              <Text style={styles.focusTitle}>{weakestMacro.title}</Text>
              <Text style={styles.focusSub}>{macroStats[weakestMacro.id]?.accuracy ?? 0}% di risposte giuste · tocca per allenarti</Text>
            </View>
          </SignCard>
        )}

        <Text style={styles.sectionLabel}>DETTAGLIO PER ARGOMENTO</Text>
        {MACROS.map((macro) => {
          const st = macroStats[macro.id];
          if (!st) return null;
          const pct = macro.totalQuestions > 0 ? Math.round((st.answeredCount / macro.totalQuestions) * 100) : 0;
          return (
            <TouchableOpacity key={macro.id} style={styles.macroCard} activeOpacity={0.75} onPress={() => router.push(`/lezione/${macro.id}` as any)} accessibilityRole="button" accessibilityLabel={`${macro.title}: allenati su questo argomento`}>
              <MacroSign id={macro.id} size={34} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={styles.macroHeader}>
                  <Text style={styles.macroTitle}>{macro.title}</Text>
                  {st.answeredCount > 0 && (
                    <Text style={[styles.macroAccuracy, { color: accColor(st.accuracy, st.answeredCount) }]}>{st.accuracy}%</Text>
                  )}
                </View>
                <View style={styles.progressBarContainer}>
                  <View style={[styles.progressBar, { width: `${pct}%`, backgroundColor: macroBarColor(macro.id) }]} />
                </View>
                <Text style={styles.macroCount}>
                  {st.answeredCount} / {macro.totalQuestions} viste
                  {st.masteredCount > 0 ? ` · ${st.masteredCount} dominate` : ''}
                  {st.recoveryCount > 0 ? ` · ${st.recoveryCount} in ripresa` : ''}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: SIGN.blue }}>Allenati su questo argomento →</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {(() => {
          const hard = MACROS.flatMap((m) =>
            (macroStats[m.id]?.hardestQuestions ?? []).map((q) => ({ ...q, macroId: m.id, macroTitle: m.title }))
          )
            .sort((a, b) => b.timesWrong - a.timesWrong)
            .slice(0, 5);
          if (hard.length === 0) return null;
          return (
            <>
              <Text style={styles.sectionLabel}>DOMANDE PIÙ DIFFICILI</Text>
              {hard.map((q) => (
                <TouchableOpacity
                  key={q.id}
                  style={styles.hardCard}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/lezione/${q.macroId}?only=${q.id}` as any)}
                  accessibilityRole="button"
                  accessibilityLabel={`Rifai questa domanda di ${q.macroTitle}`}
                >
                  <MacroSign id={q.macroId} size={28} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hardMacro}>{q.macroTitle}</Text>
                    <Text style={styles.hardId} numberOfLines={2}>
                      {questionTexts[q.id] ?? `Domanda #${q.id}`}
                    </Text>
                    <Text style={styles.hardRetry}>Rifalla →</Text>
                  </View>
                  <Text style={[styles.hardStat, { color: SIGN.red }]}>{q.timesWrong} ✗</Text>
                  {q.timesCorrect > 0 && <Text style={[styles.hardStat, { color: SIGN.green }]}>{q.timesCorrect} ✓</Text>}
                </TouchableOpacity>
              ))}
            </>
          );
        })()}

        <BadgesSection refreshKey={refreshKey} />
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
    title: { fontFamily: DISPLAY_FONT, fontSize: 32, color: colors.textPrimary, lineHeight: 38 },
    sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8 },
    readinessRow: { flexDirection: 'row', alignItems: 'flex-end' },
    onGreenLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, color: '#D5EDE0' },
    readinessLabelText: { fontFamily: DISPLAY_FONT, fontSize: 22, color: '#FFFFFF', lineHeight: 26 },
    readinessScore: { fontFamily: DISPLAY_FONT, fontSize: 44, color: '#FFFFFF', lineHeight: 48 },
    greenTrack: { height: 10, backgroundColor: '#2E8F61', borderRadius: 5, overflow: 'hidden' },
    greenFill: { height: 10, backgroundColor: '#FFFFFF', borderRadius: 5 },
    onGreenSmall: { fontSize: 13, color: '#D5EDE0' },
    statsGrid: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: 2 },
    statNumber: { fontFamily: DISPLAY_FONT, fontSize: 28, color: colors.textPrimary, lineHeight: 32 },
    statLabel: { fontSize: 13, color: colors.textMuted },
    chartCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 10 },
    chartBars: { flexDirection: 'row', gap: 8, height: 110, alignItems: 'flex-end' },
    chartBarCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
    chartBarValue: { fontSize: 11, color: colors.textMuted },
    chartBarTrack: { width: '100%', height: 70, justifyContent: 'flex-end' },
    chartBarFill: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
    chartBarLabel: { fontSize: 12, color: colors.textMuted },
    weekCompare: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
    weekCompareText: { fontSize: 13, color: colors.textMuted },
    weekCompareDelta: { fontSize: 13, fontWeight: '600' },
    focusTitle: { fontFamily: DISPLAY_FONT, fontSize: 19, color: colors.textPrimary, lineHeight: 23 },
    focusSub: { fontSize: 13, color: colors.textMuted },
    macroCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 12 },
    macroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    macroTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, flexShrink: 1 },
    macroAccuracy: { fontSize: 14, fontWeight: '700' },
    progressBarContainer: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
    progressBar: { height: 6, borderRadius: 3 },
    macroCount: { fontSize: 12, color: colors.textMuted },
    hardCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 12 },
    hardMacro: { fontSize: 12, color: colors.textMuted },
    hardId: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, lineHeight: 19 },
    hardRetry: { fontSize: 13, fontWeight: '700', color: SIGN.blue, marginTop: 3 },
    hardStat: { fontSize: 14, fontWeight: '700' },
  });
}
