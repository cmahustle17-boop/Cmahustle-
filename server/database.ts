import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { StudyLevel } from '../src/data/syllabus.ts';
import type { StudentReviewRecord } from '../src/utils/reviews.ts';
import {
  sanitizeVisitorId,
  type SiteStats,
  type StatEventType,
} from '../src/utils/stats.ts';

const COUNTER_KEYS = [
  'unique_visitors',
  'site_opens',
  'site_closes',
  'quiz_opens',
  'quiz_closes',
] as const;

const EVENT_TO_KEY: Record<StatEventType, (typeof COUNTER_KEYS)[number]> = {
  site_close: 'site_closes',
  quiz_open: 'quiz_opens',
  quiz_close: 'quiz_closes',
};

export class ReviewsDatabase {
  private readonly db: DatabaseSync;

  constructor(dbPath = path.resolve(process.cwd(), 'data', 'cmahustle.db')) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        author_name TEXT NOT NULL,
        level TEXT NOT NULL CHECK(level IN ('Foundation', 'Intermediate')),
        rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
        message TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_at_ms DESC);

      CREATE TABLE IF NOT EXISTS site_counters (
        metric_key TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS site_visitors (
        visitor_id TEXT PRIMARY KEY,
        first_seen_ms INTEGER NOT NULL
      );
    `);

    const seedStmt = this.db.prepare(
      `INSERT OR IGNORE INTO site_counters (metric_key, count) VALUES (?, 0)`,
    );
    for (const key of COUNTER_KEYS) {
      seedStmt.run(key);
    }
  }

  getSiteStats(): SiteStats {
    const rows = this.db
      .prepare(`SELECT metric_key, count FROM site_counters`)
      .all() as Array<Record<string, unknown>>;

    const map = new Map<string, number>();
    for (const row of rows) {
      map.set(String(row.metric_key), Number(row.count ?? 0));
    }

    return {
      uniqueVisitors: map.get('unique_visitors') ?? 0,
      siteOpens: map.get('site_opens') ?? 0,
      siteCloses: map.get('site_closes') ?? 0,
      quizOpens: map.get('quiz_opens') ?? 0,
      quizCloses: map.get('quiz_closes') ?? 0,
    };
  }

  recordSiteVisit(rawVisitorId: string): SiteStats {
    const visitorId = sanitizeVisitorId(rawVisitorId);
    const now = Date.now();

    this.db.exec('BEGIN IMMEDIATE');
    try {
      if (visitorId) {
        const result = this.db
          .prepare(
            `INSERT OR IGNORE INTO site_visitors (visitor_id, first_seen_ms) VALUES (?, ?)`,
          )
          .run(visitorId, now);
        if (Number(result.changes) > 0) {
          this.db
            .prepare(
              `UPDATE site_counters SET count = count + 1 WHERE metric_key = 'unique_visitors'`,
            )
            .run();
        }
      }

      this.db
        .prepare(`UPDATE site_counters SET count = count + 1 WHERE metric_key = 'site_opens'`)
        .run();

      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }

    return this.getSiteStats();
  }

  recordStatEvent(eventType: StatEventType): SiteStats {
    const metricKey = EVENT_TO_KEY[eventType];
    this.db
      .prepare(`UPDATE site_counters SET count = count + 1 WHERE metric_key = ?`)
      .run(metricKey);
    return this.getSiteStats();
  }

  listReviews(limit = 200): StudentReviewRecord[] {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
    const rows = this.db
      .prepare(
        `SELECT id, author_name, level, rating, message, created_at_ms
         FROM reviews
         ORDER BY created_at_ms DESC
         LIMIT ?`,
      )
      .all(safeLimit) as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      authorName: String(row.author_name),
      level: row.level === 'Intermediate' ? 'Intermediate' : 'Foundation',
      rating: Number(row.rating ?? 5),
      message: String(row.message ?? ''),
      createdAtMs: Number(row.created_at_ms ?? 0),
    }));
  }

  createReview(input: {
    authorName: string;
    level: StudyLevel;
    rating: number;
    message: string;
  }): StudentReviewRecord {
    const now = Date.now();
    const id = `rev_${crypto.randomUUID().replace(/-/g, '')}`;

    this.db
      .prepare(
        `INSERT INTO reviews (id, author_name, level, rating, message, created_at_ms)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, input.authorName, input.level, input.rating, input.message, now);

    return {
      id,
      authorName: input.authorName,
      level: input.level,
      rating: input.rating,
      message: input.message,
      createdAtMs: now,
    };
  }

  close(): void {
    this.db.close();
  }
}
