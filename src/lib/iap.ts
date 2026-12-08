import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Acquisti in-app ───────────────────────────────────────────────────
// react-native-iap 15 (StoreKit 2) è "a eventi": requestPurchase NON restituisce
// l'acquisto, il risultato arriva da purchaseUpdatedListener / purchaseErrorListener.
// Qui teniamo una connessione aperta per tutta la vita dell'app, consegniamo ogni
// acquisto una sola volta (per id transazione) e poi chiudiamo la transazione.
// All'avvio recuperiamo anche gli acquisti rimasti a metà (app chiusa, rete caduta).

export const PREMIUM_PRODUCT_ID = 'guido_premium';
const IS_PREMIUM_KEY = 'is_premium_v1';
const EXAM_COUNT_KEY = 'exam_count';

export const GUIDO_PRODUCT_ID = 'guido_richieste_extra';
const GUIDO_REQUESTS_KEY = 'guido_requests_remaining';
const GRANTED_TX_KEY = 'iap_granted_transactions';

const FREE_GUIDO_KEY = 'guido_free_requests_granted';
export const FREE_GUIDO_REQUESTS = 5;
const PREMIUM_GUIDO_REQUESTS = 50;
const REFILL_GUIDO_REQUESTS = 200;
const PURCHASE_TIMEOUT_MS = 5 * 60 * 1000;

export type PurchaseResult = { success: boolean; pending?: boolean; error?: string };

// ─── Esami ───────────────────────────────────────────────────────────

export async function getExamCount(): Promise<number> {
  const val = await AsyncStorage.getItem(EXAM_COUNT_KEY);
  if (!val || val === '0') return 0;

  // Migration: if exam_count survived a progress wipe (macro_progress_ keys gone),
  // reset it — the user effectively has no history.
  const allKeys = await AsyncStorage.getAllKeys();
  const hasProgress = allKeys.some((k) => k.startsWith('macro_progress_'));
  if (!hasProgress) {
    await AsyncStorage.removeItem(EXAM_COUNT_KEY);
    return 0;
  }

  return parseInt(val, 10);
}

export async function incrementExamCount(): Promise<void> {
  const count = await getExamCount();
  await AsyncStorage.setItem(EXAM_COUNT_KEY, String(count + 1));
}

// ─── Stato premium e richieste a Guido ───────────────────────────────

export async function isPremium(): Promise<boolean> {
  const val = await AsyncStorage.getItem(IS_PREMIUM_KEY);
  return val === 'true';
}

export async function setPremium(value: boolean): Promise<void> {
  const already = await isPremium();
  await AsyncStorage.setItem(IS_PREMIUM_KEY, value ? 'true' : 'false');
  // Le 50 domande a Guido si regalano solo quando si diventa premium,
  // non a ogni avvio (prima il ripristino silenzioso le regalava ogni volta).
  if (value && !already) {
    await grantGuidoRequests(PREMIUM_GUIDO_REQUESTS);
  }
}

export async function getGuidoRequests(): Promise<number> {
  const val = await AsyncStorage.getItem(GUIDO_REQUESTS_KEY);
  return val ? parseInt(val, 10) : 0;
}

export async function grantGuidoRequests(count: number): Promise<void> {
  const current = await getGuidoRequests();
  await AsyncStorage.setItem(GUIDO_REQUESTS_KEY, String(current + count));
}

/** Regala una volta sola le domande gratis a Guido, per provarlo prima di comprare. */
export async function ensureFreeGuidoRequests(): Promise<void> {
  if ((await AsyncStorage.getItem(FREE_GUIDO_KEY)) === 'true') return;
  await AsyncStorage.setItem(FREE_GUIDO_KEY, 'true');
  await grantGuidoRequests(FREE_GUIDO_REQUESTS);
}

export async function consumeGuidoRequest(): Promise<boolean> {
  const current = await getGuidoRequests();
  if (current <= 0) return false;
  await AsyncStorage.setItem(GUIDO_REQUESTS_KEY, String(current - 1));
  return true;
}

// ─── Connessione allo store ──────────────────────────────────────────

type Waiter = (r: PurchaseResult & { productId?: string | null }) => void;
const waiters = new Set<Waiter>();
let connecting: Promise<any | null> | null = null;

async function getIAPModule(): Promise<any | null> {
  try {
    return await import('react-native-iap');
  } catch {
    return null;
  }
}

async function alreadyGranted(txId: string): Promise<boolean> {
  const raw = await AsyncStorage.getItem(GRANTED_TX_KEY);
  const list: string[] = raw ? JSON.parse(raw) : [];
  return list.includes(txId);
}

async function markGranted(txId: string): Promise<void> {
  const raw = await AsyncStorage.getItem(GRANTED_TX_KEY);
  const list: string[] = raw ? JSON.parse(raw) : [];
  if (!list.includes(txId)) {
    list.push(txId);
    await AsyncStorage.setItem(GRANTED_TX_KEY, JSON.stringify(list.slice(-200)));
  }
}

/** Consegna quello che è stato pagato (una volta sola) e chiude la transazione. */
async function deliver(iap: any, purchase: any): Promise<boolean> {
  if (!purchase || purchase.purchaseState === 'pending') return false;
  const productId: string = purchase.productId;
  const txId: string = purchase.transactionId ?? purchase.id;
  const isConsumable = productId === GUIDO_PRODUCT_ID;

  if (productId === PREMIUM_PRODUCT_ID) {
    await setPremium(true);
  } else if (productId === GUIDO_PRODUCT_ID) {
    if (txId && !(await alreadyGranted(txId))) {
      await grantGuidoRequests(REFILL_GUIDO_REQUESTS);
      await markGranted(txId);
    }
  } else {
    return false;
  }

  try {
    await iap.finishTransaction({ purchase, isConsumable });
  } catch {
    // Se non si chiude ora, StoreKit la ripropone: la consegna è già protetta dai doppioni.
  }
  return true;
}

