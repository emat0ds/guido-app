import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import Svg, { Circle, Path } from 'react-native-svg';
import { spacing, DISPLAY_FONT, SIGN } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useUserProgress } from '@/hooks/useUserProgress';
import { clearAllProgress, saveUserName } from '@/lib/storage';
import { IconCheck } from '@/components/Sign';
import { GuidoAvatar } from '@/components/GuidoBubble';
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

export default function ProfiloScreen() {
  const { colors } = useTheme();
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

        <View style={styles.licence}>
          <View style={styles.licenceHead}>
            <GuidoAvatar size={36} />
            <View style={{ flex: 1 }}>
              <Text style={styles.licenceTitle}>PATENTE DI GUIDO</Text>
              <Text style={styles.licenceClaim}>Guido. Ragionando.</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 14 }}>
            <TouchableOpacity
              style={[styles.lPhoto, photo && styles.lPhotoFilled]}
              onPress={onAvatarPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={photo ? 'Cambia o togli la foto' : 'Aggiungi una foto'}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={styles.lPhotoImg} />
              ) : (
                <>
                  <Svg width={40} height={46} viewBox="0 0 44 50">
                    <Circle cx="22" cy="17" r="10" fill="#D9A3B4" />
                    <Path d="M4 50c2-12 9-17 18-17s16 5 18 17z" fill="#D9A3B4" />
                  </Svg>
                  <Text style={styles.lPhotoText}>+ la tua foto</Text>
                </>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1, gap: 7, minWidth: 0 }}>
              <Text style={styles.field}>1. NOME</Text>
              {editing ? (
                <View style={{ gap: 6 }}>
                  <TextInput
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    placeholder="Scrivi qui"
                    placeholderTextColor="#8A5A6A"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={saveName}
                    style={styles.lInput}
                    accessibilityLabel="Il tuo nome"
                    maxLength={30}
                  />
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <TouchableOpacity onPress={saveName} accessibilityRole="button"><Text style={styles.lLink}>Salva</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => setEditing(false)} accessibilityRole="button"><Text style={[styles.lLink, { color: '#5A2A3A' }]}>Annulla</Text></TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity onPress={startEdit} accessibilityRole="button" accessibilityLabel="Modifica il nome" style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                  <Text style={styles.valueBig} numberOfLines={1}>{userName || 'Come ti chiami?'}</Text>
                  <Text style={styles.lLink}>{userName ? 'Modifica' : 'Aggiungi'}</Text>
                </TouchableOpacity>
              )}
              <View>
                <Text style={styles.field}>2. ISTRUTTORE</Text>
                <Text style={styles.value}>Guido</Text>
              </View>
              <View>
                <Text style={styles.field}>4. CON GUIDO DA</Text>
                <Text style={styles.value}>{days > 0 ? `${days} ${days === 1 ? 'giorno' : 'giorni'} di studio` : 'oggi'}</Text>
              </View>
              <View>
                <Text style={styles.field}>9. CATEGORIA</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.valueBig}>B</Text>
                  <View style={styles.soonTag}><Text style={styles.soonTagText}>in arrivo</Text></View>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.signatureRow}>
            <Text style={styles.field}>7. FIRMA</Text>
            <Text style={styles.signature} numberOfLines={1}>{userName}</Text>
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
    licence: {
      borderRadius: 16, padding: 14, gap: 10, backgroundColor: '#F8D6DF', marginTop: 4, marginHorizontal: 2,
      transform: [{ rotate: '-1deg' }],
      shadowColor: '#782846', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 4,
    },
    licenceHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    licenceTitle: { fontFamily: DISPLAY_FONT, fontSize: 21, color: SIGN.blue, letterSpacing: 0.5, lineHeight: 24 },
    licenceClaim: { fontSize: 11, fontWeight: '600', color: '#5A2A3A' },
    lPhoto: {
      width: 86, height: 108, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.7)',
      borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#A86A80', alignItems: 'center', justifyContent: 'center', gap: 4,
    },
    lPhotoText: { fontSize: 11, fontWeight: '600', color: '#5A2A3A' },
    lPhotoFilled: { borderStyle: 'solid', borderColor: '#FFFFFF', borderWidth: 2, overflow: 'hidden' },
    lPhotoImg: { width: '100%', height: '100%' },
    field: { fontSize: 11, fontWeight: '700', color: '#5A2A3A', letterSpacing: 0.4 },
    lInput: {
      fontSize: 18, fontWeight: '700', color: SIGN.ink, backgroundColor: 'rgba(255,255,255,0.8)',
      borderBottomWidth: 2.5, borderBottomColor: SIGN.blue, borderTopLeftRadius: 6, borderTopRightRadius: 6,
      paddingHorizontal: 8, paddingVertical: 6,
    },
    link: { fontSize: 15, fontWeight: '600', color: colors.purple },
    lLink: { fontSize: 13, fontWeight: '700', color: SIGN.blue },
    value: { fontSize: 14, fontWeight: '600', color: SIGN.ink },
    valueBig: { fontFamily: DISPLAY_FONT, fontSize: 18, color: SIGN.ink, flexShrink: 1 },
    soonTag: { backgroundColor: SIGN.yellow, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
    soonTagText: { fontSize: 11, fontWeight: '700', color: SIGN.ink },
    signatureRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(90,42,58,0.25)', paddingTop: 6, minHeight: 34 },
    signature: { flex: 1, fontSize: 24, fontStyle: 'italic', fontWeight: '600', color: '#0A3A80' },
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
