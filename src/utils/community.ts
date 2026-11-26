import type { StudyLevel } from '../data/syllabus';

// Shared validation bounds synchronized between frontend and server database
export const DISPLAY_NAME_MAX_LENGTH = 80;
export const FEEDBACK_MIN_LENGTH = 3;
export const FEEDBACK_MAX_LENGTH = 500;
export const QUIZ_TITLE_MAX_LENGTH = 180;
export const QUIZ_FILE_MAX_LENGTH = 240;
export const PAPER_MAX_LENGTH = 140;
export const SUBJECT_ID_MAX_LENGTH = 64;
export const SUB_SUBJECT_MAX_LENGTH = 80;
export const SCORE_LABEL_MAX_LENGTH = 40;
export const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export type LevelFilter = 'All' | StudyLevel;

export interface LeaderboardEntryRecord {
  uid: string;
  displayName: string;
  level: StudyLevel;
  quizzesAttended: number;
  totalCorrect: number;
  totalQuestions: number;
  totalPoints: number;
  averageScorePct: number;
  bestScorePct: number;
  lastQuizTitle: string;
  lastScoreLabel: string;
  isPublic: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface QuizAttemptRecord {
  id: string;
  uid: string;
  studentName: string;
  quizTitle: string;
  quizFile: string;
  paper: string;
  subjectId: string;
  subSubject: string;
  level: StudyLevel;
  correct: number;
  wrong: number;
  skipped: number;
  totalQuestions: number;
  score: number;
  percentage: number;
  isPublic: boolean;
  createdAtMs: number;
}

export interface StudentFeedbackRecord {
  id: string;
  uid: string;
  authorName: string;
  level: StudyLevel;
  rating: number;
  message: string;
  isPublic: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  username: string;
  level: StudyLevel;
  visitCount: number;
  createdAtMs: number;
  lastSeenAtMs: number;
}

export interface ParsedQuizResult {
  correct: number;
  wrong: number;
  skipped: number;
  totalQuestions: number;
  score: number;
  percentage: number;
}

export interface CommunityOverviewStats {
  totalStudents: number;
  totalVisits: number;
  totalAttempts: number;
  totalFeedbacks: number;
  averageRating: number;
}

export function clampString(value: string, maxLength: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return fallback;
  }
  return trimmed.slice(0, maxLength);
}

export function sanitizeDisplayName(name: string | null | undefined, username?: string | null): string {
  const clean = clampString(name ?? '', DISPLAY_NAME_MAX_LENGTH);
  if (clean) {
    return clean;
  }
  if (username) {
    const cleanHandle = username.trim();
    if (cleanHandle) {
      return cleanHandle.slice(0, DISPLAY_NAME_MAX_LENGTH);
    }
  }
  return 'CMA Student';
}

export function formatScoreLabel(score: number, totalQuestions: number, percentage: number): string {
  const roundedScore = Math.round(score * 100) / 100;
  const roundedPct = Math.max(0, Math.min(100, Math.round(percentage)));
  return `${roundedScore} / ${totalQuestions} (${roundedPct}%)`.slice(0, SCORE_LABEL_MAX_LENGTH);
}

export function computeUpdatedLeaderboardStats(
  current: Pick<
    LeaderboardEntryRecord,
    'quizzesAttended' | 'totalCorrect' | 'totalQuestions' | 'totalPoints' | 'bestScorePct'
  > | null,
  attempt: ParsedQuizResult & { quizTitle: string },
) {
  const prevAttended = current?.quizzesAttended ?? 0;
  const prevCorrect = current?.totalCorrect ?? 0;
  const prevQuestions = current?.totalQuestions ?? 0;
  const prevPoints = current?.totalPoints ?? 0;
  const prevBest = current?.bestScorePct ?? 0;

  const quizzesAttended = prevAttended + 1;
  const totalCorrect = prevCorrect + attempt.correct;
  const totalQuestions = prevQuestions + attempt.totalQuestions;
  const totalPoints = Math.round((prevPoints + Math.max(0, attempt.score)) * 100) / 100;
  const averageScorePct =
    totalQuestions > 0
      ? Math.max(0, Math.min(100, Math.round((totalPoints / totalQuestions) * 1000) / 10))
      : 0;
  const bestScorePct = Math.max(
    prevBest,
    Math.max(0, Math.min(100, Math.round(attempt.percentage * 10) / 10)),
  );

  return {
    quizzesAttended,
    totalCorrect,
    totalQuestions,
    totalPoints,
    averageScorePct,
    bestScorePct,
    lastQuizTitle: clampString(attempt.quizTitle, QUIZ_TITLE_MAX_LENGTH, 'Practice Quiz'),
    lastScoreLabel: formatScoreLabel(attempt.score, attempt.totalQuestions, attempt.percentage),
  };
}

export function rankLeaderboardEntries(
  entries: LeaderboardEntryRecord[],
  levelFilter: LevelFilter = 'All',
): LeaderboardEntryRecord[] {
  const filtered =
    levelFilter === 'All' ? entries : entries.filter((entry) => entry.level === levelFilter);

  return [...filtered].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    if (b.averageScorePct !== a.averageScorePct) {
      return b.averageScorePct - a.averageScorePct;
    }
    if (b.bestScorePct !== a.bestScorePct) {
      return b.bestScorePct - a.bestScorePct;
    }
    if (b.quizzesAttended !== a.quizzesAttended) {
      return b.quizzesAttended - a.quizzesAttended;
    }
    return a.displayName.localeCompare(b.displayName);
  });
}

