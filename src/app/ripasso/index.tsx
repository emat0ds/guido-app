import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { spacing, typography, type AppColors } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { QuestionCard } from '@/components/QuestionCard';
import { AnswerButton } from '@/components/AnswerButton';
import { GuidoBubble } from '@/components/GuidoBubble';
import { QuestionImage } from '@/components/QuestionImage';
import { saveQuestionState, addMasteredQuestion, recordStudyDate } from '@/lib/storage';
import { MACROS } from '@/constants/macros';
import { isPremium, ensureFreeGuidoRequests, getGuidoRequests, consumeGuidoRequest, grantGuidoRequests, purchaseGuidoRequests, purchasePremium, fetchPrices, PREMIUM_PRODUCT_ID, GUIDO_PRODUCT_ID, type PurchaseResult } from '@/lib/iap';
import { updateQuestionState } from '@/lib/progress';
import { useReviewQueue } from '@/hooks/useReviewQueue';

const REPORT_EMAIL = 'ematods@gmail.com';
const GUIDO_API_URL = 'https://guido-app-production.up.railway.app';

function buildReportUrl(id: number, question: string, explanation: string | undefined): string {
  const subject = encodeURIComponent(`Segnalazione domanda ${id}`);
  const body = encodeURIComponent(`Domanda: ${question}\nSpiegazione: ${explanation || ''}\nProblema: `);
  return `mailto:${REPORT_EMAIL}?subject=${subject}&body=${body}`;
}

function formatGuido(explanation: string | undefined, isCorrect: boolean): string {
  const cleaned = (explanation || '')
    .replace(/^(vero|falso|esatto|corretto|attenzione|sbagliato)[.\s,:!]+/i, '')
    .trim();
  const prefix = isCorrect ? 'Esatto.' : 'Attenzione.';
  // Dopo aver tolto "Vero,"/"Falso," la frase deve ripartire con la maiuscola.
  const sentence = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : '';
  return sentence ? `${prefix} ${sentence}` : prefix;
}

// Perché questa domanda è nel ripasso, detto in italiano: i numeri da soli non dicono niente.
// Una domanda sparisce dai ripassi dopo 3 risposte giuste (vedi updateQuestionState).
// Il server ora toglie il markdown, ma le risposte possono arrivare da versioni vecchie: ripuliamo anche qui.
function senzaMarkdown(t: string): string {
  return String(t ?? '')
    .replace(/\*\*(.+?)\*\*/gs, '$1')
    .replace(/__(.+?)__/gs, '$1')
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|[.,;:!?)]|$)/gs, '$1$2')
    .replace(/^\s*#{1,6}\s*/gm, '')
    .trim();
}

function whyHere(state: { timesCorrect: number; timesWrong: number }): string {
  const left = Math.max(0, 3 - state.timesCorrect);
  if (left === 0) return 'La sai: \u00e8 l\u2019ultima volta che te la proponiamo.';
  const giuste = left === 1 ? 'Ancora una risposta giusta' : `Ancora ${left} risposte giuste`;
  if (state.timesWrong > 0) {
    const volte = state.timesWrong === 1 ? 'una volta' : `${state.timesWrong} volte`;
    return `L\u2019hai sbagliata ${volte}. ${giuste} e non te la riproponiamo pi\u00f9.`;
  }
  return `Non l\u2019hai mai sbagliata: torna ogni tanto per non dimenticarla. ${giuste} e sparisce dai ripassi.`;
}

function showPurchaseProblem(result: PurchaseResult) {
  if (result.pending) {
    Alert.alert('Acquisto in attesa', 'L’acquisto deve essere approvato (per esempio da un genitore). Appena approvato lo trovi nell’app.');
  } else if (result.error) {
    Alert.alert('Acquisto non riuscito', result.error);
  }
}

