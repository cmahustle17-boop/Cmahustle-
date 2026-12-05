import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckSquare,
  Flame,
  Minus,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { getSubjectsByLevel, SYLLABUS_SUBJECTS, type StudyLevel } from '../data/syllabus';
import type { MaterialItem } from '../utils/materials';
import type { MasteryAttemptSummary } from '../utils/pomodoroAndMastery';
import type { AppPageId } from '../utils/routes';
import {
  computeCountdown,
  computeLevelCompletion,
  EXAM_TERM_PRESETS,
  makeSubSubjectKey,
  resolveTargetIsoDate,
  type ExamTermId,
  type StudyPlannerState,
} from '../utils/studyPlanner';
import type {
  BrowserNotificationSupportState,
  StudyReminderPrefs,
} from '../utils/studyReminders';
import { ExamAlertsPanel } from './ExamAlertsPanel';
import { PomodoroMasterySection } from './PomodoroMasterySection';

interface ExamPlannerSectionProps {
  activeLevel: StudyLevel;
  state: StudyPlannerState;
  materialsBySubject: Record<string, MaterialItem[]>;
  attempts: MasteryAttemptSummary[];
  onSelectTerm: (termId: ExamTermId) => void;
  onChangeCustomDate: (isoDate: string) => void;
  onAdjustDailyGoal: (delta: number) => void;
  onAdjustTodayCount: (delta: number) => void;
  onToggleSubSubject: (key: string) => void;
  onAddTask: (title: string, paperCode: string) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onPracticeSubject: (level: StudyLevel, subjectId: string) => void;
  onStartMockTest: (level: StudyLevel, subjectId: string) => void;
  reminderProps?: {
    prefs: StudyReminderPrefs;
    permission: BrowserNotificationSupportState;
    recallOffset: number;
    statusMessage: string | null;
    inAppAlertText: string | null;
    onRequestPermission: () => Promise<void>;
    onToggleEnabled: () => void;
    onChangeStudyTime: (time: string) => void;
    onToggleFormulaRecall: () => void;
    onToggleIcmaiExamAlerts: () => void;
    onCycleRecallCard: () => void;
    onSendTestAlert: () => Promise<void>;
    onDismissInAppAlert: () => void;
    onNavigate: (page: AppPageId, level?: StudyLevel) => void;
    onRecordShare?: () => void;
  };
}

