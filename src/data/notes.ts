import type { StudyLevel } from './syllabus';

export interface StudyNotesCollection {
  id: string;
  level: StudyLevel;
  title: string;
  scopeLabel: string;
  description: string;
  subjectsCovered: string;
  url: string;
}

export const STUDY_NOTES_COLLECTIONS: StudyNotesCollection[] = [
  {
    id: 'foundation-notes',
    level: 'Foundation',
    title: 'Foundation Notes',
    scopeLabel: 'Papers 1 to 4',
    description:
      'Complete subject-wise chapter notes, handwritten summaries, and quick revision sheets for CMA Foundation.',
    subjectsCovered:
      'Business Laws & Communication, Financial & Cost Accounting, Business Maths & Statistics, Business Economics & Management.',
    url: 'https://drive.google.com/drive/folders/1kpMo7ugR-QekdyMf0lMjYgC8fbQs3tJN',
  },
  {
    id: 'inter-notes',
    level: 'Intermediate',
    title: 'Inter Notes',
    scopeLabel: 'Papers 5 to 12 · Group I & II',
    description:
      'Structured notes, statutory provisions, formulas, and revision packs covering both groups of CMA Intermediate.',
    subjectsCovered:
      'Laws & Ethics, Financial Accounting, Direct & Indirect Tax, Cost Accounting, OM & SM, Corporate Accounting & Auditing, FM & BDA, Management Accounting.',
    url: 'https://drive.google.com/drive/folders/1gwd7VSWB8SOuRo1eKWUdKYf6KOZbjLgn',
  },
];

export function getNotesCollectionByLevel(level: StudyLevel): StudyNotesCollection {
  return (
    STUDY_NOTES_COLLECTIONS.find((collection) => collection.level === level) ??
    STUDY_NOTES_COLLECTIONS[0]
  );
}

export function filterNoteCollections(
  collections: StudyNotesCollection[],
  query: string,
): StudyNotesCollection[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return collections;
  }

  return collections.filter((item) => {
    const haystack = `${item.title} ${item.level} ${item.scopeLabel} ${item.description} ${item.subjectsCovered}`.toLowerCase();
    return haystack.includes(normalized);
  });
}
