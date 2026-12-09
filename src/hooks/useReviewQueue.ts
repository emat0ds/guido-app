import { useState, useEffect, useCallback } from 'react';
import { MACROS } from '@/constants/macros';
import {
  getQuestionStates,
} from '@/lib/storage';
import { QuestionState } from '@/lib/progress';
import { Question } from '@/lib/questions';
import { getAllQuestions } from '@/lib/questions';

export interface ReviewItem {
  question: Question;
  state: QuestionState;
  daysUntilReview: number;
}

export function useReviewQueue(refreshKey?: number) {
  const [reviewQueue, setReviewQueue] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalDue, setTotalDue] = useState(0);
  // Domande sbagliate e non ancora recuperate: è il numero mostrato come "da ripassare"
  // ed è anche la lunghezza della sessione di ripasso.
  const [errorCount, setErrorCount] = useState(0);

  const loadReviewQueue = useCallback(async () => {
    try {
      const allQuestions = await getAllQuestions();
      const queueItems: ReviewItem[] = [];

      // Il ripasso contiene SOLO le domande sbagliate e non ancora recuperate (decisione utente
      // del 9 dic: niente ripassi da mille domande). Così il numero mostrato in Teoria e in
      // Progressi è esattamente la lunghezza della sessione.
      for (const macro of MACROS) {
        const states = await getQuestionStates(macro.id);

        for (const [questionId, state] of Object.entries(states)) {
          if (state.timesWrong === 0 || state.mastered) continue;

          const question = allQuestions.find((q) => q.id === parseInt(questionId, 10));
          if (!question) continue;

          const daysUntilReview = Math.ceil(
            (state.nextReview - Date.now()) / (1000 * 60 * 60 * 24)
          );

          queueItems.push({
            question,
            state,
            daysUntilReview: Math.max(0, daysUntilReview),
          });
        }
      }

      // Prima quelle già da rivedere, poi le più sbagliate.
      queueItems.sort(
        (a, b) => a.daysUntilReview - b.daysUntilReview || b.state.timesWrong - a.state.timesWrong
      );

      setReviewQueue(queueItems);
      setTotalDue(queueItems.length);
      setErrorCount(queueItems.length);
    } catch (error) {
      console.error('Error loading review queue:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviewQueue();
  }, [loadReviewQueue, refreshKey]);

  const refreshQueue = useCallback(async () => {
    setLoading(true);
    await loadReviewQueue();
  }, [loadReviewQueue]);

  return {
    reviewQueue,
    loading,
    totalDue,
    errorCount,
    refreshQueue,
  };
}