export function computeCommunityOverview(
  leaderboard: LeaderboardEntryRecord[],
  feedbackList: StudentFeedbackRecord[],
  siteVisits: number,
  attemptsCount?: number,
): CommunityOverviewStats {
  const totalStudents = leaderboard.length;
  const sumAttended = leaderboard.reduce((sum, entry) => sum + entry.quizzesAttended, 0);
  const totalAttempts = typeof attemptsCount === 'number' ? Math.max(attemptsCount, sumAttended) : sumAttended;
  const totalVisits = Math.max(siteVisits, totalStudents);
  const totalFeedbacks = feedbackList.length;
  const averageRating =
    totalFeedbacks > 0
      ? Math.round((feedbackList.reduce((sum, item) => sum + item.rating, 0) / totalFeedbacks) * 10) /
        10
      : 0;

  return {
    totalStudents,
    totalVisits,
    totalAttempts,
    totalFeedbacks,
    averageRating,
  };
}

export function validateFeedbackInput(
  rawMessage: string,
  rating: number,
): { ok: true; message: string; rating: number } | { ok: false; error: string } {
  const trimmed = rawMessage.trim();
  const normalizedRating = Math.round(rating);

  if (!Number.isInteger(normalizedRating) || normalizedRating < 1 || normalizedRating > 5) {
    return { ok: false, error: 'Please select a star rating between 1 and 5.' };
  }
  if (trimmed.length < FEEDBACK_MIN_LENGTH) {
    return {
      ok: false,
      error: `Feedback must be at least ${FEEDBACK_MIN_LENGTH} characters long.`,
    };
  }
  if (trimmed.length > FEEDBACK_MAX_LENGTH) {
    return {
      ok: false,
      error: `Feedback cannot exceed ${FEEDBACK_MAX_LENGTH} characters.`,
    };
  }

  return { ok: true, message: trimmed, rating: normalizedRating };
}

export function parseOfflineQuizValues(values: {
  correctText: string;
  wrongText: string;
  skippedText: string;
  scoreLineText: string;
  scorePctText: string;
}): ParsedQuizResult | null {
  const correct = Number.parseInt(values.correctText.trim(), 10);
  const wrong = Number.parseInt(values.wrongText.trim(), 10);
  const skipped = Number.parseInt(values.skippedText.trim(), 10);

  if (
    !Number.isFinite(correct) ||
    !Number.isFinite(wrong) ||
    !Number.isFinite(skipped) ||
    correct < 0 ||
    wrong < 0 ||
    skipped < 0
  ) {
    return null;
  }

  const totalQuestions = correct + wrong + skipped;
  if (totalQuestions <= 0) {
    return null;
  }

  let score = correct;
  const scoreMatch = values.scoreLineText.match(/Score:\s*([+-]?\d+(?:\.\d+)?)\s*\/\s*(\d+)/i);
  if (scoreMatch) {
    const parsedScore = Number.parseFloat(scoreMatch[1]);
    if (Number.isFinite(parsedScore)) {
      score = Math.max(0, Math.min(totalQuestions, parsedScore));
    }
  }

  let percentage = Math.round((score / totalQuestions) * 100);
  const pctMatch = values.scorePctText.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pctMatch) {
    const parsedPct = Number.parseFloat(pctMatch[1]);
    if (Number.isFinite(parsedPct)) {
      percentage = Math.max(0, Math.min(100, Math.round(parsedPct)));
    }
  }

  return {
    correct,
    wrong,
    skipped,
    totalQuestions,
    score: Math.round(score * 100) / 100,
    percentage,
  };
}

export function parseInlineScoreText(scoreText: string): ParsedQuizResult | null {
  // Format: "Score: 4 / 5 (5 answered)"
  const match = scoreText.match(
    /Score:\s*(\d+)\s*\/\s*(\d+)\s*\((\d+)\s*answered\)/i,
  );
  if (!match) {
    return null;
  }

  const correct = Number.parseInt(match[1], 10);
  const totalQuestions = Number.parseInt(match[2], 10);
  const answered = Number.parseInt(match[3], 10);

  if (
    !Number.isFinite(correct) ||
    !Number.isFinite(totalQuestions) ||
    !Number.isFinite(answered) ||
    totalQuestions <= 0 ||
    answered <= 0
  ) {
    return null;
  }

  const boundedCorrect = Math.max(0, Math.min(totalQuestions, correct));
  const boundedAnswered = Math.max(boundedCorrect, Math.min(totalQuestions, answered));
  const wrong = Math.max(0, boundedAnswered - boundedCorrect);
  const skipped = Math.max(0, totalQuestions - boundedAnswered);
  const percentage = Math.round((boundedCorrect / totalQuestions) * 100);

  return {
    correct: boundedCorrect,
    wrong,
    skipped,
    totalQuestions,
    score: boundedCorrect,
    percentage,
  };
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
