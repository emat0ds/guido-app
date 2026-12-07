import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
  Switch,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import Svg, { Rect } from 'react-native-svg';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useUserProgress } from '@/hooks/useUserProgress';
import { clearAllProgress, saveUserName } from '@/lib/storage';
import { IconCheck } from '@/components/Sign';
import { getProfilePhoto, pickProfilePhoto, removeProfilePhoto } from '@/lib/photo';

const CHECKLIST_KEY = 'patente_checklist';

// La strada verso la patente B (stesso numero di voci della versione precedente,
// così le spunte già salvate restano valide).
const CHECKLIST_ITEMS = [
  'Visita medica',
  'Iscrizione in autoscuola (o da privatista)',
  'Esame di teoria',
  'Foglio rosa e guide',
  'Esame di guida in Motorizzazione',
];
const THEORY_INDEX = 2;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).replace(/^./, (c) => c.toUpperCase());
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function ProfiloScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { progress, loading, loadProgress } = useUserProgress();
  const [checklist, setChecklist] = useState<boolean[]>(Array(CHECKLIST_ITEMS.length).fill(false));
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    getProfilePhoto().then(setPhoto);
  }, []);

  const onAvatarPress = () => {
    if (!photo) {
      pickProfilePhoto().then((uri) => uri && setPhoto(uri));
      return;
    }
    Alert.alert('La tua foto', undefined, [
      { text: 'Cambia foto', onPress: () => pickProfilePhoto().then((uri) => uri && setPhoto(uri)) },
      { text: 'Togli foto', style: 'destructive', onPress: () => removeProfilePhoto().then(() => setPhoto(null)) },
      { text: 'Annulla', style: 'cancel' },
    ]);
  };

  useEffect(() => {
    AsyncStorage.getItem(CHECKLIST_KEY).then((data) => {
      if (data) setChecklist(JSON.parse(data));
    });
  }, []);

  const toggleItem = useCallback(async (index: number) => {
    setChecklist((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      AsyncStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const userName = progress?.userName || '';

  const startEdit = () => {
    setNameDraft(userName);
    setEditing(true);
  };
  const saveName = async () => {
    const clean = nameDraft.trim();
    if (clean) {
      await saveUserName(clean);
      await loadProgress();
    }
    setEditing(false);
  };

  const handleResetProgress = () => {
    Alert.alert(
      'Cancellare tutti i progressi?',
      'Perderai risposte, ripassi e badge. Non si può annullare.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Cancella',
          style: 'destructive',
          onPress: async () => {
            await clearAllProgress();
            await loadProgress();
          },
        },
      ]
    );
  };

  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 18, color: colors.textMuted }}>Caricamento...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const days = progress?.totalStudyDays || 0;
  const firstOpen = checklist.findIndex((d) => !d);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>Profilo</Text>

        <View style={styles.card}>
          <View style={styles.profileRow}>
            <TouchableOpacity
              onPress={onAvatarPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={photo ? 'Cambia o togli la foto' : 'Aggiungi una foto'}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photo} />
              ) : (
                <View style={styles.diamondWrap}>
                  <Svg width={60} height={60} viewBox="0 0 60 60" style={StyleSheet.absoluteFill}>
                    <Rect x="12" y="12" width="36" height="36" rx="4" transform="rotate(45 30 30)" fill={SIGN.yellow} stroke="#FFFFFF" strokeWidth={4} />
                    <Rect x="12" y="12" width="36" height="36" rx="4" transform="rotate(45 30 30)" fill="none" stroke={SIGN.ink} strokeWidth={1.5} />
                  </Svg>
                  <Text style={styles.diamondText}>{userName ? initials(userName) : '?'}</Text>
                </View>
              )}
            </TouchableOpacity>
            {editing ? (
              <View style={{ flex: 1, gap: 8 }}>
                <TextInput
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  placeholder="Il tuo nome"
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={saveName}
                  style={styles.nameInput}
                  accessibilityLabel="Il tuo nome"
                />
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <TouchableOpacity onPress={saveName} accessibilityRole="button"><Text style={styles.link}>Salva</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setEditing(false)} accessibilityRole="button"><Text style={[styles.link, { color: colors.textMuted }]}>Annulla</Text></TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>{userName || 'Come ti chiami?'}</Text>
                  <Text style={styles.sub}>
                    {days > 0 ? `Studia con Guido da ${days} ${days === 1 ? 'giorno' : 'giorni'}` : 'Benvenuto su Guido'}
                  </Text>
                </View>
                <TouchableOpacity onPress={startEdit} hitSlop={10} accessibilityRole="button">
                  <Text style={styles.link}>{userName ? 'Modifica' : 'Aggiungi'}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        <Text style={styles.sectionLabel}>LA STRADA VERSO LA PATENTE</Text>
        <View style={styles.card0}>
          {CHECKLIST_ITEMS.map((item, index) => {
            const done = checklist[index];
            const here = index === firstOpen;
            return (
              <TouchableOpacity
                key={index}
                style={[styles.checkRow, index < CHECKLIST_ITEMS.length - 1 && styles.rowBorder, here && { backgroundColor: colors.purpleDim }]}
                onPress={() => toggleItem(index)}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
              >
                <View style={[styles.box, done && styles.boxDone]}>{done && <IconCheck size={14} />}</View>
                <Text style={[styles.checkText, here && { fontWeight: '700' }, done && { color: colors.textMuted }]}>
                  {item}
                  {index === THEORY_INDEX ? ' (questo è Guido!)' : ''}
                </Text>
                {here && (
                  <View style={styles.hereTag}>
                    <Text style={styles.hereTagText}>Sei qui</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('https://www.ilportaledellautomobilista.it')}
          activeOpacity={0.8}
          accessibilityRole="link"
        >
          <Text style={styles.link}>Trova un'autoscuola vicino a te →</Text>
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>IMPOSTAZIONI</Text>
        <View style={styles.card0}>
          <View style={[styles.settingRow, styles.rowBorder]}>
            <Text style={styles.settingText}>Tema scuro</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.purple }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Tema scuro"
            />
          </View>
          <TouchableOpacity style={styles.settingRow} onPress={handleResetProgress} accessibilityRole="button">
            <Text style={[styles.settingText, { color: colors.error }]}>Cancella progressi</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Guido. Ragionando. · versione {Constants.expoConfig?.version ?? ''}
        </Text>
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
    sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.8, marginTop: 4 },
    card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16 },
    card0: { backgroundColor: colors.surface, borderRadius: 16, overflow: 'hidden' },
    profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    diamondWrap: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
    photo: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: SIGN.yellow },
    diamondText: { fontFamily: DISPLAY_FONT, fontSize: 18, color: SIGN.ink },
    name: { fontFamily: DISPLAY_FONT, fontSize: 22, color: colors.textPrimary, lineHeight: 26 },
    sub: { fontSize: 13, color: colors.textMuted },
    link: { fontSize: 15, fontWeight: '600', color: colors.purple },
    nameInput: {
      fontSize: 17, color: colors.textPrimary, backgroundColor: colors.surfaceAlt, borderWidth: 2, borderColor: SIGN.yellow,
      borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10,
    },
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14 },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    box: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: colors.textDisabled, alignItems: 'center', justifyContent: 'center' },
    boxDone: { backgroundColor: SIGN.green, borderColor: SIGN.green },
    checkText: { flex: 1, fontSize: 15, color: colors.textPrimary },
    hereTag: { backgroundColor: SIGN.blue, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    hereTagText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
    linkRow: { paddingVertical: 4 },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 14, minHeight: 48 },
    settingText: { fontSize: 15, color: colors.textPrimary },
    footer: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  });
}
