import { useCallback, useEffect, useState } from 'react';
import {
  createDefaultCardProgress,
  normalizeCardProgress,
  REVISION_CARDS_STORAGE_KEY,
  toggleCardId,
  type RevisionCardProgressState,
} from '../utils/revisionCards';

function readStoredProgress(): RevisionCardProgressState {
  if (typeof window === 'undefined') {
    return createDefaultCardProgress();
  }
  try {
    const raw = window.localStorage.getItem(REVISION_CARDS_STORAGE_KEY);
    if (!raw) {
      return createDefaultCardProgress();
    }
    return normalizeCardProgress(JSON.parse(raw));
  } catch {
    return createDefaultCardProgress();
  }
}

export function useRevisionCards() {
  const [progress, setProgress] = useState<RevisionCardProgressState>(() => readStoredProgress());

  useEffect(() => {
    try {
      window.localStorage.setItem(REVISION_CARDS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const toggleSaved = useCallback((cardId: string) => {
    setProgress((prev) => ({
      ...prev,
      savedIds: toggleCardId(prev.savedIds, cardId),
    }));
  }, []);

  const toggleRevised = useCallback((cardId: string) => {
    setProgress((prev) => ({
      ...prev,
      revisedIds: toggleCardId(prev.revisedIds, cardId),
    }));
  }, []);

  return {
    savedIds: progress.savedIds,
    revisedIds: progress.revisedIds,
    toggleSaved,
    toggleRevised,
  };
}
