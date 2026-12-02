import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSubjectMasteryGrid,
  formatPomodoroClock,
  normalizePomodoroStats,
  recordCompletedPomodoro,
} from './pomodoroAndMastery';
import { createDefaultPlannerState, makeSubSubjectKey } from './studyPlanner';

test('Pomodoro stats track sessions cleanly and roll over on a new day', () => {
  const day1 = new Date(2026, 9, 10, 14, 0, 0).getTime();
  const day2 = new Date(2026, 9, 11, 9, 0, 0).getTime();

  let stats = normalizePomodoroStats(null, day1);
  assert.equal(stats.sessionsToday, 0);

  stats = recordCompletedPomodoro(stats, 25, 'focus', day1);
  stats = recordCompletedPomodoro(stats, 5, 'break', day1);
  assert.equal(stats.sessionsToday, 1);
  assert.equal(stats.focusMinutesToday, 25);
  assert.equal(stats.totalSessions, 1);

  const rolled = normalizePomodoroStats(stats, day2);
  assert.equal(rolled.sessionsToday, 0);
  assert.equal(rolled.focusMinutesToday, 0);
  assert.equal(rolled.totalSessions, 1);
  assert.equal(rolled.totalFocusMinutes, 25);
  assert.equal(formatPomodoroClock(1500), '25:00');
});

test('computeSubjectMasteryGrid calculates mastery honestly from attempts and checklist', () => {
  const planner = createDefaultPlannerState();
  planner.completedSubSubjects.push(makeSubSubjectKey('paper-1', 'Business Laws'));

  const grid = computeSubjectMasteryGrid(
    'Foundation',
    {
      'paper-1': [
        {
          title: 'Q1',
          level: 'Foundation',
          paper: 'Paper 1',
          subjectId: 'paper-1',
          subSubject: 'Business Laws',
          category: 'Topic-Wise',
          type: 'html',
          file: 'a.html',
        },
      ],
    },
    planner,
    [
      { subjectId: 'paper-1', percentage: 90, createdAtMs: 1000 },
      { subjectId: 'paper-1', percentage: 80, createdAtMs: 2000 },
    ],
  );

  assert.equal(grid.length, 4);
  const p1 = grid[0]!;
  assert.equal(p1.subjectId, 'paper-1');
  assert.equal(p1.attemptsCount, 2);
  assert.equal(p1.averagePct, 85);
  assert.equal(p1.bestPct, 90);
  assert.equal(p1.subSubjectsDone, 1);
  assert.equal(p1.masteryPct, Math.round(85 * 0.7 + 50 * 0.3));
  assert.equal(p1.band, 'strong');

  const p2 = grid[1]!;
  assert.equal(p2.masteryPct, 0);
  assert.equal(p2.band, 'not_started');
});