async function connect(): Promise<any | null> {
  if (connecting) return connecting;
  connecting = (async () => {
    const iap = await getIAPModule();
    if (!iap) return null;
    await iap.initConnection();

    iap.purchaseUpdatedListener(async (purchase: any) => {
      try {
        if (purchase?.purchaseState === 'pending') {
          waiters.forEach((w) => w({ success: false, pending: true, productId: purchase.productId }));
          return;
        }
        const ok = await deliver(iap, purchase);
        if (ok) waiters.forEach((w) => w({ success: true, productId: purchase.productId }));
      } catch (e: any) {
        waiters.forEach((w) => w({ success: false, error: e?.message ?? 'Errore nella consegna', productId: purchase?.productId }));
      }
    });

    iap.purchaseErrorListener((error: any) => {
      const cancelled = error?.code === 'user-cancelled' || error?.code === 'E_USER_CANCELLED';
      waiters.forEach((w) =>
        w({
          success: false,
          error: cancelled ? undefined : error?.message || 'Acquisto non riuscito.',
          productId: error?.productId,
        })
      );
    });

    return iap;
  })().catch(() => {
    connecting = null;
    return null;
  });
  return connecting;
}

async function loadProducts(iap: any, skus: string[]): Promise<any[]> {
  let products = await iap.fetchProducts({ skus, type: 'in-app' });
  if (!products || products.length === 0) {
    products = await iap.fetchProducts({ skus, type: 'all' });
  }
  return products ?? [];
}

let priceCache: Record<string, string> = {};

export async function fetchPrices(): Promise<Record<string, string>> {
  if (priceCache[PREMIUM_PRODUCT_ID] && priceCache[GUIDO_PRODUCT_ID]) return priceCache;
  try {
    const iap = await connect();
    if (!iap) return priceCache;
    const products = await loadProducts(iap, [PREMIUM_PRODUCT_ID, GUIDO_PRODUCT_ID]);
    for (const p of products) {
      const price = p.displayPrice ?? p.localizedPrice;
      if (p.id && price) priceCache[p.id] = price;
    }
  } catch {}
  return priceCache;
}

export async function fetchProductPrice(): Promise<string | null> {
  const prices = await fetchPrices();
  return prices[PREMIUM_PRODUCT_ID] ?? null;
}

async function buy(sku: string): Promise<PurchaseResult> {
  const iap = await connect();
  if (!iap) return { success: false, error: 'Acquisti in-app non disponibili su questo dispositivo.' };

  try {
    const products = await loadProducts(iap, [sku]);
    if (!products.some((p: any) => p.id === sku)) {
      return { success: false, error: 'Prodotto non disponibile in questo momento. Controlla la connessione e riprova.' };
    }
  } catch {
    return { success: false, error: 'Non riesco a contattare l’App Store. Controlla la connessione e riprova.' };
  }

  return new Promise<PurchaseResult>((resolve) => {
    let done = false;
    const finish = (r: PurchaseResult) => {
      if (done) return;
      done = true;
      waiters.delete(waiter);
      clearTimeout(timer);
      resolve(r);
    };
    const waiter: Waiter = (r) => {
      if (r.productId && r.productId !== sku) return;
      const { productId, ...rest } = r;
      finish(rest);
    };
    waiters.add(waiter);
    const timer = setTimeout(
      () => finish({ success: false, error: 'L’App Store non ha risposto. Se il pagamento è andato a buon fine, riapri l’app: l’acquisto verrà recuperato.' }),
      PURCHASE_TIMEOUT_MS
    );

    iap
      .requestPurchase({
        request: {
          apple: { sku, andDangerouslyFinishTransactionAutomatically: false },
          google: { skus: [sku] },
        },
        type: 'in-app',
      })
      .catch((e: any) => {
        const cancelled = e?.code === 'user-cancelled' || e?.code === 'E_USER_CANCELLED';
        finish({ success: false, error: cancelled ? undefined : `Acquisto non riuscito: ${e?.message ?? e?.code ?? 'errore sconosciuto'}` });
      });
  });
}

export function purchasePremium(): Promise<PurchaseResult> {
  return buy(PREMIUM_PRODUCT_ID);
}

export function purchaseGuidoRequests(): Promise<PurchaseResult> {
  return buy(GUIDO_PRODUCT_ID);
}

/**
 * Ripristina il premium e recupera gli acquisti rimasti a metà
 * (anche le ricariche di domande pagate ma non consegnate).
 * Chiamata in silenzio all'avvio e dal pulsante "Ripristina acquisti".
 */
export async function restorePurchases(): Promise<{ success: boolean; hasPremium: boolean; error?: string }> {
  const iap = await connect();
  if (!iap) return { success: false, hasPremium: false, error: 'Acquisti in-app non disponibili.' };

  try {
    const purchases: any[] = (await iap.getAvailablePurchases()) ?? [];
    for (const p of purchases) {
      try {
        await deliver(iap, p);
      } catch {}
    }
    const hasPremium = purchases.some((p) => p.productId === PREMIUM_PRODUCT_ID) || (await isPremium());
    return { success: true, hasPremium };
  } catch (e: any) {
    return { success: false, hasPremium: false, error: e?.message || 'Errore nel ripristino.' };
  }
}
