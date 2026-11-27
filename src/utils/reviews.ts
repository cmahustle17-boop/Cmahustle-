import type { StudyLevel } from '../data/syllabus';

export const REVIEW_NAME_MIN_LENGTH = 2;
export const REVIEW_NAME_MAX_LENGTH = 60;
export const REVIEW_MESSAGE_MIN_LENGTH = 3;
export const REVIEW_MESSAGE_MAX_LENGTH = 500;

export type LevelFilter = 'All' | StudyLevel;

export interface StudentReviewRecord {
  id: string;
  authorName: string;
  level: StudyLevel;
  rating: number;
  message: string;
  createdAtMs: number;
}

export interface ReviewStats {
  totalReviews: number;
  averageRating: number;
}

export function normalizeReviewerName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, ' ').slice(0, REVIEW_NAME_MAX_LENGTH);
}

export function validateReviewInput(
  rawAuthorName: string,
  rawMessage: string,
  rating: number,
):
  | { ok: true; authorName: string; message: string; rating: number }
  | { ok: false; error: string } {
  const authorName = rawAuthorName.trim().replace(/\s+/g, ' ');

  if (authorName.length < REVIEW_NAME_MIN_LENGTH) {
    return {
      ok: false,
      error: `Please enter your name (at least ${REVIEW_NAME_MIN_LENGTH} characters) before writing a review.`,
    };
  }
  if (authorName.length > REVIEW_NAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Name cannot exceed ${REVIEW_NAME_MAX_LENGTH} characters.`,
    };
  }
  if (!/[a-zA-Z0-9\u0900-\u097F]/.test(authorName)) {
    return {
      ok: false,
      error: 'Please enter a valid name with letters or numbers.',
    };
  }

  const normalizedRating = Math.round(rating);
  if (!Number.isInteger(normalizedRating) || normalizedRating < 1 || normalizedRating > 5) {
    return { ok: false, error: 'Please select a star rating between 1 and 5.' };
  }

  const message = rawMessage.trim();
  if (message.length < REVIEW_MESSAGE_MIN_LENGTH) {
    return {
      ok: false,
      error: `Review must be at least ${REVIEW_MESSAGE_MIN_LENGTH} characters long.`,
    };
  }
  if (message.length > REVIEW_MESSAGE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Review cannot exceed ${REVIEW_MESSAGE_MAX_LENGTH} characters.`,
    };
  }

  return {
    ok: true,
    authorName,
    message,
    rating: normalizedRating,
  };
}

export function computeReviewStats(reviews: StudentReviewRecord[]): ReviewStats {
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Math.round((reviews.reduce((sum, item) => sum + item.rating, 0) / totalReviews) * 10) / 10
      : 0;

  return {
    totalReviews,
    averageRating,
  };
}

export function filterReviewsByLevel(
  reviews: StudentReviewRecord[],
  levelFilter: LevelFilter = 'All',
): StudentReviewRecord[] {
  if (levelFilter === 'All') {
    return reviews;
  }
  return reviews.filter((review) => review.level === levelFilter);
}

export function formatRelativeTimestamp(ms: number): string {
  if (!ms || !Number.isFinite(ms)) {
    return 'Just now';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const INITIAL_STUDENT_REVIEWS: StudentReviewRecord[] = [
  {
    id: 'seed_rev_rohan',
    authorName: 'Rohan Deshmukh',
    level: 'Foundation',
    rating: 5,
    message:
      'Paper 1 Business Laws and Contract Act module quizzes helped me revise every section before my Foundation attempt. Check Answer with instant explanation saves so much time.',
    createdAtMs: Date.UTC(2026, 10, 27, 8, 30),
  },
  {
    id: 'seed_rev_ananya',
    authorName: 'Ananya Sharma',
    level: 'Intermediate',
    rating: 5,
    message:
      'All Group I and Group II MQPs and PYQs in one place without any login hassle. Direct Tax and Costing MCQ sets are super useful for last-week revision.',
    createdAtMs: Date.UTC(2026, 10, 27, 4, 15),
  },
  {
    id: 'seed_rev_harshvardhan',
    authorName: 'Harshvardhan Patel',
    level: 'Foundation',
    rating: 5,
    message:
      '70+ chapter quizzes and Paper 2 Accounting practice tests feel just like the real exam screen with the question palette and timer.',
    createdAtMs: Date.UTC(2026, 10, 26, 16, 40),
  },
  {
    id: 'seed_rev_sneha',
    authorName: 'Sneha Kulkarni',
    level: 'Intermediate',
    rating: 4,
    message:
      'Inter Notes and Financial Accounting PYQs are neatly organized paper-by-paper. Switching to Dark Mode at night makes long MCQ sessions much easier on the eyes.',
    createdAtMs: Date.UTC(2026, 10, 26, 7, 20),
  },
  {
    id: 'seed_rev_kunal',
    authorName: 'Kunal Verma',
    level: 'Foundation',
    rating: 5,
    message:
      'Paper 3 Maths and Statistics sets have great previous year questions. Practicing 100 MCQs per topic boosted my speed a lot.',
    createdAtMs: Date.UTC(2026, 10, 25, 14, 10),
  },
  {
    id: 'seed_rev_priya',
    authorName: 'Priya Nair',
    level: 'Intermediate',
    rating: 5,
    message:
      'Corporate Accounting and Auditing MQPs are crisp and accurate. Really appreciate that everything is free and opens instantly.',
    createdAtMs: Date.UTC(2026, 10, 24, 11, 0),
  },
];

export function mergeReviewsWithSeed(
  liveReviews: StudentReviewRecord[],
): StudentReviewRecord[] {
  const seenIds = new Set<string>();
  const combined: StudentReviewRecord[] = [];

  for (const review of [...liveReviews, ...INITIAL_STUDENT_REVIEWS]) {
    if (!seenIds.has(review.id)) {
      seenIds.add(review.id);
      combined.push(review);
    }
  }

  return combined.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

