import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StudyLevel } from '../data/syllabus';
import {
  computeReviewStats,
  mergeReviewsWithSeed,
  type StudentReviewRecord,
} from '../utils/reviews';

const LOCAL_REVIEWS_KEY = 'cmahustle_student_reviews_v1';

function readLocalReviews(): StudentReviewRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StudentReviewRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as StudentReviewRecord).id === 'string' &&
        typeof (item as StudentReviewRecord).authorName === 'string' &&
        typeof (item as StudentReviewRecord).message === 'string' &&
        typeof (item as StudentReviewRecord).rating === 'number',
    );
  } catch {
    return [];
  }
}

function writeLocalReviews(reviews: StudentReviewRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(reviews.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useReviews() {
  const [reviews, setReviews] = useState<StudentReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [staticFallback, setStaticFallback] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/reviews', { cache: 'no-store' });
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.includes('application/json')) {
        setStaticFallback(true);
        setReviews(readLocalReviews());
        return;
      }
      const data = (await response.json()) as { reviews?: StudentReviewRecord[] };
      setStaticFallback(false);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch {
      setStaticFallback(true);
      setReviews(readLocalReviews());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const submitReview = useCallback(
    async (input: {
      authorName: string;
      level: StudyLevel;
      rating: number;
      message: string;
    }): Promise<StudentReviewRecord> => {
      if (staticFallback) {
        const localRecord: StudentReviewRecord = {
          id: `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          authorName: input.authorName,
          level: input.level,
          rating: input.rating,
          message: input.message,
          createdAtMs: Date.now(),
        };
        setReviews((prev) => {
          const next = [localRecord, ...prev];
          writeLocalReviews(next);
          return next;
        });
        return localRecord;
      }

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setStaticFallback(true);
        const localRecord: StudentReviewRecord = {
          id: `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          authorName: input.authorName,
          level: input.level,
          rating: input.rating,
          message: input.message,
          createdAtMs: Date.now(),
        };
        setReviews((prev) => {
          const next = [localRecord, ...prev];
          writeLocalReviews(next);
          return next;
        });
        return localRecord;
      }

      const data = (await response.json()) as { review?: StudentReviewRecord; error?: string };
      if (!response.ok || !data.review) {
        throw new Error(data.error || 'Unable to submit review right now.');
      }

      setReviews((prev) => [data.review!, ...prev]);
      return data.review;
    },
    [staticFallback],
  );

  const allReviews = useMemo(() => mergeReviewsWithSeed(reviews), [reviews]);
  const stats = useMemo(() => computeReviewStats(allReviews), [allReviews]);

  return {
    reviews: allReviews,
    stats,
    loading,
    submitReview,
    reloadReviews: loadReviews,
  };
}
