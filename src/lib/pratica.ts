import AsyncStorage from '@react-native-async-storage/async-storage';

// Esercizi "metti in ordine" della scheda Pratica.
// La correzione non pretende un'unica sequenza: controlla solo le regole di precedenza
// che contano davvero. Dove l'ordine è indifferente non c'è regola.
// Passaggi e spiegazioni verificati il 7/12/2026 su circolare MIT 7456/2017, programma d'esame
// (Portale dell'Automobilista), art. 154 CdS e guide di autoscuola (Quattroruote, ACI, SicurAUTO).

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
    subtitle: 'Auto con cambio manuale · 11 passaggi',
    intro: "Sei davanti all'auto. Tocca i passaggi nell'ordine in cui li faresti.",
    badgeId: 'pronto-partire',
    steps: [
      { id: 'giro', label: "Fai un giro intorno all'auto", detail: 'Niente ostacoli o bambini vicino, gomme a posto' },
      { id: 'sali', label: 'Sali e controlla che le porte siano chiuse', detail: 'Anche le altre porte e il bagagliaio' },
      { id: 'sedile', label: 'Regola il sedile', detail: 'Frizione a fondo con la gamba appena piegata, seduta alta quanto basta per vedere bene' },
      { id: 'schienale', label: 'Regola lo schienale', detail: 'Spalle appoggiate: i polsi arrivano sopra il volante a braccia distese' },
      { id: 'volante', label: 'Regola il volante (se si può)', detail: 'Braccia leggermente piegate, almeno 35-40 cm tra petto e volante' },
      { id: 'poggiatesta', label: 'Regola il poggiatesta', detail: 'La parte alta all\'altezza della cima della testa' },
      { id: 'specchietti', label: 'Regola gli specchietti', detail: 'Interno: tutto il lunotto. Laterali: vedi appena il fianco della tua auto' },
      { id: 'cintura', label: 'Allaccia la cintura', detail: 'Sulla spalla e sul bacino, non sul collo né sulla pancia' },
      { id: 'folle', label: 'Controlla freno a mano tirato e folle' },
      { id: 'accendi', label: 'Premi la frizione e accendi il motore', detail: 'Con la chiave o il pulsante' },
      { id: 'spie', label: 'Controlla le spie', detail: 'Quelle di guasto si spengono; quella del freno a mano resta accesa' },
    ],
    rules: [
      {
        id: 'giro-fuori',
        before: ['giro'],
        after: ['sali'],
        why: "Il giro intorno all'auto si fa da fuori: da seduto non vedi un ostacolo basso o un bambino vicino all'auto. È una buona abitudine.",
      },
      {
        id: 'sali-prima',
        before: ['sali'],
        after: ['sedile', 'schienale', 'volante', 'poggiatesta', 'specchietti', 'cintura', 'folle', 'accendi', 'spie'],
        why: 'Tutte le regolazioni e i controlli si fanno da seduto, con le porte chiuse.',
      },
      {
        id: 'sedile-schienale',
        before: ['sedile'],
        after: ['schienale'],
        why: 'Prima la distanza dai pedali, poi lo schienale: se sposti il sedile cambia anche la posizione delle braccia.',
      },
      {
        id: 'posizione-specchietti',
        before: ['sedile', 'schienale'],
        after: ['specchietti'],
        why: 'Gli specchietti si regolano quando sei già seduto nella posizione giusta: se dopo sposti il sedile o lo schienale cambia la posizione dei tuoi occhi e devi rifarli. Il volante invece non sposta la testa.',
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
        why: 'Sedile, specchietti e cintura si sistemano da fermo, prima di partire: mentre guidi non devi più toccarli. All\'esame l\'esaminatore lo guarda subito. (Se sedile o specchietti sono elettrici basta il quadro acceso.)',
      },
      {
        id: 'folle-accendi',
        before: ['folle'],
        after: ['accendi'],
        why: "Prima di accendere controlla folle e freno a mano: se l'auto è in marcia, all'accensione può fare un balzo in avanti.",
      },
      {
        id: 'spie-dopo',
        before: ['accendi'],
        after: ['spie'],
        why: "Quando giri la chiave le spie si accendono tutte per un attimo: è un test. Dopo l'avvio quelle di guasto (olio, batteria, motore) devono spegnersi; quella del freno a mano resta accesa finché non lo togli.",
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
      { id: 'freno', label: 'Togli il freno a mano', detail: 'Tenendo la frizione premuta' },
      { id: 'specchi', label: 'Guarda lo specchietto interno e quello sinistro' },
      { id: 'freccia', label: 'Metti la freccia a sinistra' },
      { id: 'angolo', label: "Gira la testa e controlla l'angolo cieco" },
      { id: 'stacco', label: 'Se la strada è libera, rilascia piano la frizione e accelera', detail: 'Dai la precedenza a chi sta arrivando' },
    ],
    rules: [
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
        why: "Il freno a mano va tolto prima di lasciare la frizione: se parti con il freno a mano tirato rovini i freni e l'auto fatica o si spegne.",
      },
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
        before: ['freccia', 'angolo'],
        after: ['stacco'],
        why: 'Freccia e angolo cieco si fanno prima di muoverti, non dopo essere partito. La freccia va messa con un po\' di anticipo; poi dai la precedenza a chi sta già passando.',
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
