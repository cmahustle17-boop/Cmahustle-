import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from './authCrypto.ts';
import { CommunityDatabase } from './database.ts';

test('CommunityDatabase registers, authenticates by name or username, and records quiz attempts', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cma-db-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  const db = new CommunityDatabase(dbPath);

  try {
    const reg = db.registerStudent({
      displayName: 'SIDDHARTHA',
      username: 'sidd.12',
      passwordHash: hashPassword('secret123'),
      level: 'Intermediate',
    });
    assert.equal(reg.ok, true);
    if (!reg.ok) return;

    const dup = db.registerStudent({
      displayName: 'Another',
      username: 'sidd.12',
      passwordHash: hashPassword('secret123'),
      level: 'Foundation',
    });
    assert.deepEqual(dup, { ok: false, code: 'USERNAME_TAKEN' });

    // Login using Display Name directly
    const byName = db.authenticateStudent({
      identifier: 'SIDDHARTHA',
      password: 'secret123',
      verifyPasswordFn: verifyPassword,
    });
    assert.equal(byName.ok, true);
    if (byName.ok) {
      assert.equal(byName.profile.visitCount, 2);
      assert.equal(byName.profile.username, 'sidd.12');
    }

    // Login using Username directly
    const byUsername = db.authenticateStudent({
      identifier: 'sidd.12',
      password: 'secret123',
      verifyPasswordFn: verifyPassword,
    });
    assert.equal(byUsername.ok, true);
    if (byUsername.ok) {
      assert.equal(byUsername.profile.visitCount, 3);
    }

    // Wrong password rejected
    const badPwd = db.authenticateStudent({
      identifier: 'sidd.12',
      password: 'wrong',
      verifyPasswordFn: verifyPassword,
    });
    assert.deepEqual(badPwd, { ok: false, code: 'INVALID_CREDENTIALS' });

    // Record quiz attempt & feedback
    const saved = db.recordQuizAttempt(reg.profile.uid, {
      quizTitle: 'Paper 5 MQP 1',
      quizFile: 'subjects/intermediate/paper-5/mqp1.html',
      paper: 'Business Laws and Ethics',
      subjectId: 'paper-5',
      subSubject: 'Commercial & Industrial Laws',
      level: 'Intermediate',
      result: {
        correct: 80,
        wrong: 10,
        skipped: 10,
        totalQuestions: 100,
        score: 80,
        percentage: 80,
      },
    });
    assert.equal(saved, true);

    const fb = db.createFeedback(reg.profile.uid, {
      rating: 5,
      message: 'Awesome quiz collection!',
      level: 'Intermediate',
    });
    assert.ok(fb?.id);

    const forbidden = db.deleteFeedback(fb!.id, 'other-user', false);
    assert.equal(forbidden.status, 'forbidden');

    const snapshot = db.getCommunitySnapshot();
    assert.equal(snapshot.leaderboard.length, 1);
    assert.equal(snapshot.leaderboard[0].totalPoints, 80);
    assert.equal(snapshot.attempts.length, 1);
    assert.equal(snapshot.feedbackList.length, 1);
    assert.equal(snapshot.totalVisits, 3);
  } finally {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
