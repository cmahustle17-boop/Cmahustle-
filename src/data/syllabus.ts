export type StudyLevel = 'Foundation' | 'Intermediate';

export interface SubjectDefinition {
  id: string;
  code: string;
  level: StudyLevel;
  group?: 'Group I' | 'Group II';
  title: string;
  shortTitle: string;
  subSubjects: readonly [string, string];
  slug: string;
  manifestPath: string;
  pdfFolder: string;
  quizFolder: string;
}

export const SYLLABUS_SUBJECTS: readonly SubjectDefinition[] = [
  // CMA Foundation — 4 Papers
  {
    id: 'paper-1',
    code: 'Paper 1',
    level: 'Foundation',
    title: 'Fundamentals of Business Laws and Business Communication',
    shortTitle: 'Business Laws & Communication',
    subSubjects: ['Business Laws', 'Business Communication'],
    slug: 'paper-1-business-laws',
    manifestPath: 'subjects/foundation/paper-1-business-laws/materials.json',
    pdfFolder: 'public/subjects/foundation/paper-1-business-laws/pdfs/',
    quizFolder: 'public/subjects/foundation/paper-1-business-laws/quizzes/',
  },
  {
    id: 'paper-2',
    code: 'Paper 2',
    level: 'Foundation',
    title: 'Fundamentals of Financial and Cost Accounting',
    shortTitle: 'Financial & Cost Accounting',
    subSubjects: ['Financial Accounting', 'Cost Accounting'],
    slug: 'paper-2-accounting',
    manifestPath: 'subjects/foundation/paper-2-accounting/materials.json',
    pdfFolder: 'public/subjects/foundation/paper-2-accounting/pdfs/',
    quizFolder: 'public/subjects/foundation/paper-2-accounting/quizzes/',
  },
  {
    id: 'paper-3',
    code: 'Paper 3',
    level: 'Foundation',
    title: 'Fundamentals of Business Mathematics and Statistics',
    shortTitle: 'Business Maths & Statistics',
    subSubjects: ['Business Mathematics', 'Business Statistics'],
    slug: 'paper-3-maths-stats',
    manifestPath: 'subjects/foundation/paper-3-maths-stats/materials.json',
    pdfFolder: 'public/subjects/foundation/paper-3-maths-stats/pdfs/',
    quizFolder: 'public/subjects/foundation/paper-3-maths-stats/quizzes/',
  },
  {
    id: 'paper-4',
    code: 'Paper 4',
    level: 'Foundation',
    title: 'Fundamentals of Business Economics and Management',
    shortTitle: 'Economics & Management',
    subSubjects: ['Business Economics', 'Management'],
    slug: 'paper-4-economics-management',
    manifestPath: 'subjects/foundation/paper-4-economics-management/materials.json',
    pdfFolder: 'public/subjects/foundation/paper-4-economics-management/pdfs/',
    quizFolder: 'public/subjects/foundation/paper-4-economics-management/quizzes/',
  },

  // CMA Intermediate — 8 Papers (Group I: Papers 5–8, Group II: Papers 9–12)
  {
    id: 'paper-5',
    code: 'Paper 5',
    level: 'Intermediate',
    group: 'Group I',
    title: 'Business Laws and Ethics',
    shortTitle: 'Business Laws & Ethics',
    subSubjects: ['Business Laws', 'Business Ethics'],
    slug: 'paper-5-laws-ethics',
    manifestPath: 'subjects/intermediate/paper-5-laws-ethics/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-5-laws-ethics/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-5-laws-ethics/quizzes/',
  },
  {
    id: 'paper-6',
    code: 'Paper 6',
    level: 'Intermediate',
    group: 'Group I',
    title: 'Financial Accounting',
    shortTitle: 'Financial Accounting',
    subSubjects: ['Accounting Standards & Statements', 'Special & Partnership Accounts'],
    slug: 'paper-6-financial-accounting',
    manifestPath: 'subjects/intermediate/paper-6-financial-accounting/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-6-financial-accounting/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-6-financial-accounting/quizzes/',
  },
  {
    id: 'paper-7',
    code: 'Paper 7',
    level: 'Intermediate',
    group: 'Group I',
    title: 'Direct and Indirect Taxation',
    shortTitle: 'Direct & Indirect Taxation',
    subSubjects: ['Direct Taxation', 'Indirect Taxation (GST & Customs)'],
    slug: 'paper-7-direct-indirect-taxation',
    manifestPath: 'subjects/intermediate/paper-7-direct-indirect-taxation/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-7-direct-indirect-taxation/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-7-direct-indirect-taxation/quizzes/',
  },
  {
    id: 'paper-8',
    code: 'Paper 8',
    level: 'Intermediate',
    group: 'Group I',
    title: 'Cost Accounting',
    shortTitle: 'Cost Accounting',
    subSubjects: ['Cost Ascertainment & Elements', 'Costing Methods & Techniques'],
    slug: 'paper-8-cost-accounting',
    manifestPath: 'subjects/intermediate/paper-8-cost-accounting/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-8-cost-accounting/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-8-cost-accounting/quizzes/',
  },
  {
    id: 'paper-9',
    code: 'Paper 9',
    level: 'Intermediate',
    group: 'Group II',
    title: 'Operations Management and Strategic Management',
    shortTitle: 'Operations & Strategic Mgmt',
    subSubjects: ['Operations Management', 'Strategic Management'],
    slug: 'paper-9-operations-strategic-management',
    manifestPath: 'subjects/intermediate/paper-9-operations-strategic-management/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-9-operations-strategic-management/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-9-operations-strategic-management/quizzes/',
  },
  {
    id: 'paper-10',
    code: 'Paper 10',
    level: 'Intermediate',
    group: 'Group II',
    title: 'Corporate Accounting and Auditing',
    shortTitle: 'Corporate Accounting & Auditing',
    subSubjects: ['Corporate Accounting', 'Auditing'],
    slug: 'paper-10-corporate-accounting-auditing',
    manifestPath: 'subjects/intermediate/paper-10-corporate-accounting-auditing/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-10-corporate-accounting-auditing/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-10-corporate-accounting-auditing/quizzes/',
  },
  {
    id: 'paper-11',
    code: 'Paper 11',
    level: 'Intermediate',
    group: 'Group II',
    title: 'Financial Management and Business Data Analytics',
    shortTitle: 'Financial Mgmt & Data Analytics',
    subSubjects: ['Financial Management', 'Business Data Analytics'],
    slug: 'paper-11-financial-management-data-analytics',
    manifestPath: 'subjects/intermediate/paper-11-financial-management-data-analytics/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-11-financial-management-data-analytics/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-11-financial-management-data-analytics/quizzes/',
  },
  {
    id: 'paper-12',
    code: 'Paper 12',
    level: 'Intermediate',
    group: 'Group II',
    title: 'Management Accounting',
    shortTitle: 'Management Accounting',
    subSubjects: ['Cost & Performance Control', 'Budgeting & Decision Analysis'],
    slug: 'paper-12-management-accounting',
    manifestPath: 'subjects/intermediate/paper-12-management-accounting/materials.json',
    pdfFolder: 'public/subjects/intermediate/paper-12-management-accounting/pdfs/',
    quizFolder: 'public/subjects/intermediate/paper-12-management-accounting/quizzes/',
  },
];

export function getSubjectsByLevel(level: StudyLevel): SubjectDefinition[] {
  return SYLLABUS_SUBJECTS.filter((subject) => subject.level === level);
}

export function getSubjectById(subjectId: string): SubjectDefinition | undefined {
  return SYLLABUS_SUBJECTS.find((subject) => subject.id === subjectId);
}
