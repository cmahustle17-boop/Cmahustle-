import type { SubjectDefinition, StudyLevel } from '../data/syllabus';

export type MaterialLevel = StudyLevel;
export type MaterialType = 'html' | 'pdf';
export type FilterLevel = 'All' | MaterialLevel;
export type MaterialCategory =
  | 'Module Questions'
  | 'Topic-Wise'
  | 'MQPs'
  | 'PYQs'
  | 'Study Notes';
export type QuizCategoryFilter = 'All' | 'Module Questions' | 'Topic-Wise' | 'MQPs' | 'PYQs';

export const COMBINED_SUB_SUBJECT_LABEL = 'Full Paper (Both Sections)';

export interface MaterialItem {
  title: string;
  level: MaterialLevel;
  paper: string;
  subjectId: string;
  subSubject: string;
  category: MaterialCategory;
  type: MaterialType;
  file: string;
}

const VALID_LEVELS = new Set<MaterialLevel>(['Foundation', 'Intermediate']);
const VALID_TYPES = new Set<MaterialType>(['html', 'pdf']);
const VALID_CATEGORIES = new Set<MaterialCategory>([
  'Module Questions',
  'Topic-Wise',
  'MQPs',
  'PYQs',
  'Study Notes',
]);

function normalizeCategory(raw: unknown, type: MaterialType): MaterialCategory {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (VALID_CATEGORIES.has(trimmed as MaterialCategory)) {
      return trimmed as MaterialCategory;
    }
    const lower = trimmed.toLowerCase();
    if (lower.includes('module')) return 'Module Questions';
    if (lower.includes('mqp') || lower.includes('model question') || lower.includes('mock')) {
      return 'MQPs';
    }
    if (lower.includes('pyq')) return 'PYQs';
    if (lower.includes('note') || lower.includes('pdf')) return 'Study Notes';
    if (lower.includes('topic')) return 'Topic-Wise';
  }
  return type === 'pdf' ? 'Study Notes' : 'Topic-Wise';
}

export function parseMaterialsPayload(
  payload: unknown,
  defaultSubject?: SubjectDefinition,
): MaterialItem[] {
  if (!Array.isArray(payload)) {
    throw new Error('Invalid materials format');
  }

  return payload.map((entry, index) => {
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Invalid material entry at index ${index}`);
    }

    const record = entry as Record<string, unknown>;
    const title = typeof record.title === 'string' ? record.title.trim() : '';
    const file = typeof record.file === 'string' ? record.file.trim() : '';
    const type =
      typeof record.type === 'string'
        ? (record.type.toLowerCase() as MaterialType)
        : ('' as MaterialType);

    const paper =
      typeof record.paper === 'string' && record.paper.trim()
        ? record.paper.trim()
        : defaultSubject
          ? `${defaultSubject.code}: ${defaultSubject.title}`
          : '';

    const level: MaterialLevel =
      typeof record.level === 'string' && VALID_LEVELS.has(record.level as MaterialLevel)
        ? (record.level as MaterialLevel)
        : defaultSubject
          ? defaultSubject.level
          : ('' as MaterialLevel);

    const subjectId =
      typeof record.subjectId === 'string' && record.subjectId.trim()
        ? record.subjectId.trim()
        : defaultSubject?.id ?? 'paper-1';

    const subSubject =
      typeof record.subSubject === 'string' && record.subSubject.trim()
        ? record.subSubject.trim()
        : defaultSubject?.subSubjects[0] ?? 'General';

    if (!title || !paper || !file || !VALID_LEVELS.has(level) || !VALID_TYPES.has(type)) {
      throw new Error(`Incomplete or invalid material fields at index ${index}`);
    }

    return {
      title,
      level,
      paper,
      subjectId,
      subSubject,
      category: normalizeCategory(record.category, type),
      type,
      file,
    };
  });
}

export function filterMaterials(
  items: MaterialItem[],
  level: FilterLevel,
  query: string,
  options?: {
    subjectId?: string;
    subSubject?: string;
    type?: MaterialType;
    quizCategory?: QuizCategoryFilter;
  },
): MaterialItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    if (level !== 'All' && item.level !== level) {
      return false;
    }

    if (options?.subjectId && item.subjectId !== options.subjectId) {
      return false;
    }

    if (
      options?.subSubject &&
      options.subSubject !== 'All' &&
      item.subSubject !== options.subSubject &&
      item.subSubject !== COMBINED_SUB_SUBJECT_LABEL
    ) {
      return false;
    }

    if (options?.type && item.type !== options.type) {
      return false;
    }

    if (
      options?.quizCategory &&
      options.quizCategory !== 'All' &&
      item.category !== options.quizCategory
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = `${item.title} ${item.paper} ${item.subSubject} ${item.category} ${item.level} ${item.type}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function resolveMaterialPath(file: string): string {
  const trimmed = file.trim();
  const lower = trimmed.toLowerCase();

  if (
    !trimmed ||
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return 'about:blank';
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }

  return trimmed.replace(/^\.?\//, '');
}
