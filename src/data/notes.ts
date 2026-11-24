import type { StudyLevel } from './syllabus';

export interface StudyNoteCollection {
  id: 'foundation-notes' | 'inter-notes';
  level: StudyLevel;
  title: 'Foundation Notes' | 'Inter Notes';
  scopeLabel: string;
  description: string;
  subjectsCovered: string;
  url: string;
}

export const STUDY_NOTES_COLLECTIONS: readonly StudyNoteCollection[] = [
  {
    id: 'foundation-notes',
    level: 'Foundation',
    title: 'Foundation Notes',
    scopeLabel: 'Foundation · Papers 1–4',
    description:
      'Complete chapter-wise notes, study summaries, formulas, and revision sheets for every Foundation paper.',
    subjectsCovered:
      'Business Laws & Communication · Financial & Cost Accounting · Maths & Statistics · Economics & Management',
    url: 'https://drive.google.com/drive/folders/1kpMo7ugR-QekdyMf0lMjYgC8fbQs3tJN',
  },
  {
    id: 'inter-notes',
    level: 'Intermediate',
    title: 'Inter Notes',
    scopeLabel: 'Intermediate · Papers 5–12',
    description:
      'Complete chapter-wise notes, accounting standards, tax tables, and revision material for Group I & Group II.',
    subjectsCovered:
      'Laws & Ethics · Financial Accounting · Taxation · Costing · OM & SM · Corporate Accounting & Audit · FM & BDA · Management Accounting',
    url: 'https://drive.google.com/drive/folders/1gwd7VSWB8SOuRo1eKWUdKYf6KOZbjLgn',
  },
];

export function getNotesCollectionByLevel(level: StudyLevel): StudyNoteCollection {
  return (
    STUDY_NOTES_COLLECTIONS.find((item) => item.level === level) ?? STUDY_NOTES_COLLECTIONS[0]
  );
}

export function filterNoteCollections(
  collections: readonly StudyNoteCollection[],
  query: string,
): StudyNoteCollection[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...collections];
  }
  return collections.filter((item) => {
    const haystack = `${item.title} ${item.level} ${item.scopeLabel} ${item.description} ${item.subjectsCovered}`.toLowerCase();
    return haystack.includes(normalized);
  });
}
