import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  filterNoteCollections,
  getNotesCollectionByLevel,
  STUDY_NOTES_COLLECTIONS,
} from '../data/notes';
import { getSubjectsByLevel, SYLLABUS_SUBJECTS } from '../data/syllabus';
import {
  filterMaterials,
  parseMaterialsPayload,
  resolveMaterialPath,
  type MaterialItem,
} from './materials';

const sampleItems: MaterialItem[] = [
  {
    title: 'Module 1: Introduction to Law (71 MCQs)',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws and Business Communication',
    subjectId: 'paper-1',
    subSubject: 'Business Laws',
    category: 'Module Questions',
    type: 'html',
    file: 'assets/aistudio/module-1-introduction-quiz_26591adf.html',
  },
  {
    title: 'Module 5: Business Communication (88 MCQs)',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws and Business Communication',
    subjectId: 'paper-1',
    subSubject: 'Business Communication',
    category: 'Module Questions',
    type: 'html',
    file: 'assets/aistudio/module-5-business-communication-quiz_4e482b0a.html',
  },
  {
    title: 'Indian Contract Act Quick Revision PDF',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws and Business Communication',
    subjectId: 'paper-1',
    subSubject: 'Business Laws',
    category: 'Study Notes',
    type: 'pdf',
    file: 'subjects/foundation/paper-1-business-laws/pdfs/ica-notes.pdf',
  },
  {
    title: 'SOGA: Complete Revision & PYQs (100 MCQs)',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws and Business Communication',
    subjectId: 'paper-1',
    subSubject: 'Business Laws',
    category: 'PYQs',
    type: 'html',
    file: 'assets/aistudio/day-23-soga-complete-revision-pyqs-offline_a1c97ca1.html',
  },
  {
    title: 'Cost Sheet & Overheads Notes',
    level: 'Intermediate',
    paper: 'Paper 8: Cost Accounting',
    subjectId: 'paper-8',
    subSubject: 'Cost Ascertainment & Elements',
    category: 'Study Notes',
    type: 'pdf',
    file: 'subjects/intermediate/paper-8-cost-accounting/pdfs/cost-sheet.pdf',
  },
];

test('syllabus defines 4 Foundation papers and 8 Intermediate papers, each with 2 sub-subjects and isolated folders', () => {
  const foundation = getSubjectsByLevel('Foundation');
  const intermediate = getSubjectsByLevel('Intermediate');

  assert.equal(foundation.length, 4);
  assert.equal(intermediate.length, 8);
  assert.equal(SYLLABUS_SUBJECTS.length, 12);

  const slugs = new Set<string>();
  const pdfFolders = new Set<string>();
  const quizFolders = new Set<string>();

  for (const subject of SYLLABUS_SUBJECTS) {
    assert.equal(subject.subSubjects.length, 2);
    assert.ok(subject.subSubjects[0].length > 0 && subject.subSubjects[1].length > 0);
    assert.notEqual(subject.subSubjects[0], subject.subSubjects[1]);
    assert.ok(subject.pdfFolder.endsWith('/pdfs/'));
    assert.ok(subject.quizFolder.endsWith('/quizzes/'));
    slugs.add(subject.slug);
    pdfFolders.add(subject.pdfFolder);
    quizFolders.add(subject.quizFolder);
  }

  assert.equal(slugs.size, 12);
  assert.equal(pdfFolders.size, 12);
  assert.equal(quizFolders.size, 12);
});

test('parseMaterialsPayload validates and defaults subject metadata cleanly', () => {
  const paper1 = SYLLABUS_SUBJECTS[0];
  const parsed = parseMaterialsPayload(
    [
      {
        title: '  Contract Act Notes  ',
        type: 'PDF',
        file: 'subjects/foundation/paper-1-business-laws/pdfs/ica.pdf',
      },
      {
        title: 'Module 5 Quiz',
        subSubject: 'Business Communication',
        category: 'Module Questions',
        type: 'html',
        file: 'subjects/foundation/paper-1-business-laws/quizzes/mod5.html',
      },
    ],
    paper1,
  );

  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    title: 'Contract Act Notes',
    level: 'Foundation',
    paper: 'Paper 1: Fundamentals of Business Laws and Business Communication',
    subjectId: 'paper-1',
    subSubject: 'Business Laws',
    category: 'Study Notes',
    type: 'pdf',
    file: 'subjects/foundation/paper-1-business-laws/pdfs/ica.pdf',
  });
  assert.equal(parsed[1].subSubject, 'Business Communication');
  assert.equal(parsed[1].category, 'Module Questions');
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

