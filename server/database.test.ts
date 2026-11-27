import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ReviewsDatabase } from './database.ts';

function withTempDb(fn: (db: ReviewsDatabase) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cmahustle-reviews-'));
  const dbPath = path.join(dir, 'test.db');
  const db = new ReviewsDatabase(dbPath);
  try {
    fn(db);
  } finally {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('ReviewsDatabase stores and lists open student reviews newest-first without login', () => {
  withTempDb((db) => {
    assert.equal(db.listReviews().length, 0);

    const r1 = db.createReview({
      authorName: 'Siddhartha',
      level: 'Foundation',
      rating: 5,
      message: 'Foundation quizzes now run cleanly with Check Answer and palette.',
    });
    const r2 = db.createReview({
      authorName: 'Ananya',
      level: 'Intermediate',
      rating: 4,
      message: 'MQP and PYQ MCQ sets are easy to practice before exams.',
    });

    const list = db.listReviews();
    assert.equal(list.length, 2);
    assert.ok(list.some((r) => r.id === r1.id && r.authorName === 'Siddhartha'));
    assert.ok(list.some((r) => r.id === r2.id && r.authorName === 'Ananya'));
  });
});

test('ReviewsDatabase counts unique visitors and repeated site/quiz open and close events', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cmahustle-stats-'));
  const dbPath = path.join(dir, 'stats.db');

  try {
    const db1 = new ReviewsDatabase(dbPath);
    assert.deepEqual(db1.getSiteStats(), {
      uniqueVisitors: 0,
      siteOpens: 0,
      siteCloses: 0,
      quizOpens: 0,
      quizCloses: 0,
    });

    db1.recordSiteVisit('visitor_alpha_1234');
    db1.recordSiteVisit('visitor_alpha_1234');
    db1.recordSiteVisit('visitor_beta_5678');
    db1.recordStatEvent('site_close');
    db1.recordStatEvent('quiz_open');
    db1.recordStatEvent('quiz_open');
    db1.recordStatEvent('quiz_close');
    db1.close();

    const db2 = new ReviewsDatabase(dbPath);
    assert.deepEqual(db2.getSiteStats(), {
      uniqueVisitors: 2,
      siteOpens: 3,
      siteCloses: 1,
      quizOpens: 2,
      quizCloses: 1,
    });
    db2.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
