import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterMaterials,
  parseMaterialsPayload,
  resolveMaterialPath,
  type MaterialItem,
} from './materials';

const sampleItems: MaterialItem[] = [
  {
    title: 'Accounting Basics & Journal Entries Quiz',
    level: 'Foundation',
    paper: 'Paper 2: Fundamentals of Financial and Cost Accounting',
    type: 'html',
    file: 'files/foundation-accounts-quiz.html',
  },
  {
    title: 'Contract Act Quick Notes',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws',
    type: 'pdf',
    file: 'files/law-ch1.pdf',
  },
  {
    title: 'Cost Sheet & Overheads Practice',
    level: 'Intermediate',
    paper: 'Paper 8: Cost Accounting',
    type: 'pdf',
    file: 'files/inter-cost-sheet.pdf',
  },
];

test('parseMaterialsPayload validates and normalizes valid material entries', () => {
  const parsed = parseMaterialsPayload([
    {
      title: '  Accounting Quiz  ',
      level: 'Foundation',
      paper: 'Paper 2: Accounting',
      type: 'HTML',
      file: 'files/quiz.html',
    },
  ]);

  assert.equal(parsed.length, 1);
  assert.deepEqual(parsed[0], {
    title: 'Accounting Quiz',
    level: 'Foundation',
    paper: 'Paper 2: Accounting',
    type: 'html',
    file: 'files/quiz.html',
  });
});

test('parseMaterialsPayload rejects non-array or malformed entries', () => {
  assert.throws(() => parseMaterialsPayload({ items: [] }));
  assert.throws(() =>
    parseMaterialsPayload([
      { title: 'Bad Level', level: 'Final', paper: 'Paper 1', type: 'pdf', file: 'a.pdf' },
    ]),
  );
  assert.throws(() =>
    parseMaterialsPayload([
      { title: '', level: 'Foundation', paper: 'Paper 1', type: 'pdf', file: 'a.pdf' },
    ]),
  );
});

test('filterMaterials filters by level and search query across title, paper, and type', () => {
  assert.equal(filterMaterials(sampleItems, 'All', '').length, 3);
  assert.equal(filterMaterials(sampleItems, 'Foundation', '').length, 2);
  assert.equal(filterMaterials(sampleItems, 'Intermediate', '').length, 1);

  const byPaper = filterMaterials(sampleItems, 'All', 'cost sheet');
  assert.equal(byPaper.length, 1);
  assert.equal(byPaper[0].level, 'Intermediate');

  const byType = filterMaterials(sampleItems, 'Foundation', 'html');
  assert.equal(byType.length, 1);
  assert.equal(byType[0].file, 'files/foundation-accounts-quiz.html');

  const noMatch = filterMaterials(sampleItems, 'Intermediate', 'contract');
  assert.equal(noMatch.length, 0);
});

test('resolveMaterialPath cleans relative paths and blocks unsafe schemes', () => {
  assert.equal(resolveMaterialPath('./files/law-ch1.pdf'), 'files/law-ch1.pdf');
  assert.equal(resolveMaterialPath('/files/law-ch1.pdf'), 'files/law-ch1.pdf');
  assert.equal(resolveMaterialPath('files/quiz.html'), 'files/quiz.html');
  assert.equal(resolveMaterialPath('javascript:alert(1)'), 'about:blank');
  assert.equal(resolveMaterialPath('data:text/html,hi'), 'about:blank');
});
