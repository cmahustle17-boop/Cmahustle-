import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addStudyTask,
  adjustTodayProgress,
  computeCountdown,
  computeLevelCompletion,
  createDefaultPlannerState,
  deleteStudyTask,
  getDefaultExamTerm,
  makeSubSubjectKey,
  normalizePlannerState,
  syncPlannerDateRollover,
  toggleStudyTask,
  toggleSubSubjectDone,
} from './studyPlanner';

test('getDefaultExamTerm picks upcoming Dec 2026 term on Nov 28, 2026 and June 2027 afterwards', () => {
  const nov2026 = new Date(2026, 10, 28, 12, 0, 0).getTime();
  assert.equal(getDefaultExamTerm(nov2026).id, 'dec-2026');

  const jan2027 = new Date(2027, 0, 15, 12, 0, 0).getTime();
  assert.equal(getDefaultExamTerm(jan2027).id, 'jun-2027');
});

test('computeCountdown calculates exact days/hours/minutes/seconds and exam-day status', () => {
  // 2026-11-28 10:00:00 -> 2026-12-10 10:00:00 is exactly 12 days
  const nowNov28 = new Date(2026, 10, 28, 10, 0, 0).getTime();
  const upcoming = computeCountdown('2026-12-10', nowNov28);
  assert.equal(upcoming.status, 'upcoming');
  assert.equal(upcoming.days, 12);
  assert.equal(upcoming.hours, 0);
  assert.equal(upcoming.minutes, 0);
  assert.equal(upcoming.seconds, 0);

  // On exam morning 08:30 AM -> status 'today', 1h 30m remaining
  const examMorning = new Date(2026, 11, 10, 8, 30, 0).getTime();
  const todayResult = computeCountdown('2026-12-10', examMorning);
  assert.equal(todayResult.status, 'today');
  assert.equal(todayResult.hours, 1);
  assert.equal(todayResult.minutes, 30);

  // Past exam date -> completed
  const jan2027 = new Date(2027, 0, 5, 12, 0, 0).getTime();
  const pastResult = computeCountdown('2026-12-10', jan2027);
  assert.equal(pastResult.status, 'completed');
  assert.equal(pastResult.days, 0);
});

test('adjustTodayProgress increments daily count, builds streak, and resets on date rollover', () => {
  const day1 = new Date(2026, 10, 28, 11, 0, 0).getTime();
  let state = createDefaultPlannerState(day1);

  state = adjustTodayProgress(state, 1, day1);
  assert.equal(state.todayCompleted, 1);
  assert.equal(state.streakDays, 1);
  assert.equal(state.lastActiveDate, '2026-11-28');

  // Same day second quiz keeps streak at 1
  state = adjustTodayProgress(state, 1, day1);
  assert.equal(state.todayCompleted, 2);
  assert.equal(state.streakDays, 1);

  // Next consecutive day keeps streak and starts todayCompleted at 0 before increment
  const day2 = new Date(2026, 10, 29, 9, 0, 0).getTime();
  const rolled = syncPlannerDateRollover(state, day2);
  assert.equal(rolled.todayCompleted, 0);
  assert.equal(rolled.streakDays, 1);

  const day2Progress = adjustTodayProgress(rolled, 1, day2);
  assert.equal(day2Progress.todayCompleted, 1);
  assert.equal(day2Progress.streakDays, 2);

  // Skipping a day resets streak
  const day4 = new Date(2026, 11, 1, 9, 0, 0).getTime();
  const skipped = syncPlannerDateRollover(day2Progress, day4);
  assert.equal(skipped.streakDays, 0);
});

test('toggleSubSubjectDone and computeLevelCompletion track Foundation and Intermediate progress accurately', () => {
  const now = new Date(2026, 10, 28, 12, 0, 0).getTime();
  let state = createDefaultPlannerState(now);

  assert.deepEqual(computeLevelCompletion(state, 'Foundation'), {
    completedCount: 0,
    totalCount: 8,
    percentage: 0,
  });
  assert.deepEqual(computeLevelCompletion(state, 'Intermediate'), {
    completedCount: 0,
    totalCount: 16,
    percentage: 0,
  });

  state = toggleSubSubjectDone(state, makeSubSubjectKey('paper-1', 'Business Laws'));
  state = toggleSubSubjectDone(state, makeSubSubjectKey('paper-1', 'Business Communication'));

  assert.deepEqual(computeLevelCompletion(state, 'Foundation'), {
    completedCount: 2,
    totalCount: 8,
    percentage: 25,
  });

  // Toggling again unchecks it
  state = toggleSubSubjectDone(state, makeSubSubjectKey('paper-1', 'Business Laws'));
  assert.equal(computeLevelCompletion(state, 'Foundation').completedCount, 1);
});

test('study tasks add, toggle, reject empty, delete, and normalize safely', () => {
  const now = new Date(2026, 10, 28, 12, 0, 0).getTime();
  let state = createDefaultPlannerState(now);
  const initialCount = state.tasks.length;

  // Empty title should do nothing
  state = addStudyTask(state, '   ', 'Paper 1', now);
  assert.equal(state.tasks.length, initialCount);

  state = addStudyTask(state, '  Solve Paper 8 Costing MQP  ', 'Paper 8', now);
  assert.equal(state.tasks.length, initialCount + 1);
  assert.equal(state.tasks[0].title, 'Solve Paper 8 Costing MQP');
  assert.equal(state.tasks[0].paperCode, 'Paper 8');
  assert.equal(state.tasks[0].done, false);

  const createdId = state.tasks[0].id;
  state = toggleStudyTask(state, createdId);
  assert.equal(state.tasks[0].done, true);

  state = deleteStudyTask(state, createdId);
  assert.equal(state.tasks.length, initialCount);

  const sanitized = normalizePlannerState({ dailyGoal: 999, termId: 'bad-id' }, now);
  assert.equal(sanitized.dailyGoal, 20);
  assert.equal(sanitized.termId, 'dec-2026');
});
