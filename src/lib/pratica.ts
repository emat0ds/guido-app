import AsyncStorage from '@react-native-async-storage/async-storage';

// Esercizi "metti in ordine" della scheda Pratica.
// La correzione non pretende un'unica sequenza: controlla solo le regole di precedenza
// che contano davvero. Dove l'ordine è indifferente non c'è regola.
// NB: passaggi e spiegazioni sono quelli insegnati di solito in autoscuola:
// farli rivedere a un istruttore prima dell'uscita.

export interface OrderStep {
  id: string;
  label: string;
  detail?: string;
}

export interface OrderRule {
  id: string;
  before: string[]; // tutti questi passaggi...
  after: string[]; // ...devono venire prima di tutti questi
  why: string; // spiegazione mostrata se la regola non è rispettata
}

export interface OrderExercise {
  id: string;
  title: string;
  subtitle: string;
  intro: string;
  steps: OrderStep[]; // nell'ordine consigliato
  rules: OrderRule[];
  badgeId?: string;
}

export const ORDER_EXERCISES: OrderExercise[] = [
  {
    id: 'prima-di-accendere',
    title: 'Prima di accendere il motore',
    subtitle: 'Auto con cambio manuale · 10 passaggi',
    intro: "Sei davanti all'auto. Tocca i passaggi nell'ordine in cui li faresti.",
    badgeId: 'pronto-partire',
    steps: [
      { id: 'giro', label: "Fai un giro intorno all'auto", detail: 'Niente ostacoli, gomme a posto' },
      { id: 'sali', label: 'Sali e chiudi bene la portiera' },
      { id: 'sedile', label: 'Regola la distanza del sedile', detail: 'Frizione a fondo con la gamba appena piegata' },
      { id: 'schienale', label: 'Regola lo schienale', detail: 'I polsi arrivano sopra il volante a braccia distese' },
      { id: 'poggiatesta', label: 'Regola il poggiatesta' },
      { id: 'specchietti', label: 'Regola gli specchietti', detail: 'Interno, sinistro e destro' },
      { id: 'cintura', label: 'Allaccia la cintura' },
      { id: 'folle', label: 'Controlla freno a mano tirato e folle' },
      { id: 'accendi', label: 'Premi la frizione e accendi il motore' },
      { id: 'spie', label: 'Controlla che le spie si spengano' },
    ],
    rules: [
      {
        id: 'giro-fuori',
        before: ['giro'],
        after: ['sali'],
        why: "Il giro intorno all'auto si fa da fuori: da seduto non vedi un ostacolo basso o un bambino dietro l'auto.",
      },
      {
        id: 'sali-prima',
        before: ['sali'],
        after: ['sedile', 'schienale', 'poggiatesta', 'specchietti', 'cintura', 'folle', 'accendi', 'spie'],
        why: 'Tutte le regolazioni e i controlli si fanno da seduto, con la portiera chiusa.',
      },
      {
        id: 'sedile-schienale',
        before: ['sedile'],
        after: ['schienale'],
        why: 'Prima la distanza dai pedali, poi lo schienale: se sposti il sedile cambia anche la posizione delle braccia.',
      },
      {
        id: 'posizione-specchietti',
        before: ['sedile', 'schienale', 'poggiatesta'],
        after: ['specchietti'],
        why: 'Gli specchietti si regolano dalla posizione di guida definitiva: se dopo sposti sedile, schienale o testa, sono da rifare.',
      },
      {
        id: 'sedile-cintura',
        before: ['sedile', 'schienale'],
        after: ['cintura'],
        why: 'La cintura si allaccia a sedile già regolato: se muovi il sedile dopo, la cintura si posiziona male.',
      },
      {
        id: 'regola-prima',
        before: ['specchietti', 'cintura'],
        after: ['accendi'],
        why: "Regolazioni e cintura vanno fatte prima di accendere: a motore acceso l'attenzione deve andare alla strada.",
      },
      {
        id: 'folle-accendi',
        before: ['folle'],
        after: ['accendi'],
        why: "Prima di accendere controlla folle e freno a mano: se l'auto è in marcia, all'accensione può fare un balzo.",
      },
      {
        id: 'spie-dopo',
        before: ['accendi'],
        after: ['spie'],
        why: "Le spie si controllano dopo l'accensione: alcune si accendono per un attimo e devono spegnersi.",
      },
    ],
  },
  {
    id: 'partire',
    title: 'Partire',
    subtitle: 'Dal parcheggio alla strada · 6 passaggi',
    intro: 'Il motore è acceso e sei parcheggiato a destra. Come parti?',
    steps: [
      { id: 'prima', label: 'Premi la frizione e inserisci la prima' },
      { id: 'specchi', label: 'Guarda lo specchietto interno e quello sinistro' },
      { id: 'freccia', label: 'Metti la freccia a sinistra' },
      { id: 'angolo', label: "Controlla l'angolo cieco girando la testa" },
      { id: 'freno', label: 'Togli il freno a mano' },
      { id: 'stacco', label: 'Rilascia la frizione piano e accelera dolcemente' },
    ],
    rules: [
      {
        id: 'specchi-freccia',
        before: ['specchi'],
        after: ['freccia'],
        why: 'Prima guardi negli specchietti, poi segnali: la freccia avvisa gli altri, non ti dà la precedenza.',
      },
      {
        id: 'angolo-specchi',
        before: ['specchi'],
        after: ['angolo'],
        why: "L'angolo cieco completa il controllo degli specchietti: è la zona che negli specchietti non vedi.",
      },
      {
        id: 'ultimo-controllo',
        before: ['angolo', 'freccia'],
        after: ['stacco'],
        why: "Freccia e angolo cieco vanno fatti un attimo prima di muoverti, non dopo essere partito.",
      },
      {
        id: 'marcia-prima',
        before: ['prima'],
        after: ['stacco'],
        why: 'Senza la marcia inserita, rilasciando la frizione non parti.',
      },
      {
        id: 'freno-prima',
        before: ['freno'],
        after: ['stacco'],
        why: 'Se parti con il freno a mano tirato rovini i freni e l\'auto fatica o si spegne.',
      },
    ],
  },
];