export default function RipassoScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const router = useRouter();
  const { reviewQueue, loading, totalDue, refreshQueue } = useReviewQueue();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<boolean | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [guidoText, setGuidoText] = useState<string | null>(null);
  const [loadingGuido, setLoadingGuido] = useState(false);
  const [guidoRequests, setGuidoRequests] = useState<number>(0);
  const [hasPremium, setHasPremium] = useState<boolean>(false);
  const [showGuidoModal, setShowGuidoModal] = useState<'upsell_premium' | 'upsell_refill' | null>(null);
  const [purchasingGuido, setPurchasingGuido] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const wantScroll = useRef(false);
  const [prices, setPrices] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      await ensureFreeGuidoRequests();
      const [premium, requests] = await Promise.all([isPremium(), getGuidoRequests()]);
      setHasPremium(premium);
      setGuidoRequests(requests);
      setPrices(await fetchPrices());
    })();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.purple} />
          <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.lg }]}>
            Caricamento...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (reviewQueue.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={[typography.h1, { color: colors.success, marginBottom: spacing.lg }]}>
            ✓
          </Text>
          <Text style={[typography.h2, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
            Niente da ripassare
          </Text>
          <Text style={[typography.body, { color: colors.textMuted, marginBottom: spacing.xl }]}>
            Non hai domande sbagliate da recuperare. Continua con le lezioni o fai un esame simulato.
          </Text>
          <TouchableOpacity style={styles.nextButton} onPress={() => router.back()}>
            <Text style={styles.nextButtonText}>Torna alla home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const current = reviewQueue[currentIndex];
  if (!current) return null;

  const isCorrect = selectedAnswer === current.question.answer;

  const handleAnswer = async (answerValue: boolean) => {
    console.log('question.answer:', current.question.answer, typeof current.question.answer, '| selected:', answerValue, typeof answerValue);

    await recordStudyDate();

    const isAnswerCorrect = answerValue === current.question.answer;
    setSelectedAnswer(answerValue);
    setAnswered(true);
    // Porta la spiegazione sotto gli occhi: la schermata cresce dopo la risposta, quindi si scorre
    // quando l'altezza cambia davvero, non a tempo.
    wantScroll.current = true;
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 350);

    if (isAnswerCorrect) setCorrectCount((prev) => prev + 1);

    const newState = updateQuestionState(current.state, isAnswerCorrect);
    if (newState.mastered) await addMasteredQuestion(current.question.id);
    await saveQuestionState(current.question.macro_area, current.question.id, newState);
  };

  const askGuido = async () => {
    if (!current || loadingGuido) return;

    // Domande finite: chi non è premium vede il Premium, chi lo è la ricarica.
    // (Le prime domande sono gratis per tutti, vedi ensureFreeGuidoRequests.)
    if (guidoRequests <= 0) {
      setShowGuidoModal(hasPremium ? 'upsell_refill' : 'upsell_premium');
      return;
    }

    setLoadingGuido(true);
    const consumed = await consumeGuidoRequest();
    if (!consumed) {
      setShowGuidoModal(hasPremium ? 'upsell_refill' : 'upsell_premium');
      setLoadingGuido(false);
      return;
    }
    setGuidoRequests((prev) => prev - 1);

    try {
      const res = await fetch(`${GUIDO_API_URL}/ask-guido`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: current.question.question,
          explanation: current.question.explanation,
          isCorrect,
        }),
      });
      const data = await res.json();
      // Il server risponde con { reply }; { response } resta per le versioni vecchie.
      const text = data?.reply ?? data?.response;
      if (!res.ok || !text) throw new Error('risposta vuota');
      setGuidoText(senzaMarkdown(text));
    } catch {
      // Se Guido non risponde, la domanda non si perde: la restituiamo.
      await grantGuidoRequests(1);
      setGuidoRequests((prev) => prev + 1);
      setGuidoText('Non riesco a rispondere in questo momento. Riprova più tardi: la domanda non ti è stata scalata.');
    } finally {
      setLoadingGuido(false);
    }
  };

  const handleBuyPremium = async () => {
    setPurchasingGuido(true);
    const result = await purchasePremium();
    setPurchasingGuido(false);
    if (result.success) {
      setHasPremium(true);
      setGuidoRequests(await getGuidoRequests());
      setShowGuidoModal(null);
    } else {
      showPurchaseProblem(result);
    }
  };

  const handleBuyRefill = async () => {
    setPurchasingGuido(true);
    const result = await purchaseGuidoRequests();
    setPurchasingGuido(false);
    if (result.success) {
      setGuidoRequests(await getGuidoRequests());
      setShowGuidoModal(null);
    } else {
      showPurchaseProblem(result);
    }
  };

  const handleNext = async () => {
    if (currentIndex < reviewQueue.length - 1) {
      // Domanda nuova: si torna in cima e si spegne lo scorrimento automatico.
      wantScroll.current = false;
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setAnswered(false);
      setGuidoText(null);
      setCompletedCount((prev) => prev + 1);
    } else {
      setCompletedCount((prev) => prev + 1);
      await refreshQueue();
      router.back();
    }
  };

  const progress = ((completedCount + (answered ? 1 : 0)) / reviewQueue.length) * 100;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Torna</Text>
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={[typography.small, { color: colors.textMuted, textAlign: 'right' }]}>
          {completedCount + (answered ? 1 : 0)} / {reviewQueue.length}
        </Text>
      </View>

      {/* Guido upsell modals */}
      <Modal visible={showGuidoModal !== null} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {showGuidoModal === 'upsell_premium' ? (
              <>
                <Text style={styles.modalTitle}>Chiedi a Guido</Text>
                <Text style={styles.modalBody}>
                  Hai usato le tue domande gratis a Guido.{'\n\n'}
                  Con <Text style={{ fontWeight: '700' }}>Guido Premium</Text> hai:{'\n'}
                  • Esami illimitati{'\n'}
                  • 50 domande a Guido incluse
                </Text>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleBuyPremium}
                  disabled={purchasingGuido}
                >
                  {purchasingGuido ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Acquista Premium{prices[PREMIUM_PRODUCT_ID] ? ` — ${prices[PREMIUM_PRODUCT_ID]}` : ''}</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowGuidoModal(null)}>
                  <Text style={styles.modalCancel}>Non ora</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>Richieste esaurite</Text>
                <Text style={styles.modalBody}>
                  Hai usato tutte le tue domande a Guido.{'\n\n'}
                  Ricarica <Text style={{ fontWeight: '700' }}>200 domande</Text> per continuare a ricevere spiegazioni AI.
                </Text>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleBuyRefill}
                  disabled={purchasingGuido}
                >
                  {purchasingGuido ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonText}>Ricarica 200 domande{prices[GUIDO_PRODUCT_ID] ? ` — ${prices[GUIDO_PRODUCT_ID]}` : ''}</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowGuidoModal(null)}>
                  <Text style={styles.modalCancel}>Non ora</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        onContentSizeChange={() => { if (wantScroll.current) scrollViewRef.current?.scrollToEnd({ animated: true }); }}
      >
        <View style={styles.metaCard}>
          <Text style={[typography.small, { color: colors.textMuted }]}>
            {current.state.timesWrong > 0 ? 'Da recuperare' : 'Ripasso'}
          </Text>
          <Text style={[typography.h3]}>
            {MACROS.find((m) => m.id === current.question.macro_area)?.title ?? 'Ripasso'}
          </Text>
          <Text style={[typography.small, { color: colors.textMuted, marginTop: spacing.sm }]}>
            {whyHere(current.state)}
          </Text>
        </View>

        <QuestionCard question={current.question.question} type="boolean">
          {current.question.imagePath && <QuestionImage imagePath={current.question.imagePath} />}
          <View style={styles.answerRow}>
            <AnswerButton
              label="Vero"
              isCorrect={answered && current.question.answer === true}
              isWrong={answered && selectedAnswer === true && !isCorrect}
              disabled={answered}
              onPress={() => !answered && handleAnswer(true)}
              containerStyle={styles.answerFlex}
            />
            <AnswerButton
              label="Falso"
              isCorrect={answered && current.question.answer === false}
              isWrong={answered && selectedAnswer === false && !isCorrect}
              disabled={answered}
              onPress={() => !answered && handleAnswer(false)}
              containerStyle={styles.answerFlex}
            />
          </View>
        </QuestionCard>

        {answered && (
          <>
            <GuidoBubble
              text={guidoText || formatGuido(current.question.explanation, isCorrect)}
              variant={isCorrect ? 'success' : 'error'}
            />
            {!guidoText && (
              <TouchableOpacity
                style={styles.guidoButton}
                onPress={askGuido}
                disabled={loadingGuido}
              >
                {loadingGuido ? (
                  <ActivityIndicator size="small" color="#0A4DA2" />
                ) : (
                  <Text style={styles.guidoButtonText}>
                    Chiedi a Guido{guidoRequests > 0 ? ` (${guidoRequests})` : ''}
                  </Text>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => Linking.openURL(buildReportUrl(current.question.id, current.question.question, current.question.explanation))}
            >
              <Text style={styles.reportLink}>Segnala un problema</Text>
            </TouchableOpacity>
          </>
        )}

        {answered && (
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>
              {currentIndex === reviewQueue.length - 1
                ? `Completa ripasso (${correctCount}/${reviewQueue.length})`
                : 'Prossima'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function getStyles(colors: AppColors) { return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { color: colors.purple, fontSize: 14, fontWeight: '500', marginBottom: spacing.md },
  progressBar: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  progressFill: { height: '100%', backgroundColor: colors.purple },
  scrollView: { flex: 1 },
  contentContainer: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.lg },
  metaCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.lg,
  },
  answerRow: { flexDirection: 'row', gap: 12, marginTop: spacing.md },
  answerFlex: { flex: 1 },
  nextButton: {
    backgroundColor: colors.purple,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  nextButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  guidoButton: {
    borderWidth: 1,
    borderColor: '#0A4DA244',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    marginTop: -spacing.sm,
  },
  guidoButtonText: {
    fontSize: 12,
    color: '#0A4DA2',
    fontWeight: '500',
  },
  reportLink: {
    fontSize: 11,
    color: colors.textDim,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: -spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    width: '100%',
    gap: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 22,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: colors.purple,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalCancel: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
}); }
