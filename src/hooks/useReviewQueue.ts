import { useState, useEffect, useCallback } from 'react';
import { MACROS } from '@/constants/macros';
import {
  getQuestionStates,
} from '@/lib/storage';
import { isDueForReview, QuestionState } from '@/lib/progress';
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
  // Domande sbagliate almeno una volta e non ancora dominate: è il numero mostrato come "da ripassare".
  const [errorCount, setErrorCount] = useState(0);

  const loadReviewQueue = useCallback(async () => {
    try {
      const allQuestions = await getAllQuestions();
      const queueItems: ReviewItem[] = [];
      let errors = 0;

      for (const macro of MACROS) {
        const states = await getQuestionStates(macro.id);

        for (const [questionId, state] of Object.entries(states)) {
          if (state.timesWrong > 0 && !state.mastered) errors++;
          if (isDueForReview(state)) {
            const question = allQuestions.find(
              (q) => q.id === parseInt(questionId, 10)
            );

            if (question) {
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
        }
      }

      // Prima le domande sbagliate (le più sbagliate in cima), poi le altre da ripetere
      queueItems.sort((a, b) => (b.state.timesWrong > 0 ? 1 : 0) - (a.state.timesWrong > 0 ? 1 : 0) || b.state.timesWrong - a.state.timesWrong || a.daysUntilReview - b.daysUntilReview);

      setReviewQueue(queueItems);
      setTotalDue(queueItems.length);
      setErrorCount(errors);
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
