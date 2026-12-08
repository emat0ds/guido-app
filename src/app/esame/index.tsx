import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { spacing, DISPLAY_FONT } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { buildExamSession, EXAM_TOTAL_QUESTIONS, EXAM_DURATION_MINUTES, EXAM_MAX_ERRORS } from '@/lib/exam';
import { saveExamSession } from '@/lib/storage';
import {
  isPremium,
  getExamCount,
  purchasePremium,
  restorePurchases,
  fetchProductPrice,
} from '@/lib/iap';

export default function EsameScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [premium, setPremiumState] = useState(false);
  const [examCount, setExamCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [starting, setStarting] = useState(false);
  const [productPrice, setProductPrice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      const [p, c, price] = await Promise.all([isPremium(), getExamCount(), fetchProductPrice()]);
      if (active) {
        setPremiumState(p);
        setExamCount(c);
        setProductPrice(price);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const canStartFree = examCount === 0;
  const canStart = premium || canStartFree;

  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    try {
      const questions = await buildExamSession();
      await saveExamSession({
        questions,
        answers: new Array(questions.length).fill(null),
        startedAt: Date.now(),
      });
      router.push('/esame/sessione' as any);
    } catch (e) {
      Alert.alert('Errore', 'Impossibile caricare le domande. Riprova.');
    } finally {
      setStarting(false);
    }
  };

  const handlePurchase = async () => {
    if (purchasing) return;
    setPurchasing(true);
    try {
      const result = await purchasePremium();
      if (result.success) {
        setPremiumState(true);
        Alert.alert('Acquisto completato', 'Hai sbloccato gli esami simulati illimitati.');
      } else if (result.pending) {
        Alert.alert('Acquisto in attesa', 'L’acquisto deve essere approvato (per esempio da un genitore). Appena approvato lo trovi nell’app.');
      } else if (result.error) {
        Alert.alert('Acquisto non riuscito', result.error);
      }
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const result = await restorePurchases();
      if (result.hasPremium) {
        setPremiumState(true);
        Alert.alert('Ripristino completato', 'Il tuo accesso premium è stato ripristinato.');
      } else if (result.success) {
        Alert.alert('Nessun acquisto trovato', 'Non abbiamo trovato acquisti precedenti associati al tuo account.');
      } else {
        Alert.alert('Errore', result.error || 'Errore nel ripristino degli acquisti.');
      }
    } finally {
      setRestoring(false);
    }
  };

  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.purple} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.backLink}>← Indietro</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Esame simulato</Text>
        <Text style={styles.subtitle}>
          Allenati come se fossi alla motorizzazione.
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{EXAM_TOTAL_QUESTIONS}</Text>
            <Text style={styles.statLabel}>domande</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{EXAM_DURATION_MINUTES}'</Text>
            <Text style={styles.statLabel}>minuti</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{EXAM_MAX_ERRORS}</Text>
            <Text style={styles.statLabel}>errori max</Text>
          </View>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Come funziona</Text>
          <Text style={styles.infoItem}>• {EXAM_TOTAL_QUESTIONS} domande vero/falso su tutti gli argomenti, come all'esame vero</Text>
          <Text style={styles.infoItem}>• Non vedi il feedback durante l'esame</Text>
          <Text style={styles.infoItem}>• Devi rispondere entro {EXAM_DURATION_MINUTES} minuti</Text>
          <Text style={styles.infoItem}>• Con {EXAM_MAX_ERRORS} errori o meno: PROMOSSO</Text>
          <Text style={styles.infoItem}>• Dopo puoi rivedere tutto con Guido</Text>
        </View>

        {canStart ? (
          <TouchableOpacity
            style={[styles.primaryButton, starting && styles.buttonDisabled]}
            onPress={handleStart}
            disabled={starting}
          >
            {starting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {canStartFree && !premium ? 'Inizia esame gratuito' : 'Inizia esame'}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.paywallBox}>
            <Text style={styles.paywallTitle}>Sblocca esami illimitati</Text>
            <Text style={styles.paywallBody}>
              Hai già usato il tuo esame gratuito. Con Guido Premium fai tutti gli esami che vuoi e hai 50 domande a Guido incluse.
            </Text>
            <Text style={styles.paywallNote}>Una tantum — nessun abbonamento</Text>

            <TouchableOpacity
              style={[styles.primaryButton, purchasing && styles.buttonDisabled]}
              onPress={handlePurchase}
              disabled={purchasing}
            >
              {purchasing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {productPrice ? `Acquista — ${productPrice}` : 'Acquista'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.restoreButton}
              onPress={handleRestore}
              disabled={restoring}
            >
              <Text style={styles.restoreButtonText}>
                {restoring ? 'Ripristino in corso...' : 'Ripristina acquisti'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {canStartFree && !premium && (
          <Text style={styles.freeNote}>
            Il primo esame è gratuito. Dal secondo in poi è richiesto l'acquisto.
          </Text>
        )}

        {premium && (
          <View style={styles.premiumBadge}>
            <Text style={styles.premiumBadgeText}>Premium — esami illimitati</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors: ReturnType<typeof useTheme>['colors']) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: 40,
      gap: spacing.lg,
    },
    backLink: {
      fontSize: 16,
      color: colors.purple,
    },
    title: {
      fontFamily: DISPLAY_FONT,
      fontSize: 30,
      color: colors.textPrimary,
    },
    subtitle: {
      fontSize: 14,
      color: colors.textMuted,
      marginTop: -spacing.sm,
    },
    statsRow: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    statBox: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: spacing.md,
      alignItems: 'center',
      gap: 2,
    },
    statNumber: {
      fontSize: 22,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    statLabel: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '500',
    },
    infoBox: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: spacing.lg,
      gap: 6,
    },
    infoTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: 4,
    },
    infoItem: {
      fontSize: 13,
      color: colors.textMuted,
      lineHeight: 20,
    },
    primaryButton: {
      backgroundColor: colors.purple,
      borderRadius: 12,
      paddingVertical: 15,
      alignItems: 'center',
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '600',
    },
    paywallBox: {
      backgroundColor: colors.purpleDim,
      borderWidth: 1,
      borderColor: colors.purple,
      borderRadius: 14,
      padding: spacing.lg,
      gap: spacing.md,
    },
    paywallTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    paywallBody: {
      fontSize: 13,
      color: colors.textMuted,
      lineHeight: 20,
    },
    paywallNote: {
      fontSize: 11,
      color: colors.purpleLight,
      fontWeight: '500',
    },
    restoreButton: {
      alignItems: 'center',
      paddingVertical: spacing.sm,
    },
    restoreButtonText: {
      fontSize: 13,
      color: colors.textDim,
      textDecorationLine: 'underline',
    },
    freeNote: {
      fontSize: 11,
      color: colors.textDim,
      textAlign: 'center',
      lineHeight: 16,
    },
    premiumBadge: {
      alignSelf: 'center',
      backgroundColor: colors.purpleDim,
      borderWidth: 1,
      borderColor: colors.purple,
      borderRadius: 20,
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
    },
    premiumBadgeText: {
      fontSize: 11,
      color: colors.purpleLight,
      fontWeight: '500',
    },
  });
}
