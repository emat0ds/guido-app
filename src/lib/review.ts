import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

// Chiede una recensione sull'App Store in un momento positivo (esame simulato superato).
// Apple mostra il popup al massimo 3 volte l'anno e può decidere di non mostrarlo:
// qui ci limitiamo a non chiederlo più di una volta ogni 60 giorni.
const LAST_REVIEW_REQUEST = 'last_review_request';
const MIN_DAYS_BETWEEN_REQUESTS = 60;

export async function maybeRequestReview(): Promise<void> {
  try {
    const last = Number(await AsyncStorage.getItem(LAST_REVIEW_REQUEST)) || 0;
    const days = (Date.now() - last) / 86_400_000;
    if (last && days < MIN_DAYS_BETWEEN_REQUESTS) return;

    if (!(await StoreReview.hasAction())) return;
    if (!(await StoreReview.isAvailableAsync())) return;

    await StoreReview.requestReview();
    await AsyncStorage.setItem(LAST_REVIEW_REQUEST, String(Date.now()));
  } catch {
    // Mai bloccare l'app per una recensione.
  }
}
