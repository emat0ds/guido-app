import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { useOnboarding } from '@/hooks/useOnboarding';
import { saveUserName, getUserName } from '@/lib/storage';
import { DISPLAY_FONT, SIGN } from '@/constants/theme';
import { GuidoAvatar, GuidoBubble } from '@/components/GuidoBubble';
import { getProfilePhoto, pickProfilePhoto } from '@/lib/photo';

const BG = '#F3F4F6';

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useOnboarding();

  const [currentScreen, setCurrentScreen] = useState(0);
  const [userName, setUserName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    getUserName().then((saved) => {
      if (saved) setUserName(saved);
    });
    getProfilePhoto().then(setPhoto);
  }, []);

  const pickPhoto = async () => {
    const uri = await pickProfilePhoto();
    if (uri) setPhoto(uri);
  };

  const goNext = async () => {
    if (currentScreen < 2) {
      setCurrentScreen(currentScreen + 1);
    } else {
      await completeOnboarding();
      router.replace('/(tabs)');
    }
  };

  const saveAndNext = async () => {
    if (userName.trim()) await saveUserName(userName.trim());
    goNext();
  };

  return (
    <SafeAreaView style={[styles.root, currentScreen === 0 && { backgroundColor: SIGN.blue }]}>
      {currentScreen === 0 && <WelcomeScreen onNext={goNext} />}
      {currentScreen === 1 && (
        <LicenceScreen userName={userName} onUserNameChange={setUserName} onNext={saveAndNext} onSkip={goNext} photo={photo} onPickPhoto={pickPhoto} />
      )}
      {currentScreen === 2 && <HowItWorksScreen onNext={goNext} />}
    </SafeAreaView>
  );
}

function Dots({ index }: { index: number }) {
  return (
    <View style={styles.dots} accessibilityLabel={`Passo ${index + 1} di 3`}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
      ))}
    </View>
  );
}

// ─── 1. Benvenuto: un grande cartello blu ────────────────────────────────────

function WelcomeScreen({ onNext }: { onNext: () => void }) {
  return (
    <View style={styles.welcomeOuter}>
      <View style={styles.welcomeInner}>
        <Text style={styles.welcomeClaim}>Guido. Ragionando.</Text>
        <View style={{ gap: 18 }}>
          <GuidoAvatar size={84} />
          <Text style={styles.welcomeTitle}>Impara davvero le regole della strada.</Text>
          <Text style={styles.welcomeSub}>Non solo per passare il quiz: per capire come si guida. Teoria, quiz e pratica, con Guido che ti spiega sempre il perché.</Text>
        </View>
        <TouchableOpacity style={styles.btnYellow} onPress={onNext} activeOpacity={0.85} accessibilityRole="button">
          <Text style={styles.btnYellowText}>Iniziamo</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── 2. La patente di Guido (nome) ───────────────────────────────────────────

function LicenceScreen({
  userName,
  onUserNameChange,
  onNext,
  onSkip,
  photo,
  onPickPhoto,
}: {
  userName: string;
  onUserNameChange: (v: string) => void;
  onNext: () => void;
  onSkip: () => void;
  photo: string | null;
  onPickPhoto: () => void;
}) {
  const canAdvance = userName.trim().length > 0;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text style={styles.h1}>Benvenuto!</Text>
          <Dots index={1} />
        </View>

        <GuidoBubble text="Ciao, sono Guido! Prima della patente vera facciamo la tua patente di Guido. Scrivi il tuo nome qui sotto." />

        <View style={styles.licence}>
          <View style={styles.licenceHead}>
            <GuidoAvatar size={36} />
            <View>
              <Text style={styles.licenceTitle}>PATENTE DI GUIDO</Text>
              <Text style={styles.licenceClaim}>Guido. Ragionando.</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 14 }}>
            <TouchableOpacity
              style={[styles.photo, photo && styles.photoFilled]}
              onPress={onPickPhoto}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={photo ? 'Cambia la foto' : 'Aggiungi una foto'}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoImg} />
              ) : (
                <>
                  <Svg width={40} height={46} viewBox="0 0 44 50">
                    <Circle cx="22" cy="17" r="10" fill="#D9A3B4" />
                    <Path d="M4 50c2-12 9-17 18-17s16 5 18 17z" fill="#D9A3B4" />
                  </Svg>
                  <Text style={styles.photoText}>+ la tua foto</Text>
                </>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1, gap: 7, minWidth: 0 }}>
              <Text style={styles.field}>1. NOME</Text>
              <TextInput
                value={userName}
                onChangeText={onUserNameChange}
                placeholder="Scrivi qui"
                placeholderTextColor="#8A5A6A"
                autoFocus
                returnKeyType="done"
                onSubmitEditing={canAdvance ? onNext : undefined}
                style={styles.input}
                accessibilityLabel="Il tuo nome"
                maxLength={30}
              />
              <View>
                <Text style={styles.field}>2. ISTRUTTORE</Text>
                <Text style={styles.value}>Guido</Text>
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

        <Text style={styles.note}>La foto è facoltativa e resta solo sul tuo telefono.</Text>

        <View style={{ gap: 8, marginTop: 'auto' }}>
          <TouchableOpacity
            style={[styles.btnBlue, !canAdvance && styles.btnDisabled]}
            onPress={onNext}
            disabled={!canAdvance}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={[styles.btnBlueText, !canAdvance && { color: SIGN.ink }]}>Partiamo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnText} onPress={onSkip} accessibilityRole="button">
            <Text style={styles.btnTextLabel}>Lo dico dopo</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── 3. Come funziona ────────────────────────────────────────────────────────

