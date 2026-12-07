import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

// Foto per la "patente di Guido". Resta solo sul telefono: non viene mai inviata.
const PHOTO_KEY = 'profile_photo_uri';

export async function getProfilePhoto(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PHOTO_KEY);
  } catch {
    return null;
  }
}

// Apre la galleria, ritaglia in formato fototessera e salva una copia nella cartella dell'app.
// Restituisce il nuovo percorso, oppure null se l'utente annulla o nega il permesso.
export async function pickProfilePhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 5],
    quality: 0.7,
  });
  if (res.canceled || !res.assets?.[0]?.uri) return null;
  let uri = res.assets[0].uri;

  if (Platform.OS !== 'web' && FileSystem.documentDirectory) {
    const dest = `${FileSystem.documentDirectory}profile-photo-${Date.now()}.jpg`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    const old = await getProfilePhoto();
    if (old && old.startsWith(FileSystem.documentDirectory)) {
      FileSystem.deleteAsync(old, { idempotent: true }).catch(() => {});
    }
    uri = dest;
  }
  await AsyncStorage.setItem(PHOTO_KEY, uri);
  return uri;
}

export async function removeProfilePhoto(): Promise<void> {
  const old = await getProfilePhoto();
  await AsyncStorage.removeItem(PHOTO_KEY);
  if (old && Platform.OS !== 'web' && FileSystem.documentDirectory && old.startsWith(FileSystem.documentDirectory)) {
    FileSystem.deleteAsync(old, { idempotent: true }).catch(() => {});
  }
}
