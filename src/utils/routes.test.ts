import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHashRoute, isValidAppPage, parseHashRoute } from './routes';

test('parseHashRoute handles root, hash paths, query params, and legacy section anchors', () => {
  assert.deepEqual(parseHashRoute(''), { page: 'home' });
  assert.deepEqual(parseHashRoute('#/'), { page: 'home' });
  assert.deepEqual(parseHashRoute('#top'), { page: 'home' });
  assert.deepEqual(parseHashRoute('#/subjects?level=Intermediate'), {
    page: 'subjects',
    level: 'Intermediate',
  });
  assert.deepEqual(parseHashRoute('#/quizzes?paper=paper-7'), {
    page: 'quizzes',
    subjectId: 'paper-7',
  });
  assert.deepEqual(parseHashRoute('#/quizzes/paper-12'), {
    page: 'quizzes',
    subjectId: 'paper-12',
  });
  assert.deepEqual(parseHashRoute('#ai-tutor'), { page: 'ai-tutor' });
  assert.deepEqual(parseHashRoute('#revision-cards'), { page: 'cards' });
  assert.deepEqual(parseHashRoute('#leaderboard'), { page: 'reviews' });
  assert.deepEqual(parseHashRoute('#/unknown-page?paper=invalid'), { page: 'home' });
});

test('buildHashRoute builds clean canonical hash routes and validates pages', () => {
  assert.equal(buildHashRoute({ page: 'home' }), '#/');
  assert.equal(
    buildHashRoute({ page: 'subjects', level: 'Foundation' }),
    '#/subjects?level=Foundation',
  );
  assert.deepEqual(parseHashRoute('#/mock-test?level=Intermediate&paper=paper-7'), {
    page: 'mock-test',
    level: 'Intermediate',
    subjectId: 'paper-7',
  });
  assert.equal(
    buildHashRoute({ page: 'quizzes', level: 'Intermediate', subjectId: 'paper-9' }),
    '#/quizzes?level=Intermediate&paper=paper-9',
  );
  assert.equal(isValidAppPage('quizzes'), true);
  assert.equal(isValidAppPage('mock-test'), true);
  assert.equal(isValidAppPage('discussions'), true);
  assert.equal(isValidAppPage('growth'), true);
  assert.deepEqual(parseHashRoute('#/discussions'), { page: 'discussions' });
  assert.deepEqual(parseHashRoute('#doubts'), { page: 'discussions' });
  assert.deepEqual(parseHashRoute('#/growth'), { page: 'growth' });
  assert.deepEqual(parseHashRoute('#alerts'), { page: 'growth' });
  assert.equal(isValidAppPage('unknown'), false);
});
