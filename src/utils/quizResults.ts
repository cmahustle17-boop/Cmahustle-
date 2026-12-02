import type { StudyLevel } from '../data/syllabus';

export interface ParsedQuizResult {
  correct: number;
  wrong: number;
  skipped: number;
  totalQuestions: number;
  score: number;
  percentage: number;
}

export interface LocalQuizAttemptRecord extends ParsedQuizResult {
  id: string;
  studentName: string;
  quizTitle: string;
  quizFile: string;
  paper: string;
  subjectId: string;
  subSubject: string;
  level: StudyLevel;
  createdAtMs: number;
}

export interface LeaderboardAggregateInput {
  quizzesAttended: number;
  totalCorrect: number;
  totalQuestions: number;
  totalPoints: number;
  bestScorePct: number;
}

export interface LeaderboardAggregateOutput extends LeaderboardAggregateInput {
  averageScorePct: number;
  lastQuizTitle: string;
  lastScoreLabel: string;
}

function clampNonNegativeInt(raw: string | null | undefined, max = 2000): number {
  const num = Number.parseInt(String(raw ?? '').trim(), 10);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(max, num);
}

export function parseQuizResultDomValues(input: {
  correctText?: string | null;
  wrongText?: string | null;
  skippedText?: string | null;
  scoreLineText?: string | null;
  scorePctText?: string | null;
}): ParsedQuizResult | null {
  const correct = clampNonNegativeInt(input.correctText);
  const wrong = clampNonNegativeInt(input.wrongText);
  const skipped = clampNonNegativeInt(input.skippedText);
  const totalQuestions = correct + wrong + skipped;

  if (totalQuestions < 1 || totalQuestions > 2000) {
    return null;
  }

  let score = correct;
  if (input.scoreLineText) {
    const match = input.scoreLineText.match(/Score:\s*([0-9]+(?:\.[0-9]+)?)\s*\/\s*([0-9]+)/i);
    if (match) {
      const parsedScore = Number(match[1]);
      if (Number.isFinite(parsedScore) && parsedScore >= 0) {
        score = Math.min(totalQuestions, Math.round(parsedScore * 100) / 100);
      }
    }
  }

  let percentage = Math.round((score / totalQuestions) * 100);
  if (input.scorePctText) {
    const pctMatch = input.scorePctText.match(/([0-9]+(?:\.[0-9]+)?)\s*%/);
    if (pctMatch) {
      const parsedPct = Number(pctMatch[1]);
      if (Number.isFinite(parsedPct)) {
        percentage = Math.max(0, Math.min(100, Math.round(parsedPct)));
      }
    }
  }

  return {
    correct,
    wrong,
    skipped,
    totalQuestions,
    score,
    percentage: Math.max(0, Math.min(100, percentage)),
  };
}

export function computeNextLeaderboardStats(
  existing: LeaderboardAggregateInput,
  attempt: ParsedQuizResult,
  quizTitle: string,
): LeaderboardAggregateOutput {
  const prevAttended = Math.max(0, Math.floor(existing.quizzesAttended));
  const prevCorrect = Math.max(0, Math.floor(existing.totalCorrect));
  const prevQuestions = Math.max(0, Math.floor(existing.totalQuestions));
  const prevPoints = Math.max(0, Number(existing.totalPoints) || 0);
  const prevBest = Math.max(0, Math.min(100, Number(existing.bestScorePct) || 0));

  const quizzesAttended = prevAttended + 1;
  const totalCorrect = prevCorrect + attempt.correct;
  const totalQuestions = prevQuestions + attempt.totalQuestions;
  const totalPoints = Math.round((prevPoints + attempt.score) * 100) / 100;
  const averageScorePct =
    totalQuestions > 0
      ? Math.max(0, Math.min(100, Math.round((totalPoints / totalQuestions) * 1000) / 10))
      : 0;
  const bestScorePct = Math.max(prevBest, attempt.percentage);

  return {
    quizzesAttended,
    totalCorrect,
    totalQuestions,
    totalPoints,
    averageScorePct,
    bestScorePct,
    lastQuizTitle: quizTitle.trim().slice(0, 180),
    lastScoreLabel: `${attempt.score} / ${attempt.totalQuestions}`.slice(0, 40),
  };
}

export interface RankableLeaderboardEntry {
  uid: string;
  displayName: string;
  level: StudyLevel;
  quizzesAttended: number;
  totalPoints: number;
  averageScorePct: number;
  bestScorePct: number;
  updatedAtMs?: number;
}

export function sortLeaderboardEntries<T extends RankableLeaderboardEntry>(entries: T[]): T[] {
  return entries
    .filter((entry) => entry.quizzesAttended > 0)
    .slice()
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.averageScorePct !== a.averageScorePct) {
        return b.averageScorePct - a.averageScorePct;
      }
      if (b.quizzesAttended !== a.quizzesAttended) {
        return b.quizzesAttended - a.quizzesAttended;
      }
      if (b.bestScorePct !== a.bestScorePct) {
        return b.bestScorePct - a.bestScorePct;
      }
      return (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0);
    });
}

export function filterLeaderboardByLevel<T extends { level: StudyLevel }>(
  entries: T[],
  filter: 'All' | StudyLevel,
): T[] {
  if (filter === 'All') {
    return entries;
  }
  return entries.filter((entry) => entry.level === filter);
}

export function sanitizeStudentDisplayName(raw: unknown, fallback = 'CMA Student'): string {
  const cleaned = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  if (!cleaned) {
    return fallback.slice(0, 80);
  }
  return cleaned.slice(0, 80);
}

