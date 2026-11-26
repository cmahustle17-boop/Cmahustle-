import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { StudyLevel } from '../src/data/syllabus.ts';
import {
  clampString,
  computeUpdatedLeaderboardStats,
  PAPER_MAX_LENGTH,
  QUIZ_FILE_MAX_LENGTH,
  QUIZ_TITLE_MAX_LENGTH,
  SUB_SUBJECT_MAX_LENGTH,
  SUBJECT_ID_MAX_LENGTH,
  type LeaderboardEntryRecord,
  type ParsedQuizResult,
  type QuizAttemptRecord,
  type StudentFeedbackRecord,
  type UserProfileRecord,
} from '../src/utils/community.ts';

export class CommunityDatabase {
  private readonly db: DatabaseSync;

  constructor(dbPath = path.resolve(process.cwd(), 'data', 'cmahustle.db')) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        level TEXT NOT NULL CHECK(level IN ('Foundation', 'Intermediate')),
        password_hash TEXT NOT NULL,
        visit_count INTEGER NOT NULL DEFAULT 1,
        created_at_ms INTEGER NOT NULL,
        last_seen_at_ms INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_students_display_name_lower ON students(LOWER(display_name));

      CREATE TABLE IF NOT EXISTS leaderboard (
        uid TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
        display_name TEXT NOT NULL,
        level TEXT NOT NULL CHECK(level IN ('Foundation', 'Intermediate')),
        quizzes_attended INTEGER NOT NULL DEFAULT 0,
        total_correct INTEGER NOT NULL DEFAULT 0,
        total_questions INTEGER NOT NULL DEFAULT 0,
        total_points REAL NOT NULL DEFAULT 0,
        average_score_pct REAL NOT NULL DEFAULT 0,
        best_score_pct REAL NOT NULL DEFAULT 0,
        last_quiz_title TEXT NOT NULL DEFAULT '',
        last_score_label TEXT NOT NULL DEFAULT '',
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS quiz_attempts (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        student_name TEXT NOT NULL,
        quiz_title TEXT NOT NULL,
        quiz_file TEXT NOT NULL,
        paper TEXT NOT NULL,
        subject_id TEXT NOT NULL,
        sub_subject TEXT NOT NULL,
        level TEXT NOT NULL CHECK(level IN ('Foundation', 'Intermediate')),
        correct INTEGER NOT NULL,
        wrong INTEGER NOT NULL,
        skipped INTEGER NOT NULL,
        total_questions INTEGER NOT NULL,
        score REAL NOT NULL,
        percentage REAL NOT NULL,
        created_at_ms INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_quiz_attempts_created ON quiz_attempts(created_at_ms DESC);

      CREATE TABLE IF NOT EXISTS feedback (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        author_name TEXT NOT NULL,
        level TEXT NOT NULL CHECK(level IN ('Foundation', 'Intermediate')),
        rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
        message TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at_ms DESC);

      CREATE TABLE IF NOT EXISTS site_stats (
        key TEXT PRIMARY KEY,
        total_visits INTEGER NOT NULL DEFAULT 0,
        updated_at_ms INTEGER NOT NULL
      );

      INSERT OR IGNORE INTO site_stats (key, total_visits, updated_at_ms)
      VALUES ('overview', 0, 0);

      CREATE TABLE IF NOT EXISTS system_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  private runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  getCommunitySnapshot(): {
    leaderboard: LeaderboardEntryRecord[];
    attempts: QuizAttemptRecord[];
    feedbackList: StudentFeedbackRecord[];
    totalVisits: number;
  } {
    const lbRows = this.db
      .prepare(
        `SELECT uid, display_name, level, quizzes_attended, total_correct, total_questions,
                total_points, average_score_pct, best_score_pct, last_quiz_title,
                last_score_label, created_at_ms, updated_at_ms
         FROM leaderboard
         ORDER BY total_points DESC, average_score_pct DESC, best_score_pct DESC
         LIMIT 200`,
      )
      .all() as Array<Record<string, unknown>>;

    const attemptRows = this.db
      .prepare(
        `SELECT id, uid, student_name, quiz_title, quiz_file, paper, subject_id, sub_subject,
                level, correct, wrong, skipped, total_questions, score, percentage, created_at_ms
         FROM quiz_attempts
         ORDER BY created_at_ms DESC
         LIMIT 200`,
      )
      .all() as Array<Record<string, unknown>>;

    const feedbackRows = this.db
      .prepare(
        `SELECT id, uid, author_name, level, rating, message, created_at_ms, updated_at_ms
         FROM feedback
         ORDER BY created_at_ms DESC
         LIMIT 150`,
      )
      .all() as Array<Record<string, unknown>>;

    const statsRow = this.db
      .prepare(`SELECT total_visits FROM site_stats WHERE key = 'overview'`)
      .get() as { total_visits?: number } | undefined;

    return {
      leaderboard: lbRows.map((row) => ({
        uid: String(row.uid),
        displayName: String(row.display_name),
        level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
        quizzesAttended: Number(row.quizzes_attended ?? 0),
        totalCorrect: Number(row.total_correct ?? 0),
        totalQuestions: Number(row.total_questions ?? 0),
        totalPoints: Number(row.total_points ?? 0),
        averageScorePct: Number(row.average_score_pct ?? 0),
        bestScorePct: Number(row.best_score_pct ?? 0),
        lastQuizTitle: String(row.last_quiz_title ?? ''),
        lastScoreLabel: String(row.last_score_label ?? ''),
        isPublic: true,
        createdAtMs: Number(row.created_at_ms ?? 0),
        updatedAtMs: Number(row.updated_at_ms ?? 0),
      })),
      attempts: attemptRows.map((row) => ({
        id: String(row.id),
        uid: String(row.uid),
        studentName: String(row.student_name),
        quizTitle: String(row.quiz_title),
        quizFile: String(row.quiz_file),
        paper: String(row.paper),
        subjectId: String(row.subject_id),
        subSubject: String(row.sub_subject),
        level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
        correct: Number(row.correct ?? 0),
        wrong: Number(row.wrong ?? 0),
        skipped: Number(row.skipped ?? 0),
        totalQuestions: Number(row.total_questions ?? 0),
        score: Number(row.score ?? 0),
        percentage: Number(row.percentage ?? 0),
        isPublic: true,
        createdAtMs: Number(row.created_at_ms ?? 0),
      })),
      feedbackList: feedbackRows.map((row) => ({
        id: String(row.id),
        uid: String(row.uid),
        authorName: String(row.author_name),
        level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
        rating: Number(row.rating ?? 5),
        message: String(row.message ?? ''),
        isPublic: true,
        createdAtMs: Number(row.created_at_ms ?? 0),
        updatedAtMs: Number(row.updated_at_ms ?? 0),
      })),
      totalVisits: Number(statsRow?.total_visits ?? 0),
    };
  }

  registerStudent(input: {
    displayName: string;
    username: string;
    passwordHash: string;
    level: StudyLevel;
  }): { ok: true; profile: UserProfileRecord } | { ok: false; code: 'USERNAME_TAKEN' } {
    return this.runInTransaction(() => {
      const existing = this.db
        .prepare(`SELECT id FROM students WHERE username = ?`)
        .get(input.username) as { id?: string } | undefined;

      if (existing?.id) {
        return { ok: false as const, code: 'USERNAME_TAKEN' as const };
      }

      const now = Date.now();
      const uid = `stu_${crypto.randomUUID().replace(/-/g, '')}`;

      this.db
        .prepare(
          `INSERT INTO students (id, username, display_name, level, password_hash, visit_count, created_at_ms, last_seen_at_ms)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .run(uid, input.username, input.displayName, input.level, input.passwordHash, now, now);

      this.db
        .prepare(
          `INSERT INTO leaderboard (
            uid, display_name, level, quizzes_attended, total_correct, total_questions,
            total_points, average_score_pct, best_score_pct, last_quiz_title,
            last_score_label, created_at_ms, updated_at_ms
          ) VALUES (?, ?, ?, 0, 0, 0, 0, 0, 0, '', '', ?, ?)`,
        )
        .run(uid, input.displayName, input.level, now, now);

      this.db
        .prepare(
          `UPDATE site_stats
           SET total_visits = total_visits + 1, updated_at_ms = ?
           WHERE key = 'overview'`,
        )
        .run(now);

      return {
        ok: true as const,
        profile: {
          uid,
          displayName: input.displayName,
          username: input.username,
          level: input.level,
          visitCount: 1,
          createdAtMs: now,
          lastSeenAtMs: now,
        },
      };
    });
  }

  authenticateStudent(input: {
    identifier: string;
    password: string;
    verifyPasswordFn: (password: string, hash: string) => boolean;
  }):
    | { ok: true; profile: UserProfileRecord }
    | { ok: false; code: 'INVALID_CREDENTIALS' | 'AMBIGUOUS_NAME' } {
    const normalized = input.identifier.trim().toLowerCase();
    const byUsername = this.db
      .prepare(
        `SELECT id, username, display_name, level, password_hash, visit_count, created_at_ms, last_seen_at_ms
         FROM students
         WHERE username = ?`,
      )
      .get(normalized) as Record<string, unknown> | undefined;

    let candidate: Record<string, unknown> | undefined = byUsername;

    if (!candidate) {
      const byNameMatches = this.db
        .prepare(
          `SELECT id, username, display_name, level, password_hash, visit_count, created_at_ms, last_seen_at_ms
           FROM students
           WHERE LOWER(display_name) = ?`,
        )
        .all(normalized) as Array<Record<string, unknown>>;

      if (byNameMatches.length > 1) {
        return { ok: false, code: 'AMBIGUOUS_NAME' };
      }
      candidate = byNameMatches[0];
    }

    if (!candidate || !input.verifyPasswordFn(input.password, String(candidate.password_hash ?? ''))) {
      return { ok: false, code: 'INVALID_CREDENTIALS' };
    }

    const uid = String(candidate.id);
    const now = Date.now();
    const nextVisitCount = Number(candidate.visit_count ?? 0) + 1;

    this.runInTransaction(() => {
      this.db
        .prepare(`UPDATE students SET visit_count = ?, last_seen_at_ms = ? WHERE id = ?`)
        .run(nextVisitCount, now, uid);
      this.db
        .prepare(`UPDATE site_stats SET total_visits = total_visits + 1, updated_at_ms = ? WHERE key = 'overview'`)
        .run(now);
    });

    return {
      ok: true,
      profile: {
        uid,
        displayName: String(candidate.display_name),
        username: String(candidate.username),
        level: candidate.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
        visitCount: nextVisitCount,
        createdAtMs: Number(candidate.created_at_ms ?? now),
        lastSeenAtMs: now,
      },
    };
  }

  getStudentProfile(uid: string): UserProfileRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, username, display_name, level, visit_count, created_at_ms, last_seen_at_ms
         FROM students
         WHERE id = ?`,
      )
      .get(uid) as Record<string, unknown> | undefined;

    if (!row) {
      return null;
    }

    return {
      uid: String(row.id),
      displayName: String(row.display_name),
      username: String(row.username),
      level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
      visitCount: Number(row.visit_count ?? 1),
      createdAtMs: Number(row.created_at_ms ?? 0),
      lastSeenAtMs: Number(row.last_seen_at_ms ?? 0),
    };
  }

  updateStudentLevel(uid: string, level: StudyLevel): UserProfileRecord | null {
    const now = Date.now();
    return this.runInTransaction(() => {
      const result = this.db
        .prepare(`UPDATE students SET level = ?, last_seen_at_ms = ? WHERE id = ?`)
        .run(level, now, uid);
      if (result.changes === 0) {
        return null;
      }
      this.db
        .prepare(`UPDATE leaderboard SET level = ?, updated_at_ms = ? WHERE uid = ?`)
        .run(level, now, uid);
      return this.getStudentProfile(uid);
    });
  }

  recordQuizAttempt(
    uid: string,
    input: {
      quizTitle: string;
      quizFile: string;
      paper: string;
      subjectId: string;
      subSubject: string;
      level: StudyLevel;
      result: ParsedQuizResult;
    },
  ): boolean {
    const student = this.getStudentProfile(uid);
    if (!student) {
      return false;
    }

    const now = Date.now();
    const attemptId = `att_${crypto.randomUUID().replace(/-/g, '')}`;

    return this.runInTransaction(() => {
      const lbRow = this.db
        .prepare(
          `SELECT quizzes_attended, total_correct, total_questions, total_points, best_score_pct
           FROM leaderboard
           WHERE uid = ?`,
        )
        .get(uid) as Record<string, unknown> | undefined;

      const existingLb = lbRow
        ? {
            quizzesAttended: Number(lbRow.quizzes_attended ?? 0),
            totalCorrect: Number(lbRow.total_correct ?? 0),
            totalQuestions: Number(lbRow.total_questions ?? 0),
            totalPoints: Number(lbRow.total_points ?? 0),
            bestScorePct: Number(lbRow.best_score_pct ?? 0),
          }
        : null;

      const nextStats = computeUpdatedLeaderboardStats(existingLb, {
        ...input.result,
        quizTitle: input.quizTitle,
      });

      this.db
        .prepare(
          `INSERT INTO quiz_attempts (
            id, uid, student_name, quiz_title, quiz_file, paper, subject_id, sub_subject,
            level, correct, wrong, skipped, total_questions, score, percentage, created_at_ms
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          attemptId,
          uid,
          student.displayName,
          clampString(input.quizTitle, QUIZ_TITLE_MAX_LENGTH, 'Practice Quiz'),
          clampString(input.quizFile, QUIZ_FILE_MAX_LENGTH, 'quiz.html'),
          clampString(input.paper, PAPER_MAX_LENGTH, 'CMA Paper'),
          clampString(input.subjectId, SUBJECT_ID_MAX_LENGTH, 'paper-1'),
          clampString(input.subSubject, SUB_SUBJECT_MAX_LENGTH, 'General'),
          input.level,
          input.result.correct,
          input.result.wrong,
          input.result.skipped,
          input.result.totalQuestions,
          input.result.score,
          input.result.percentage,
          now,
        );

      if (lbRow) {
        this.db
          .prepare(
            `UPDATE leaderboard
             SET quizzes_attended = ?, total_correct = ?, total_questions = ?, total_points = ?,
                 average_score_pct = ?, best_score_pct = ?, last_quiz_title = ?,
                 last_score_label = ?, updated_at_ms = ?
             WHERE uid = ?`,
          )
          .run(
            nextStats.quizzesAttended,
            nextStats.totalCorrect,
            nextStats.totalQuestions,
            nextStats.totalPoints,
            nextStats.averageScorePct,
            nextStats.bestScorePct,
            nextStats.lastQuizTitle,
            nextStats.lastScoreLabel,
            now,
            uid,
          );
      } else {
        this.db
          .prepare(
            `INSERT INTO leaderboard (
              uid, display_name, level, quizzes_attended, total_correct, total_questions,
              total_points, average_score_pct, best_score_pct, last_quiz_title,
              last_score_label, created_at_ms, updated_at_ms
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            uid,
            student.displayName,
            student.level,
            nextStats.quizzesAttended,
            nextStats.totalCorrect,
            nextStats.totalQuestions,
            nextStats.totalPoints,
            nextStats.averageScorePct,
            nextStats.bestScorePct,
            nextStats.lastQuizTitle,
            nextStats.lastScoreLabel,
            now,
            now,
          );
      }

      return true;
    });
  }

  createFeedback(
    uid: string,
    input: { rating: number; message: string; level: StudyLevel },
  ): StudentFeedbackRecord | null {
    const student = this.getStudentProfile(uid);
    if (!student) {
      return null;
    }

    const now = Date.now();
    const id = `fb_${crypto.randomUUID().replace(/-/g, '')}`;

    this.db
      .prepare(
        `INSERT INTO feedback (id, uid, author_name, level, rating, message, created_at_ms, updated_at_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, uid, student.displayName, input.level, input.rating, input.message, now, now);

    return {
      id,
      uid,
      authorName: student.displayName,
      level: input.level,
      rating: input.rating,
      message: input.message,
      isPublic: true,
      createdAtMs: now,
      updatedAtMs: now,
    };
  }

  deleteFeedback(
    feedbackId: string,
    actorUid: string,
    isOwner: boolean,
  ): { status: 'deleted' | 'not_found' | 'forbidden' } {
    const row = this.db
      .prepare(`SELECT uid FROM feedback WHERE id = ?`)
      .get(feedbackId) as { uid?: string } | undefined;

    if (!row) {
      return { status: 'not_found' };
    }
    if (!isOwner && row.uid !== actorUid) {
      return { status: 'forbidden' };
    }

    this.db.prepare(`DELETE FROM feedback WHERE id = ?`).run(feedbackId);
    return { status: 'deleted' };
  }

  getClaimedOwnerHash(): string | null {
    const row = this.db
      .prepare(`SELECT value FROM system_config WHERE key = 'owner_password_hash'`)
      .get() as { value?: string } | undefined;
    return row?.value ?? null;
  }

  claimOwnerPasscode(passwordHash: string): boolean {
    const result = this.db
      .prepare(
        `INSERT OR IGNORE INTO system_config (key, value)
         VALUES ('owner_password_hash', ?)`,
      )
      .run(passwordHash);
    return Number(result.changes) > 0;
  }

  listAllStudentsForOwner(): UserProfileRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, username, display_name, level, visit_count, created_at_ms, last_seen_at_ms
         FROM students
         ORDER BY last_seen_at_ms DESC
         LIMIT 250`,
      )
      .all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      uid: String(row.id),
      displayName: String(row.display_name),
      username: String(row.username),
      level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
      visitCount: Number(row.visit_count ?? 1),
      createdAtMs: Number(row.created_at_ms ?? 0),
      lastSeenAtMs: Number(row.last_seen_at_ms ?? 0),
    }));
  }

  close(): void {
    this.db.close();
  }
}
