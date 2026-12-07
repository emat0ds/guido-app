/**
 * Genera il testo che Guido dice all'utente nella schermata Progressi.
 * Tono: istruttore di scuola guida — diretto, incoraggiante, mai robotico.
 * Nessuna chiamata API: tutto calcolato localmente dai dati reali.
 */

import { MACROS } from '@/constants/macros';

// Tutte le domande ministeriali (somma delle macro-aree).
const TOTAL_QUESTIONS = MACROS.reduce((sum, m) => sum + m.totalQuestions, 0);

export interface GuidoSummaryInput {
  globalAccuracy: number;          // 0-100
  totalAnswered: number;           // domande viste almeno una volta
  masteredCount: number;           // domande dominate
  streak: number;                  // giorni consecutivi
  weeklyAvgMinutes: number;        // media minuti/giorno ultimi 7gg
  weeklyAvgQuestions: number;      // media domande/giorno ultimi 7gg
  strongestMacroTitle?: string;    // area con accuratezza più alta
  weakestMacroTitle?: string;      // area con accuratezza più bassa
  readinessScore: number;          // 0-100
  lastExamScore?: number;          // es. 28/30
  lastExamPassed?: boolean;
}

export function generateGuidoSummary(p: GuidoSummaryInput): string {
  // Al massimo due frasi brevi: com'è l'accuratezza + la cosa più utile da fare adesso.
  if (p.totalAnswered === 0) {
    return "Ciao! Inizia una lezione e torna qui: ti dico io come stai andando.";
  }

  const acc = p.globalAccuracy;
  const all = acc === 1 || acc === 8 || acc === 11 || (acc >= 80 && acc <= 89) ? "all'" : 'al ';
  let first: string;
  if (acc >= 85) first = `Rispondi giusto ${all}${acc}% delle domande: ottimo.`;
  else if (acc >= 70) first = `Rispondi giusto ${all}${acc}% delle domande: buona strada.`;
  else if (acc >= 55) first = `Rispondi giusto ${all}${acc}% delle domande: ci arriviamo.`;
  else first = `Rispondi giusto ${all}${acc}% delle domande: all'inizio è normale.`;

  let second = '';
  const weeksEstimate = estimateWeeksToExam(p);
  if (p.readinessScore >= 85) {
    second = "Sei pronto: puoi prenotare l'esame.";
  } else if (p.lastExamScore !== undefined && p.lastExamPassed === false) {
    second = `All'ultimo simulato hai fatto ${p.lastExamScore}/30: rivedi gli errori e riprova.`;
  } else if (p.weakestMacroTitle && p.weakestMacroTitle !== p.strongestMacroTitle) {
    second = `Il punto debole è ${p.weakestMacroTitle}: 10 minuti al giorno lì e ci arriviamo.`;
  } else if (p.weeklyAvgMinutes < 5 && p.weeklyAvgQuestions > 0) {
    second = 'Bastano 15 minuti al giorno per vedere la prontezza salire.';
  } else if (weeksEstimate !== null && weeksEstimate <= 4) {
    second = weeksEstimate <= 1
      ? "Con questo ritmo, in una settimana circa sei pronto per l'esame."
      : `Con questo ritmo, in circa ${weeksEstimate} settimane sei pronto per l'esame.`;
  }

  return second ? `${first} ${second}` : first;
}

function estimateWeeksToExam(p: GuidoSummaryInput): number | null {
  if (p.weeklyAvgQuestions <= 0) return null;

  const questionsLeft = TOTAL_QUESTIONS - p.totalAnswered;
  if (questionsLeft <= 0) return 1; // già visto tutto, manca solo accuratezza

  // Quanti giorni per coprire le domande mancanti
  const daysTocover = questionsLeft / p.weeklyAvgQuestions;

  // Se l'accuratezza è bassa, ci vuole più tempo per le revisioni
  const accuracyMultiplier = p.globalAccuracy < 70 ? 1.6 : p.globalAccuracy < 80 ? 1.2 : 1.0;

  const estimatedDays = Math.ceil(daysTocover * accuracyMultiplier);
  return Math.max(1, Math.ceil(estimatedDays / 7));
}