export function getOrderExercise(id: string): OrderExercise | undefined {
  return ORDER_EXERCISES.find((e) => e.id === id);
}

export interface OrderResult {
  violated: OrderRule[];
  wrongStepIds: Set<string>;
  passed: number;
  total: number;
  perfect: boolean;
}

export function gradeOrder(exercise: OrderExercise, sequence: string[]): OrderResult {
  const pos = new Map(sequence.map((id, i) => [id, i]));
  const violated: OrderRule[] = [];
  const wrongStepIds = new Set<string>();
  for (const rule of exercise.rules) {
    let ok = true;
    for (const b of rule.before) {
      for (const a of rule.after) {
        const pb = pos.get(b);
        const pa = pos.get(a);
        if (pb === undefined || pa === undefined || pa < pb) {
          ok = false;
          wrongStepIds.add(a);
          wrongStepIds.add(b);
        }
      }
    }
    if (!ok) violated.push(rule);
  }
  const total = exercise.rules.length;
  return { violated, wrongStepIds, passed: total - violated.length, total, perfect: violated.length === 0 };
}

export function shuffleSteps(steps: OrderStep[]): OrderStep[] {
  const a = [...steps];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // evita di proporre l'ordine giusto già pronto
  if (a.every((s, i) => s.id === steps[i].id) && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

// Risultati salvati: miglior punteggio per esercizio.
const RESULTS_KEY = 'pratica_order_results_v1';

export interface StoredOrderResult {
  best: number; // regole rispettate (max)
  total: number;
  perfect: boolean;
  attempts: number;
}

export async function getOrderResults(): Promise<Record<string, StoredOrderResult>> {
  try {
    const raw = await AsyncStorage.getItem(RESULTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveOrderResult(exerciseId: string, result: OrderResult): Promise<void> {
  const all = await getOrderResults();
  const prev = all[exerciseId];
  all[exerciseId] = {
    best: Math.max(prev?.best ?? 0, result.passed),
    total: result.total,
    perfect: (prev?.perfect ?? false) || result.perfect,
    attempts: (prev?.attempts ?? 0) + 1,
  };
  await AsyncStorage.setItem(RESULTS_KEY, JSON.stringify(all));
}
