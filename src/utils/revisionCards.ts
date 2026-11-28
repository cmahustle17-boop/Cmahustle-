import type { StudyLevel } from '../data/syllabus';
import type { RevisionCardCategory, RevisionCardItem } from '../data/revisionCards';

export type RevisionCardLevelFilter = 'All' | StudyLevel;
export type RevisionCardCategoryFilter = 'All' | RevisionCardCategory;

export interface RevisionCardFilterOptions {
  level?: RevisionCardLevelFilter;
  category?: RevisionCardCategoryFilter;
  query?: string;
  savedOnly?: boolean;
  savedIds?: string[];
}

export interface RevisionCardProgressState {
  savedIds: string[];
  revisedIds: string[];
}

export const REVISION_CARDS_STORAGE_KEY = 'cma_hustle_revision_cards_v1';

export function createDefaultCardProgress(): RevisionCardProgressState {
  return {
    savedIds: [],
    revisedIds: [],
  };
}

export function normalizeCardProgress(raw: unknown): RevisionCardProgressState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultCardProgress();
  }
  const obj = raw as Partial<RevisionCardProgressState>;
  const cleanIds = (list: unknown): string[] =>
    Array.isArray(list)
      ? Array.from(
          new Set(
            list.filter((id): id is string => typeof id === 'string' && id.trim().length > 0),
          ),
        )
      : [];

  return {
    savedIds: cleanIds(obj.savedIds),
    revisedIds: cleanIds(obj.revisedIds),
  };
}

export function toggleCardId(list: string[], cardId: string): string[] {
  if (list.includes(cardId)) {
    return list.filter((id) => id !== cardId);
  }
  return [...list, cardId];
}

export function filterRevisionCards(
  cards: RevisionCardItem[],
  options: RevisionCardFilterOptions = {},
): RevisionCardItem[] {
  const {
    level = 'All',
    category = 'All',
    query = '',
    savedOnly = false,
    savedIds = [],
  } = options;

  const q = query.trim().toLowerCase();
  const savedSet = new Set(savedIds);

  return cards.filter((card) => {
    if (level !== 'All' && card.level !== level) {
      return false;
    }
    if (category !== 'All' && card.category !== category) {
      return false;
    }
    if (savedOnly && !savedSet.has(card.id)) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      card.paperCode,
      card.subjectName,
      card.title,
      card.formulaOrRule,
      card.category,
      ...card.points,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