test('filterMaterials filters by level, subject, sub-subject, type, category, and search query', () => {
  assert.equal(filterMaterials(sampleItems, 'All', '').length, 5);
  assert.equal(filterMaterials(sampleItems, 'Foundation', '', { subjectId: 'paper-1' }).length, 4);
  assert.equal(
    filterMaterials(sampleItems, 'Foundation', '', {
      subjectId: 'paper-1',
      subSubject: 'Business Communication',
    }).length,
    1,
  );
  assert.equal(
    filterMaterials(sampleItems, 'Foundation', '', {
      subjectId: 'paper-1',
      type: 'html',
      quizCategory: 'PYQs',
    }).length,
    1,
  );
  assert.equal(
    filterMaterials(sampleItems, 'Foundation', '', {
      subjectId: 'paper-1',
      type: 'pdf',
    }).length,
    1,
  );
  assert.equal(filterMaterials(sampleItems, 'Intermediate', 'cost sheet').length, 1);
});

test('resolveMaterialPath cleans relative paths and blocks unsafe schemes', () => {
  assert.equal(resolveMaterialPath('./files/law-ch1.pdf'), 'files/law-ch1.pdf');
  assert.equal(resolveMaterialPath('/files/law-ch1.pdf'), 'files/law-ch1.pdf');
  assert.equal(resolveMaterialPath('files/quiz.html'), 'files/quiz.html');
  assert.equal(resolveMaterialPath('javascript:alert(1)'), 'about:blank');
  assert.equal(resolveMaterialPath('data:text/html,hi'), 'about:blank');
});

test('study notes collections expose Foundation Notes and Inter Notes without Drive wording in UI copy', () => {
  assert.equal(STUDY_NOTES_COLLECTIONS.length, 2);

  const foundation = getNotesCollectionByLevel('Foundation');
  const inter = getNotesCollectionByLevel('Intermediate');

  assert.equal(foundation.title, 'Foundation Notes');
  assert.equal(
    foundation.url,
    'https://drive.google.com/drive/folders/1kpMo7ugR-QekdyMf0lMjYgC8fbQs3tJN',
  );
  assert.equal(inter.title, 'Inter Notes');
  assert.equal(
    inter.url,
    'https://drive.google.com/drive/folders/1gwd7VSWB8SOuRo1eKWUdKYf6KOZbjLgn',
  );

  for (const item of STUDY_NOTES_COLLECTIONS) {
    const visibleText = `${item.title} ${item.scopeLabel} ${item.description} ${item.subjectsCovered}`.toLowerCase();
    assert.equal(visibleText.includes('google'), false);
    assert.equal(visibleText.includes('drive'), false);
  }

  assert.equal(filterNoteCollections(STUDY_NOTES_COLLECTIONS, 'inter').length, 1);
  assert.equal(filterNoteCollections(STUDY_NOTES_COLLECTIONS, 'foundation').length, 1);
  assert.equal(filterNoteCollections(STUDY_NOTES_COLLECTIONS, 'xyz-nomatch').length, 0);
});

test('MQPs category normalization and combined full-paper sub-subject filtering work accurately', () => {
  const paper5 = SYLLABUS_SUBJECTS.find((s) => s.id === 'paper-5');
  assert.ok(paper5);

  const parsed = parseMaterialsPayload(
    [
      {
        title: 'MQP – Dec 2025 Term (30 MCQs)',
        subSubject: 'Full Paper (Both Sections)',
        category: 'Model Question Papers',
        type: 'html',
        file: 'subjects/intermediate/paper-5-laws-ethics/quizzes/mqp-dec-2025.html',
      },
      {
        title: 'PYQ – Dec 2025 Term (20 MCQs)',
        subSubject: 'Business Laws',
        category: 'PYQs',
        type: 'html',
        file: 'subjects/intermediate/paper-5-laws-ethics/quizzes/pyq-dec-2025.html',
      },
    ],
    paper5,
  );

  assert.equal(parsed[0].category, 'MQPs');
  assert.equal(parsed[1].category, 'PYQs');

  assert.equal(
    filterMaterials(parsed, 'Intermediate', '', {
      subjectId: 'paper-5',
      quizCategory: 'MQPs',
    }).length,
    1,
  );

  // Full Paper (Both Sections) matches either sub-subject tab, while single-section stays isolated
  assert.equal(
    filterMaterials(parsed, 'Intermediate', '', {
      subjectId: 'paper-5',
      subSubject: 'Business Laws',
    }).length,
    2,
  );
  assert.equal(
    filterMaterials(parsed, 'Intermediate', '', {
      subjectId: 'paper-5',
      subSubject: 'Business Ethics',
    }).length,
    1,
  );
});