export function ExamPlannerSection({
  activeLevel,
  state,
  materialsBySubject,
  attempts,
  onSelectTerm,
  onChangeCustomDate,
  onAdjustDailyGoal,
  onAdjustTodayCount,
  onToggleSubSubject,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onPracticeSubject,
  onStartMockTest,
  reminderProps,
}: ExamPlannerSectionProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [plannerLevel, setPlannerLevel] = useState<StudyLevel>(activeLevel);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPaper, setTaskPaper] = useState('General');
  const [taskFeedback, setTaskFeedback] = useState('');

  useEffect(() => {
    setPlannerLevel(activeLevel);
  }, [activeLevel]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timerId);
  }, []);

  const targetIsoDate = resolveTargetIsoDate(state, nowMs);
  const countdown = computeCountdown(targetIsoDate, nowMs);
  const levelSubjects = getSubjectsByLevel(plannerLevel);
  const levelCompletion = computeLevelCompletion(state, plannerLevel);
  const dailyPercent = Math.min(100, Math.round((state.todayCompleted / state.dailyGoal) * 100));
  const dailyGoalMet = state.todayCompleted >= state.dailyGoal;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskFeedback('Please write a study topic or quiz goal first.');
      return;
    }
    onAddTask(taskTitle, taskPaper);
    setTaskTitle('');
    setTaskFeedback('');
  };

  const countdownUnits = [
    { label: 'Days', value: String(countdown.days).padStart(2, '0') },
    { label: 'Hours', value: String(countdown.hours).padStart(2, '0') },
    { label: 'Mins', value: String(countdown.minutes).padStart(2, '0') },
    { label: 'Secs', value: String(countdown.seconds).padStart(2, '0') },
  ];

  return (
    <section
      id="planner"
      aria-labelledby="planner-heading"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono font-semibold tracking-wide text-[var(--studio-accent)]">
            Exam Readiness · Daily Study Plan
          </p>
          <h2
            id="planner-heading"
            className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
          >
            ICMAI Exam Countdown &amp; Study Planner
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)] max-w-2xl">
            Track days left for your attempt, hit your daily MCQ target, and mark off every paper sub-subject as you prepare.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Exam Countdown + Daily MCQ Target */}
        <div className="lg:col-span-5 space-y-5">
          {/* Exam Countdown Card */}
          <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] flex items-center justify-center shrink-0"
                >
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                    Exam Countdown
                  </h3>
                  <p className="text-xs text-[var(--studio-muted)] font-mono tabular-nums">
                    Target: {countdown.targetDateLabel}
                    {countdown.status === 'today' ? ' · Exam Day' : ''}
                    {countdown.status === 'completed' ? ' · Attempt Passed' : ''}
                  </p>
                </div>
              </div>
            </div>

            <div
              role="group"
              aria-label="Select ICMAI exam term"
              className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
            >
              {EXAM_TERM_PRESETS.map((preset) => {
                const isActive = state.termId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectTerm(preset.id)}
                    className={`studio-focus min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap text-center ${
                      isActive
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                        : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={state.termId === 'custom'}
                onClick={() => onSelectTerm('custom')}
                className={`studio-focus min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap text-center ${
                  state.termId === 'custom'
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                Custom
              </button>
            </div>

            {state.termId === 'custom' && (
              <div className="mt-3">
                <label
                  htmlFor="planner-custom-date"
                  className="block text-xs font-semibold text-[var(--studio-muted)] mb-1"
                >
                  Choose Exam Start Date
                </label>
                <input
                  id="planner-custom-date"
                  type="date"
                  value={state.customDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      onChangeCustomDate(e.target.value);
                    }
                  }}
                  className="studio-focus w-full min-h-[42px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm font-mono tabular-nums text-[var(--studio-ink)]"
                />
              </div>
            )}

            <div
              data-testid="countdown-readout"
              className="mt-5 grid grid-cols-4 gap-2.5"
            >
              {countdownUnits.map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl bg-[var(--studio-surface-subtle)] px-2.5 py-3 text-center"
                >
                  <p className="font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--studio-ink)] leading-none">
                    {unit.value}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-[var(--studio-muted)]">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Quiz Target Card */}
          <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] flex items-center justify-center shrink-0"
                >
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                    Daily Quiz Target
                  </h3>
                  <p className="text-xs text-[var(--studio-muted)]">
                    Auto-updates when you open a quiz
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[var(--studio-accent)] shrink-0 pt-1">
                <Flame className="w-4 h-4 text-[var(--studio-cta)]" aria-hidden="true" />
                <span>{state.streakDays}d streak</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between text-sm mb-2">
                <span className="font-semibold text-[var(--studio-ink)] font-mono tabular-nums">
                  {state.todayCompleted} / {state.dailyGoal} Quizzes Today
                </span>
                <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                  {dailyGoalMet ? 'Goal Complete' : `${dailyPercent}%`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Daily quiz target progress"
                aria-valuemin={0}
                aria-valuemax={state.dailyGoal}
                aria-valuenow={Math.min(state.todayCompleted, state.dailyGoal)}
                className="h-2.5 w-full rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${dailyPercent}%`,
                    backgroundColor: dailyGoalMet ? 'var(--studio-tag-html-ink)' : 'var(--studio-accent)',
                  }}
                />
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--studio-rule)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--studio-muted)]">
                  Log quiz:
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustTodayCount(-1)}
                  disabled={state.todayCompleted <= 0}
                  aria-label="Decrease today completed quizzes"
                  className="studio-focus w-9 h-9 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 flex items-center justify-center text-[var(--studio-ink)] transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTodayCount(1)}
                  aria-label="Mark one quiz completed today"
                  className="studio-focus min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  +1 Done
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--studio-muted)]">
                  Target:
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustDailyGoal(-1)}
                  disabled={state.dailyGoal <= 1}
                  aria-label="Decrease daily quiz target"
                  className="studio-focus w-9 h-9 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 flex items-center justify-center text-[var(--studio-ink)] transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="text-xs font-mono font-bold tabular-nums w-5 text-center text-[var(--studio-ink)]">
                  {state.dailyGoal}
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustDailyGoal(1)}
                  disabled={state.dailyGoal >= 20}
                  aria-label="Increase daily quiz target"
                  className="studio-focus w-9 h-9 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 flex items-center justify-center text-[var(--studio-ink)] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Syllabus Readiness Checklist + Custom Study Goals */}
        <div className="lg:col-span-7 space-y-5">
          {/* Syllabus Completion Checklist */}
          <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--studio-rule)]">
              <div>
                <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                  Syllabus Readiness Checklist
                </h3>
                <p className="mt-0.5 text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                  {plannerLevel} · {levelCompletion.completedCount}/{levelCompletion.totalCount} sub-subjects ready ({levelCompletion.percentage}%)
                </p>
              </div>

              <div
                role="group"
                aria-label="Checklist course level"
                className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] self-start sm:self-auto"
              >
                {(['Foundation', 'Intermediate'] as const).map((lvl) => {
                  const active = plannerLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlannerLevel(lvl)}
                      className={`studio-focus min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                          : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 h-2 w-full rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-300"
                style={{ width: `${levelCompletion.percentage}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {levelSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className="rounded-xl bg-[var(--studio-surface-subtle)]/75 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                        {subject.code}
                        {subject.group ? ` · ${subject.group}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPracticeSubject(subject.level, subject.id)}
                        className="studio-focus inline-flex items-center gap-1 text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] whitespace-nowrap"
                      >
                        <span>Practice</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-1 text-xs font-semibold text-[var(--studio-ink)] leading-snug">
                      {subject.title}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    {subject.subSubjects.map((sub) => {
                      const key = makeSubSubjectKey(subject.id, sub);
                      const checked = state.completedSubSubjects.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => onToggleSubSubject(key)}
                          className={`studio-focus w-full min-h-[38px] px-2.5 py-1.5 rounded-lg flex items-center gap-2.5 text-left text-xs transition-colors ${
                            checked
                              ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] font-semibold'
                              : 'hover:bg-[var(--studio-surface)]/80 text-[var(--studio-muted)] font-medium'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                              checked
                                ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                                : 'border-[var(--studio-rule)] bg-[var(--studio-bg)]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </span>
                          <span className={checked ? 'line-through opacity-80' : ''}>{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Daily Study Tasks */}
          <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                  Today&apos;s Study Tasks
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                {state.tasks.filter((t) => t.done).length}/{state.tasks.length} done
              </span>
            </div>

            <form onSubmit={handleTaskSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1 min-w-0">
                <label htmlFor="study-task-input" className="sr-only">
                  Study task description
                </label>
                <input
                  id="study-task-input"
                  type="text"
                  maxLength={120}
                  value={taskTitle}
                  onChange={(e) => {
                    setTaskTitle(e.target.value);
                    if (taskFeedback) setTaskFeedback('');
                  }}
                  placeholder="e.g. Revise Contract Act Sec 1–75 or solve Costing MQP..."
                  className="studio-focus w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="study-task-paper" className="sr-only">
                  Related paper
                </label>
                <select
                  id="study-task-paper"
                  value={taskPaper}
                  onChange={(e) => setTaskPaper(e.target.value)}
                  className="studio-focus min-h-[44px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-xs font-semibold text-[var(--studio-ink)]"
                >
                  <option value="General">General</option>
                  {SYLLABUS_SUBJECTS.map((subj) => (
                    <option key={subj.id} value={subj.code}>
                      {subj.code}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="studio-focus min-h-[44px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Add Task
                </button>
              </div>
            </form>

            {taskFeedback && (
              <p role="alert" className="mt-2 text-xs font-medium text-[var(--studio-tag-pdf-ink)]">
                {taskFeedback}
              </p>
            )}

            {state.tasks.length > 0 ? (
              <ul className="mt-4 divide-y divide-[var(--studio-rule)]">
                {state.tasks.map((task) => (
                  <li
                    key={task.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.done}
                      onClick={() => onToggleTask(task.id)}
                      className="studio-focus flex items-center gap-3 text-left flex-1 min-w-0 py-1 rounded-lg"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                          task.done
                            ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                            : 'border-[var(--studio-rule)] bg-[var(--studio-bg)]'
                        }`}
                      >
                        {task.done && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <span className="text-xs font-mono font-semibold text-[var(--studio-accent)] shrink-0">
                        {task.paperCode}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          task.done
                            ? 'line-through text-[var(--studio-muted)]'
                            : 'text-[var(--studio-ink)]'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="studio-focus p-2 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-tag-pdf-ink)] hover:bg-[var(--studio-surface-subtle)] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 py-6 text-center text-xs text-[var(--studio-muted)]">
                No study tasks added yet. Add your next chapter or MCQ goal above.
              </p>
            )}
          </div>
        </div>
      </div>

      {reminderProps && (
        <div className="mt-10 pt-8 border-t border-[var(--studio-rule)]">
          <div className="mb-5">
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              WhatsApp &amp; PWA Study Alerts
            </p>
            <h3 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[var(--studio-ink)]">
              Daily Revision Reminders &amp; 5-Minute Formula Recall
            </h3>
          </div>
          <ExamAlertsPanel
            activeLevel={plannerLevel}
            countdown={countdown}
            todayCompleted={state.todayCompleted}
            dailyGoal={state.dailyGoal}
            prefs={reminderProps.prefs}
            permission={reminderProps.permission}
            recallOffset={reminderProps.recallOffset}
            statusMessage={reminderProps.statusMessage}
            inAppAlertText={reminderProps.inAppAlertText}
            onRequestPermission={reminderProps.onRequestPermission}
            onToggleEnabled={reminderProps.onToggleEnabled}
            onChangeStudyTime={reminderProps.onChangeStudyTime}
            onToggleFormulaRecall={reminderProps.onToggleFormulaRecall}
            onToggleIcmaiExamAlerts={reminderProps.onToggleIcmaiExamAlerts}
            onCycleRecallCard={reminderProps.onCycleRecallCard}
            onSendTestAlert={reminderProps.onSendTestAlert}
            onDismissInAppAlert={reminderProps.onDismissInAppAlert}
            onNavigate={reminderProps.onNavigate}
            onRecordShare={reminderProps.onRecordShare}
          />
        </div>
      )}

      <PomodoroMasterySection
        plannerLevel={plannerLevel}
        materialsBySubject={materialsBySubject}
        plannerState={state}
        attempts={attempts}
        onPracticeSubject={onPracticeSubject}
        onStartMockTest={onStartMockTest}
      />
    </section>
  );
}
