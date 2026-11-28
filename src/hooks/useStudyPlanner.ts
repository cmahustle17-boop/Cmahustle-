import { useCallback, useEffect, useState } from 'react';
import {
  addStudyTask,
  adjustTodayProgress,
  createDefaultPlannerState,
  deleteStudyTask,
  normalizePlannerState,
  STUDY_PLANNER_STORAGE_KEY,
  syncPlannerDateRollover,
  toggleStudyTask,
  toggleSubSubjectDone,
  type ExamTermId,
  type StudyPlannerState,
} from '../utils/studyPlanner';

function readStoredPlannerState(): StudyPlannerState {
  if (typeof window === 'undefined') {
    return createDefaultPlannerState();
  }
  try {
    const raw = window.localStorage.getItem(STUDY_PLANNER_STORAGE_KEY);
    if (!raw) {
      return createDefaultPlannerState();
    }
    return normalizePlannerState(JSON.parse(raw));
  } catch {
    return createDefaultPlannerState();
  }
}

export function useStudyPlanner() {
  const [state, setState] = useState<StudyPlannerState>(() => readStoredPlannerState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STUDY_PLANNER_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const setTermId = useCallback((termId: ExamTermId) => {
    setState((prev) => ({
      ...syncPlannerDateRollover(prev),
      termId,
    }));
  }, []);

  const setCustomDate = useCallback((customDate: string) => {
    setState((prev) => ({
      ...syncPlannerDateRollover(prev),
      termId: 'custom',
      customDate,
    }));
  }, []);

  const adjustDailyGoal = useCallback((delta: number) => {
    setState((prev) => ({
      ...syncPlannerDateRollover(prev),
      dailyGoal: Math.min(20, Math.max(1, prev.dailyGoal + delta)),
    }));
  }, []);

  const adjustTodayCount = useCallback((delta: number) => {
    setState((prev) => adjustTodayProgress(prev, delta));
  }, []);

  const toggleSubSubject = useCallback((key: string) => {
    setState((prev) => toggleSubSubjectDone(prev, key));
  }, []);

  const addTask = useCallback((title: string, paperCode: string) => {
    setState((prev) => addStudyTask(prev, title, paperCode));
  }, []);

  const toggleTask = useCallback((taskId: string) => {
    setState((prev) => toggleStudyTask(prev, taskId));
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => deleteStudyTask(prev, taskId));
  }, []);

  return {
    state,
    setTermId,
    setCustomDate,
    adjustDailyGoal,
    adjustTodayCount,
    toggleSubSubject,
    addTask,
    toggleTask,
    deleteTask,
  };
}
