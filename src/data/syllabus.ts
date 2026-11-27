export type StudyLevel = 'Foundation' | 'Intermediate';

export interface SubjectDefinition {
  id: string;
  code: string;
  level: StudyLevel;
  group?: 'Group I' | 'Group II';
  title: string;
  slug: string;
  subSubjects: [string, string];
  manifestPath: string;
  pdfFolder: string;
  quizFolder: string;
}

function createSubject(
  id: string,
  code: string,
  level: StudyLevel,
  title: string,
  slug: string,
  subSubjects: [string, string],
  group?: 'Group I' | 'Group II',
): SubjectDefinition {
  const levelDir = level === 'Foundation' ? 'foundation' : 'intermediate';
  const basePath = `subjects/${levelDir}/${slug}`;
  return {
    id,
    code,
    level,
    group,
    title,
    slug,
    subSubjects,
    manifestPath: `${basePath}/materials.json`,
    pdfFolder: `${basePath}/pdfs/`,
    quizFolder: `${basePath}/quizzes/`,
  };
}

export const SYLLABUS_SUBJECTS: SubjectDefinition[] = [
  createSubject(
    'paper-1',
    'Paper 1',
    'Foundation',
    'Fundamentals of Business Laws and Business Communication',
    'paper-1-business-laws',
    ['Business Laws', 'Business Communication'],
  ),
  createSubject(
    'paper-2',
    'Paper 2',
    'Foundation',
    'Fundamentals of Financial and Cost Accounting',
    'paper-2-accounting',
    ['Financial Accounting', 'Cost Accounting'],
  ),
  createSubject(
    'paper-3',
    'Paper 3',
    'Foundation',
    'Fundamentals of Business Mathematics and Statistics',
    'paper-3-maths-stats',
    ['Business Mathematics', 'Business Statistics'],
  ),
  createSubject(
    'paper-4',
    'Paper 4',
    'Foundation',
    'Fundamentals of Business Economics and Management',
    'paper-4-economics-management',
    ['Business Economics', 'Management'],
  ),
  createSubject(
    'paper-5',
    'Paper 5',
    'Intermediate',
    'Business Laws and Ethics',
    'paper-5-laws-ethics',
    ['Business Laws', 'Business Ethics'],
    'Group I',
  ),
  createSubject(
    'paper-6',
    'Paper 6',
    'Intermediate',
    'Financial Accounting',
    'paper-6-financial-accounting',
    ['Financial Accounting Standards & Principles', 'Special Accounts & Partnerships'],
    'Group I',
  ),
  createSubject(
    'paper-7',
    'Paper 7',
    'Intermediate',
    'Direct and Indirect Taxation',
    'paper-7-direct-indirect-taxation',
    ['Direct Taxation', 'Indirect Taxation'],
    'Group I',
  ),
  createSubject(
    'paper-8',
    'Paper 8',
    'Intermediate',
    'Cost Accounting',
    'paper-8-cost-accounting',
    ['Cost Ascertainment & Elements', 'Cost Bookkeeping & Costing Methods'],
    'Group I',
  ),
  createSubject(
    'paper-9',
    'Paper 9',
    'Intermediate',
    'Operations Management and Strategic Management',
    'paper-9-operations-strategic-management',
    ['Operations Management', 'Strategic Management'],
    'Group II',
  ),
  createSubject(
    'paper-10',
    'Paper 10',
    'Intermediate',
    'Corporate Accounting and Auditing',
    'paper-10-corporate-accounting-auditing',
    ['Corporate Accounting', 'Auditing'],
    'Group II',
  ),
  createSubject(
    'paper-11',
    'Paper 11',
    'Intermediate',
    'Financial Management and Business Data Analytics',
    'paper-11-financial-management-data-analytics',
    ['Financial Management', 'Business Data Analytics'],
    'Group II',
  ),
  createSubject(
    'paper-12',
    'Paper 12',
    'Intermediate',
    'Management Accounting',
    'paper-12-management-accounting',
    ['Cost & Marginal Decision Making', 'Budgeting, Variance & Performance'],
    'Group II',
  ),
];

export function getSubjectsByLevel(level: StudyLevel): SubjectDefinition[] {
  return SYLLABUS_SUBJECTS.filter((subject) => subject.level === level);
}

export function getSubjectById(id: string): SubjectDefinition | undefined {
  return SYLLABUS_SUBJECTS.find((subject) => subject.id === id);
}