test('all Intermediate manifests parse cleanly, reference existing quiz HTMLs with score DOM contract, and preserve all 4123 MCQs', () => {
  const interSubjects = getSubjectsByLevel('Intermediate');
  assert.equal(interSubjects.length, 8);

  let totalQuizzes = 0;
  let totalQuestions = 0;

  for (const subject of interSubjects) {
    const manifestFullPath = path.join(process.cwd(), 'public', subject.manifestPath);
    const raw = JSON.parse(fs.readFileSync(manifestFullPath, 'utf8'));
    const parsed = parseMaterialsPayload(raw, subject);

    assert.ok(parsed.length >= 12, `${subject.code} should have at least 12 MQP/PYQ/MCQ-Bank quizzes`);

    for (const item of parsed) {
      assert.ok(
        item.category === 'Topic-Wise' || item.category === 'MQPs' || item.category === 'PYQs',
        `Unexpected category ${item.category} in ${subject.code}`,
      );
      const fileFullPath = path.join(process.cwd(), 'public', resolveMaterialPath(item.file));
      assert.ok(fs.existsSync(fileFullPath), `Missing file: ${item.file}`);

      const html = fs.readFileSync(fileFullPath, 'utf8');
      for (const reqId of [
        'id="screenResult"',
        'id="scorePct"',
        'id="scoreLine"',
        'id="statCorrect"',
        'id="statWrong"',
        'id="statSkipped"',
        'id="restartBtn"',
      ]) {
        assert.ok(html.includes(reqId), `${item.file} missing ${reqId}`);
      }

      const dataMatch = html.match(/<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/);
      assert.ok(dataMatch, `${item.file} missing #quiz-data`);
      const quizData = JSON.parse(dataMatch[1]);
      assert.ok(Array.isArray(quizData.questions) && quizData.questions.length > 0);
      totalQuizzes++;
      totalQuestions += quizData.questions.length;
    }
  }

  assert.equal(totalQuizzes, 114);
  assert.equal(totalQuestions, 4123);
});

test('all Foundation manifests parse cleanly, reference system-enabled quiz HTMLs under subjects/foundation, and preserve all 7154 MCQs', () => {
  const foundationSubjects = getSubjectsByLevel('Foundation');
  assert.equal(foundationSubjects.length, 4);

  let totalQuizzes = 0;
  let totalQuestions = 0;

  for (const subject of foundationSubjects) {
    const manifestFullPath = path.join(process.cwd(), 'public', subject.manifestPath);
    const raw = JSON.parse(fs.readFileSync(manifestFullPath, 'utf8'));
    const parsed = parseMaterialsPayload(raw, subject);

    assert.ok(parsed.length >= 11, `${subject.code} should have at least 11 system quizzes`);

    for (const item of parsed) {
      assert.ok(item.file.startsWith(`subjects/foundation/${subject.slug}/quizzes/`), `${item.file} should live in quizzes folder`);
      const fileFullPath = path.join(process.cwd(), 'public', resolveMaterialPath(item.file));
      assert.ok(fs.existsSync(fileFullPath), `Missing file: ${item.file}`);

      const html = fs.readFileSync(fileFullPath, 'utf8');
      for (const reqId of [
        'id="screenInstructions"',
        'id="screenQuiz"',
        'id="screenResult"',
        'id="startBtn"',
        'id="paletteGrid"',
        'id="scorePct"',
        'id="scoreLine"',
        'id="statCorrect"',
        'id="statWrong"',
        'id="statSkipped"',
        'id="restartBtn"',
      ]) {
        assert.ok(html.includes(reqId), `${item.file} missing ${reqId}`);
      }
      assert.equal(html.includes('id="checkBtn"'), false, `${item.file} should not expose checkBtn`);

      const dataMatch = html.match(/<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/);
      assert.ok(dataMatch, `${item.file} missing #quiz-data`);
      const quizData = JSON.parse(dataMatch[1]);
      assert.ok(Array.isArray(quizData.questions) && quizData.questions.length > 0);
      totalQuizzes++;
      totalQuestions += quizData.questions.length;
    }
  }

  assert.equal(totalQuizzes, 77);
  assert.equal(totalQuestions, 7154);
});




