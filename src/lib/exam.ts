import { getQuestionsByMacroId, getRandomQuestions, Question } from './questions';

// Formato dell'esame di teoria patente B: 30 domande vero/falso, 20 minuti, al massimo 3 errori.
export const EXAM_DURATION_MINUTES = 20;
export const EXAM_DURATION_SECONDS = EXAM_DURATION_MINUTES * 60;
export const EXAM_TOTAL_QUESTIONS = 30;
export const EXAM_MAX_ERRORS = 3;

export interface ExamSession {
  questions: Question[];
  answers: (boolean | null)[];
  startedAt: number;
  finishedAt?: number;
}

const EXAM_DISTRIBUTION = [
  { macroIds: ['la-strada'], count: 7 },
  { macroIds: ['segnali-stradali', 'segnaletica-avanzata'], count: 9 },
  { macroIds: ['manovre'], count: 7 },
  { macroIds: ['il-veicolo'], count: 3 },
  { macroIds: ['documenti-responsabilita'], count: 2 },
  { macroIds: ['salute-ambiente'], count: 2 },
];

export async function buildExamSession(): Promise<Question[]> {
  const selected: Question[] = [];

  for (const group of EXAM_DISTRIBUTION) {
    const pool: Question[] = [];
    for (const macroId of group.macroIds) {
      const qs = await getQuestionsByMacroId(macroId);
      pool.push(...qs);
    }
    selected.push(...getRandomQuestions(pool, group.count));
  }

  return selected.sort(() => Math.random() - 0.5);
}

export function computeExamResult(session: ExamSession): {
  correct: number;
  errors: number;
  passed: boolean;
  unanswered: number;
} {
  let correct = 0;
  let unanswered = 0;

  for (let i = 0; i < session.questions.length; i++) {
    const q = session.questions[i];
    const a = session.answers[i];
    if (a === null || a === undefined) {
      unanswered++;
    } else if (a === q.answer) {
      correct++;
    }
  }

  const errors = session.questions.length - correct;
  return {
    correct,
    errors,
    passed: errors <= EXAM_MAX_ERRORS,
    unanswered,
  };
}