const CARDS = [
  { tone: SIGN.blue, title: 'Prima Guido spiega', text: 'Ogni argomento inizia con una spiegazione breve. Niente muri di testo.' },
  { tone: SIGN.red, title: 'Poi ti mette alla prova', text: 'Domande vero/falso come all\'esame. Sbagli? Guido ti spiega perché.' },
  { tone: SIGN.green, title: 'Poi ripassi', text: 'Le domande sbagliate tornano finché non le sai davvero. E nella scheda Pratica ti prepari anche a guidare.' },
];

function HowItWorksScreen({ onNext }: { onNext: () => void }) {
  const [index, setIndex] = useState(0);
  const isLast = index === CARDS.length - 1;
  const card = CARDS[index];

  return (
    <View style={styles.screen}>
      <View style={styles.topRow}>
        <Text style={styles.h1}>Come funziona</Text>
        <Dots index={2} />
      </View>

      <View style={[styles.howOuter, { backgroundColor: card.tone }]}>
        <View style={styles.howInner}>
          <Text style={styles.howStep}>{index + 1} di {CARDS.length}</Text>
          <Text style={styles.howTitle}>{card.title}</Text>
          <Text style={styles.howText}>{card.text}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.btnBlue, { marginTop: 'auto' }]}
        onPress={() => (isLast ? onNext() : setIndex(index + 1))}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <Text style={styles.btnBlueText}>{isLast ? 'Cominciamo' : 'Avanti'}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Stili ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  screen: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 18 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontFamily: DISPLAY_FONT, fontSize: 28, color: SIGN.ink, lineHeight: 34 },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#B8C0CC' },
  dotActive: { width: 22, backgroundColor: SIGN.blue },

  welcomeOuter: { flex: 1, padding: 14 },
  welcomeInner: {
    flex: 1, borderWidth: 3, borderColor: '#FFFFFF', borderRadius: 28,
    paddingHorizontal: 22, paddingTop: 28, paddingBottom: 24, justifyContent: 'space-between',
  },
  welcomeClaim: { fontFamily: DISPLAY_FONT, fontSize: 16, color: '#FFFFFF' },
  welcomeTitle: { fontFamily: DISPLAY_FONT, fontSize: 34, color: '#FFFFFF', lineHeight: 38 },
  welcomeSub: { fontSize: 17, color: '#DCE6FA', lineHeight: 25 },

  licence: {
    borderRadius: 16, padding: 14, gap: 10, backgroundColor: '#F8D6DF',
    transform: [{ rotate: '-1.5deg' }],
    shadowColor: '#782846', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  licenceHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  licenceTitle: { fontFamily: DISPLAY_FONT, fontSize: 21, color: SIGN.blue, letterSpacing: 0.5, lineHeight: 24 },
  licenceClaim: { fontSize: 11, fontWeight: '600', color: '#5A2A3A' },
  photo: {
    width: 86, height: 108, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#A86A80', alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  photoText: { fontSize: 11, fontWeight: '600', color: '#5A2A3A' },
  photoFilled: { borderStyle: 'solid', borderColor: '#FFFFFF', borderWidth: 2, overflow: 'hidden' },
  photoImg: { width: '100%', height: '100%' },
  field: { fontSize: 11, fontWeight: '700', color: '#5A2A3A', letterSpacing: 0.4 },
  input: {
    fontSize: 18, fontWeight: '700', color: SIGN.ink, backgroundColor: 'rgba(255,255,255,0.8)',
    borderBottomWidth: 2.5, borderBottomColor: SIGN.blue, borderTopLeftRadius: 6, borderTopRightRadius: 6,
    paddingHorizontal: 8, paddingVertical: 6,
  },
  value: { fontSize: 14, fontWeight: '600', color: SIGN.ink },
  valueBig: { fontFamily: DISPLAY_FONT, fontSize: 18, color: SIGN.ink },
  soonTag: { backgroundColor: SIGN.yellow, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  soonTagText: { fontSize: 11, fontWeight: '700', color: SIGN.ink },
  signatureRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(90,42,58,0.25)', paddingTop: 6, minHeight: 34 },
  signature: { flex: 1, fontSize: 24, fontStyle: 'italic', fontWeight: '600', color: '#0A3A80' },
  note: { fontSize: 13, color: '#4A5261', textAlign: 'center', lineHeight: 19 },

  btnBlue: { backgroundColor: SIGN.blue, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnBlueText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  btnDisabled: { backgroundColor: '#B8C0CC' },
  btnText: { paddingVertical: 12, alignItems: 'center' },
  btnTextLabel: { fontSize: 15, fontWeight: '600', color: SIGN.blue },
  btnYellow: { backgroundColor: SIGN.yellow, borderWidth: 2, borderColor: SIGN.ink, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  btnYellowText: { fontSize: 17, fontWeight: '700', color: SIGN.ink },

  howOuter: { borderRadius: 18, padding: 5 },
  howInner: { borderWidth: 2.5, borderColor: '#FFFFFF', borderRadius: 14, padding: 22, gap: 10, minHeight: 220, justifyContent: 'center' },
  howStep: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.85)', letterSpacing: 0.5 },
  howTitle: { fontFamily: DISPLAY_FONT, fontSize: 28, color: '#FFFFFF', lineHeight: 32 },
  howText: { fontSize: 17, color: '#FFFFFF', lineHeight: 25 },
});
