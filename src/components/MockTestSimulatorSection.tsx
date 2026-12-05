import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Share2,
  Timer,
  XCircle,
} from 'lucide-react';
import {
  getSubjectById,
  getSubjectsByLevel,
  type StudyLevel,
  type SubjectDefinition,
} from '../data/syllabus';
import { resolveMaterialPath, type MaterialItem } from '../utils/materials';
import {
  buildMockTestQuestions,
  extractQuestionsFromQuizHtml,
  formatExamClock,
  gradeMockTest,
  MOCK_TEST_PRESETS,
  parseQuizMarkup,
  type GradedMockTestResult,
  type MockQuestionItem,
  type MockTestPresetId,
} from '../utils/mockTest';
import type { ParsedQuizResult } from '../utils/quizResults';
import type { ThemePaletteId } from '../utils/themes';
import { RankCardStudioModal } from './RankCardStudioModal';

interface MockTestSimulatorSectionProps {
  activeLevel: StudyLevel;
  selectedSubject: SubjectDefinition;
  materialsBySubject: Record<string, MaterialItem[]>;
  studentName?: string;
  palette?: ThemePaletteId;
  referralCode?: string;
  badgesLabel?: string;
  onSelectLevel: (level: StudyLevel) => void;
  onSelectSubject: (subjectId: string) => void;
  onQuizCompleted: (item: MaterialItem, result: ParsedQuizResult) => void;
  onRecordDownload?: () => void;
  onRecordShare?: () => void;
}

type SimulatorPhase = 'lobby' | 'loading' | 'active' | 'result';
type ReviewFilter = 'all' | 'wrong' | 'skipped' | 'correct' | 'marked';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function MarkupDisplay({ html }: { html: string }) {
  const parsed = useMemo(() => parseQuizMarkup(html), [html]);

  return (
    <div className="space-y-3">
      {parsed.beforeText && <p className="leading-relaxed">{parsed.beforeText}</p>}

      {parsed.table && (
        <div className="overflow-x-auto rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)]">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            {parsed.table.headers.length > 0 && (
              <thead className="bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-rule)]">
                <tr>
                  {parsed.table.headers.map((header, idx) => (
                    <th
                      key={idx}
                      className="px-3.5 py-2.5 font-semibold text-[var(--studio-ink)] whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-[var(--studio-rule)]">
              {parsed.table.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3.5 py-2 text-[var(--studio-ink)] ${
                        cell.numeric ? 'font-mono tabular-nums text-right' : ''
                      }`}
                    >
                      {cell.text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {parsed.afterText && <p className="leading-relaxed">{parsed.afterText}</p>}
    </div>
  );
}

export function MockTestSimulatorSection({
  activeLevel,
  selectedSubject,
  materialsBySubject,
  studentName = 'CMA Student',
  palette = 'midnight',
  referralCode = 'CMA-HUSTLE',
  badgesLabel = 'Mock Finisher',
  onSelectLevel,
  onSelectSubject,
  onQuizCompleted,
  onRecordDownload,
  onRecordShare,
}: MockTestSimulatorSectionProps) {
  const [phase, setPhase] = useState<SimulatorPhase>('lobby');
  const [presetId, setPresetId] = useState<MockTestPresetId>('sprint');
  const [negativeMarking, setNegativeMarking] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');

  const [questions, setQuestions] = useState<MockQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [marked, setMarked] = useState<boolean[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [totalSec, setTotalSec] = useState<number>(45 * 60);
  const [remainSec, setRemainSec] = useState<number>(45 * 60);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState<boolean>(false);

  const [result, setResult] = useState<GradedMockTestResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [rankCardOpen, setRankCardOpen] = useState<boolean>(false);

  const levelSubjects = useMemo(() => getSubjectsByLevel(activeLevel), [activeLevel]);
  const activeSubject = useMemo(
    () =>
      levelSubjects.find((s) => s.id === selectedSubject.id) ??
      getSubjectById(selectedSubject.id) ??
      levelSubjects[0],
    [levelSubjects, selectedSubject.id],
  );

  const activePreset = useMemo(
    () => MOCK_TEST_PRESETS.find((p) => p.id === presetId) ?? MOCK_TEST_PRESETS[0],
    [presetId],
  );

  const activeSubjectQuizzes = useMemo(
    () => (materialsBySubject[activeSubject.id] ?? []).filter((item) => item.type === 'html'),
    [materialsBySubject, activeSubject.id],
  );

  const finishMockTest = useCallback(
    (
      finalQuestions: MockQuestionItem[],
      finalAnswers: Array<number | null>,
      finalMarked: boolean[],
      finalNeg: boolean,
      finalTotalSec: number,
      finalRemainSec: number,
    ) => {
      const elapsedSec = Math.max(1, finalTotalSec - finalRemainSec);
      const graded = gradeMockTest(
        finalQuestions,
        finalAnswers,
        finalMarked,
        finalNeg,
        elapsedSec,
      );
      setResult(graded);
      setReviewFilter('all');
      setConfirmSubmitOpen(false);
      setPhase('result');

      const mockRecordItem: MaterialItem = {
        title: `${activeSubject.code} Mock Test (${graded.totalQuestions} MCQs)`,
        level: activeSubject.level,
        paper: `${activeSubject.code}: ${activeSubject.title}`,
        subjectId: activeSubject.id,
        subSubject: activeSubject.subSubjects[0],
        category: 'MQPs',
        type: 'html',
        file: `mock-test/${activeSubject.id}/${presetId}`,
      };

      onQuizCompleted(mockRecordItem, {
        correct: graded.correct,
        wrong: graded.wrong,
        skipped: graded.skipped,
        totalQuestions: graded.totalQuestions,
        score: graded.netScore,
        percentage: graded.percentage,
      });
    },
    [activeSubject, presetId, onQuizCompleted],
  );

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setRemainSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'active' && remainSec === 0 && questions.length > 0) {
      finishMockTest(questions, answers, marked, negativeMarking, totalSec, 0);
    }
  }, [
    phase,
    remainSec,
    questions,
    answers,
    marked,
    negativeMarking,
    totalSec,
    finishMockTest,
  ]);

  useEffect(() => {
    if (phase !== 'active') return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowRight') {
        setCurrentIdx((idx) => Math.min(questions.length - 1, idx + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIdx((idx) => Math.max(0, idx - 1));
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const optionIdx = Number(e.key) - 1;
        const currentQ = questions[currentIdx];
        if (currentQ && optionIdx < currentQ.optionsHtml.length) {
          setAnswers((prev) => {
            const next = prev.slice();
            next[currentIdx] = optionIdx;
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, questions, currentIdx]);

  const handleStartMock = async () => {
    setLoadError('');
    if (activeSubjectQuizzes.length === 0) {
      setLoadError(`Practice question banks for ${activeSubject.code} are still loading. Please retry in a second.`);
      return;
    }

    setPhase('loading');
    try {
      const htmlPages = await Promise.all(
        activeSubjectQuizzes.map(async (quizItem) => {
          const response = await fetch(resolveMaterialPath(quizItem.file), { cache: 'no-cache' });
          if (!response.ok) return [];
          const html = await response.text();
          return extractQuestionsFromQuizHtml(html, quizItem);
        }),
      );

      const pooled = htmlPages.flat();
      const selected = buildMockTestQuestions(pooled, activePreset.questionCount);
      if (selected.length === 0) {
        setLoadError('Could not prepare mock questions for this paper right now.');
        setPhase('lobby');
        return;
      }

      const scaledDurationSec =
        selected.length < activePreset.questionCount
          ? Math.max(10, Math.round((selected.length / activePreset.questionCount) * activePreset.durationMin)) * 60
          : activePreset.durationMin * 60;

      setQuestions(selected);
      setAnswers(new Array(selected.length).fill(null));
      setMarked(new Array(selected.length).fill(false));
      setCurrentIdx(0);
      setTotalSec(scaledDurationSec);
      setRemainSec(scaledDurationSec);
      setConfirmSubmitOpen(false);
      setResult(null);
      setPhase('active');
    } catch {
      setLoadError('Unable to load mock test questions right now. Please try again.');
      setPhase('lobby');
    }
  };

  if (phase === 'loading') {
    return (
      <section
        id="mock-test"
        aria-labelledby="mock-loading-heading"
        className="py-12 border-b border-[var(--studio-rule)]"
      >
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-8 text-center max-w-xl mx-auto">
          <Loader2 className="w-8 h-8 text-[var(--studio-accent)] animate-spin mx-auto" aria-hidden="true" />
          <h2 id="mock-loading-heading" className="mt-4 font-heading text-xl font-bold text-[var(--studio-ink)]">
            Preparing {activeSubject.code} Mock Exam...
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)]">
            Assembling {activePreset.questionCount} unique MCQs across {activeSubject.subSubjects[0]} and{' '}
            {activeSubject.subSubjects[1]}.
          </p>
        </div>
      </section>
    );
  }

  if (phase === 'active' && questions[currentIdx]) {
    const currentQ = questions[currentIdx]!;
    const answeredCount = answers.filter((a) => a !== null).length;
    const markedCount = marked.filter(Boolean).length;
    const unansweredCount = questions.length - answeredCount;
    const isLowTime = remainSec <= 120;
    const chosen = answers[currentIdx];

    return (
      <section
        id="mock-test"
        aria-label="Active ICMAI Mock Test"
        className="py-6 sm:py-8 border-b border-[var(--studio-rule)] space-y-5"
      >
        {/* Simulator Top Status Bar */}
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              {activeSubject.level} · {activeSubject.code} · {negativeMarking ? '+1 / -0.25' : '+1 / 0'}
            </p>
            <h2 className="font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)] truncate">
              {activeSubject.title}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono text-sm font-bold tabular-nums ${
                isLowTime
                  ? 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400'
                  : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-ink)]'
              }`}
              aria-live="off"
              aria-label="Remaining exam time"
            >
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formatExamClock(remainSec)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="studio-focus min-h-[42px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Submit Mock
            </button>
          </div>
        </div>

        {/* Inline Submit Confirmation Banner */}
        {confirmSubmitOpen && (
          <div
            role="alertdialog"
            aria-labelledby="mock-confirm-title"
            className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <h3 id="mock-confirm-title" className="text-sm font-bold text-[var(--studio-ink)]">
                Finish and score your {activeSubject.code} mock test?
              </h3>
              <p className="text-xs text-[var(--studio-muted)] mt-0.5 tabular-nums">
                Answered: {answeredCount} · Marked: {markedCount} · Unanswered: {unansweredCount}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="studio-focus min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-xs font-semibold text-[var(--studio-ink)]"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() =>
                  finishMockTest(questions, answers, marked, negativeMarking, totalSec, remainSec)
                }
                className="studio-focus min-h-[38px] px-4 py-1.5 rounded-lg bg-[var(--studio-ink)] text-[var(--studio-bg)] text-xs font-semibold"
              >
                Confirm &amp; View Score
              </button>
            </div>
          </div>
        )}

        {/* Two-Zone Education Simulator Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Stage: Question + Options */}
          <div className="lg:col-span-8 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] overflow-hidden shadow-xs">
            {/* Completion Progress Bar */}
            <div
              aria-hidden="true"
              className="w-full h-1.5 bg-[var(--studio-surface-subtle)]"
            >
              <div
                className="h-full bg-[var(--studio-accent)] transition-all duration-200"
                style={{
                  width: `${questions.length > 0 ? Math.round(((currentIdx + 1) / questions.length) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--studio-rule)] text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-rule)] font-mono font-bold text-[var(--studio-ink)] tabular-nums">
                    Q{String(currentIdx + 1).padStart(2, '0')} / {questions.length}
                  </span>
                  <span className="text-[var(--studio-muted)] font-medium">
                    {currentQ.subSubject} · {currentQ.category}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {marked[currentIdx] && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 font-semibold text-amber-700 dark:text-amber-300">
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      <span>Review</span>
                    </span>
                  )}
                  <span className="hidden sm:inline font-mono text-[11px] text-[var(--studio-muted)]">
                    Keys 1–4 · ← →
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/45 p-4 sm:p-5 text-base sm:text-[17px] font-medium text-[var(--studio-ink)]">
                <MarkupDisplay html={currentQ.questionHtml} />
              </div>

              <div className="mt-5 space-y-2.5">
                {currentQ.optionsHtml.map((optHtml, oi) => {
                  const isSelected = chosen === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setAnswers((prev) => {
                          const next = prev.slice();
                          next[currentIdx] = oi;
                          return next;
                        });
                      }}
                      className={`studio-focus group w-full min-h-[54px] px-4 py-3.5 rounded-xl border text-left flex items-start gap-3.5 transition-all duration-150 ${
                        isSelected
                          ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]/55 text-[var(--studio-ink)] ring-1 ring-[var(--studio-accent)]/35'
                          : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:border-[var(--studio-accent)]/60 hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                          isSelected
                            ? 'bg-[var(--studio-accent)] text-white border-[var(--studio-accent)]'
                            : 'bg-[var(--studio-surface)] text-[var(--studio-muted)] border-[var(--studio-rule)] group-hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        {OPTION_LETTERS[oi] ?? oi + 1}
                      </span>
                      <span className="text-sm sm:text-base flex-1 min-w-0 leading-relaxed">
                        <MarkupDisplay html={optHtml} />
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 transition-colors ${
                          isSelected
                            ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                            : 'border-[var(--studio-rule)] bg-[var(--studio-surface)]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 pt-5 border-t border-[var(--studio-rule)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    disabled={chosen === null}
                    onClick={() => {
                      setAnswers((prev) => {
                        const next = prev.slice();
                        next[currentIdx] = null;
                        return next;
                      });
                    }}
                    className="studio-focus min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] whitespace-nowrap"
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    aria-pressed={marked[currentIdx]}
                    onClick={() => {
                      setMarked((prev) => {
                        const next = prev.slice();
                        next[currentIdx] = !next[currentIdx];
                        return next;
                      });
                    }}
                    className={`studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                      marked[currentIdx]
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{marked[currentIdx] ? 'Marked' : 'Mark Review'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (currentIdx < questions.length - 1) {
                      setCurrentIdx((i) => i + 1);
                    } else {
                      setConfirmSubmitOpen(true);
                    }
                  }}
                  className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] hover:opacity-90 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity"
                >
                  <span>{currentIdx === questions.length - 1 ? 'Finish & Submit' : 'Save & Next'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Question Palette + Dual-Coded Legend */}
          <aside
            aria-label="Mock Test Question Palette"
            className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--studio-rule)]">
              <h3 className="font-heading text-base font-bold text-[var(--studio-ink)]">
                Question Palette
              </h3>
              <span className="text-xs font-mono font-semibold tabular-nums text-[var(--studio-accent)]">
                {answeredCount}/{questions.length} answered
              </span>
            </div>

            <div className="mt-3 h-1.5 rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-200"
                style={{
                  width: `${questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] font-medium text-[var(--studio-muted)]">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">Ans ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">Rev ({markedCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">Left ({unansweredCount})</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 max-h-[340px] overflow-y-auto pr-0.5">
              {questions.map((_, idx) => {
                const isAnswered = answers[idx] !== null;
                const isMarked = marked[idx];
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ''}${isMarked ? ', marked for review' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`studio-focus relative min-h-[36px] rounded-lg border text-xs font-mono font-semibold tabular-nums flex items-center justify-center transition-colors ${
                      isCurrent
                        ? 'ring-2 ring-[var(--studio-ink)] border-[var(--studio-ink)]'
                        : ''
                    } ${
                      isMarked
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : isAnswered
                          ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-white'
                          : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    <span>{idx + 1}</span>
                    {isMarked && (
                      <Flag className="w-2.5 h-2.5 absolute top-0.5 right-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 pt-3 border-t border-[var(--studio-rule)] text-[11px] text-[var(--studio-muted)]">
              Shortcuts: press 1–4 to pick an option, or Left/Right arrow keys to switch questions.
            </p>
          </aside>
        </div>
      </section>
    );
  }

  if (phase === 'result' && result) {
    const filteredQuestions = questions
      .map((q, idx) => ({
        q,
        idx,
        ans: answers[idx] ?? null,
        isMarked: marked[idx] ?? false,
      }))
      .filter(({ q, ans, isMarked }) => {
        if (reviewFilter === 'wrong') return ans !== null && ans !== q.answer;
        if (reviewFilter === 'correct') return ans === q.answer;
        if (reviewFilter === 'skipped') return ans === null;
        if (reviewFilter === 'marked') return isMarked;
        return true;
      });

    return (
      <section
        id="mock-test"
        aria-labelledby="mock-result-heading"
        className="py-10 sm:py-12 border-b border-[var(--studio-rule)] space-y-6"
      >
        {/* Scorecard Hero */}
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--studio-rule)]">
            <div>
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)] flex items-center gap-1.5">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>Mock Test Completed · Saved to Progress History</span>
              </p>
              <h2
                id="mock-result-heading"
                className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[var(--studio-ink)]"
              >
                {activeSubject.code}: {activeSubject.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--studio-muted)] font-mono tabular-nums">
                Time taken: {formatExamClock(result.elapsedSec)} · Marking:{' '}
                {result.negativeMarking ? '+1 / -0.25' : '+1 / 0'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setRankCardOpen(true)}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--studio-accent)]/50 bg-[var(--studio-accent-soft)]/50 hover:bg-[var(--studio-accent-soft)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                <span>Share Rank Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Configure New Mock</span>
              </button>
              <button
                type="button"
                onClick={() => void handleStartMock()}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Retake Fresh Set</span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-4">
              <p className="font-heading text-3xl font-bold font-mono tabular-nums text-[var(--studio-accent)]">
                {result.percentage}%
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-1">
                Net Score: {result.netScore}/{result.totalQuestions}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-4">
              <p className="font-heading text-2xl font-bold font-mono tabular-nums text-[var(--studio-tag-html-ink)]">
                {result.correct}
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-1">Correct</p>
            </div>
            <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-4">
              <p className="font-heading text-2xl font-bold font-mono tabular-nums text-[var(--studio-tag-pdf-ink)]">
                {result.wrong}
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-1">Incorrect</p>
            </div>
            <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-4">
              <p className="font-heading text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {result.skipped}
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-1">Skipped</p>
            </div>
            <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-4 col-span-2 sm:col-span-1">
              <p className="font-heading text-2xl font-bold font-mono tabular-nums text-[var(--studio-ink)]">
                {result.accuracyPct}%
              </p>
              <p className="text-xs text-[var(--studio-muted)] mt-1">Attempt Accuracy</p>
            </div>
          </div>

          {/* Sub-Subject Breakdown */}
          {result.subSubjectBreakdown.length > 0 && (
            <div className="mt-6 pt-6 border-t border-[var(--studio-rule)]">
              <h3 className="font-heading text-base font-bold text-[var(--studio-ink)] mb-3">
                Section-Wise Accuracy Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.subSubjectBreakdown.map((section) => (
                  <div
                    key={section.subSubject}
                    className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[var(--studio-ink)]">
                      <span className="truncate">{section.subSubject}</span>
                      <span className="font-mono tabular-nums text-xs text-[var(--studio-accent)] shrink-0">
                        {section.correct}/{section.total} ({section.accuracyPct}% acc)
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--studio-accent)]"
                        style={{
                          width: `${
                            section.total > 0 ? Math.round((section.correct / section.total) * 100) : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Solution Review Filter + Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-heading text-xl font-bold text-[var(--studio-ink)]">
              Question &amp; Explanation Review
            </h3>
            <div role="group" aria-label="Filter reviewed questions" className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${questions.length})` },
                  { id: 'wrong', label: `Wrong (${result.wrong})` },
                  { id: 'skipped', label: `Skipped (${result.skipped})` },
                  { id: 'correct', label: `Correct (${result.correct})` },
                  { id: 'marked', label: `Marked (${result.markedCount})` },
                ] as Array<{ id: ReviewFilter; label: string }>
              ).map((tab) => {
                const active = reviewFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setReviewFilter(tab.id)}
                    className={`studio-focus min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                      active
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                        : 'bg-[var(--studio-surface)] text-[var(--studio-muted)] border-[var(--studio-rule)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-8 text-center text-sm text-[var(--studio-muted)]">
              No questions match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map(({ q, idx, ans }) => {
                const isCorrect = ans === q.answer;
                const isSkipped = ans === null;
                return (
                  <div
                    key={q.uid}
                    className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--studio-rule)] text-xs">
                      <span className="font-mono font-semibold text-[var(--studio-muted)]">
                        Q{idx + 1} · {q.subSubject} · {q.sourceTitle}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isSkipped
                            ? 'text-[var(--studio-muted)]'
                            : isCorrect
                              ? 'text-[var(--studio-tag-html-ink)]'
                              : 'text-[var(--studio-tag-pdf-ink)]'
                        }`}
                      >
                        {isSkipped ? (
                          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : isCorrect ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isSkipped ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}</span>
                      </span>
                    </div>

                    <div className="mt-3 text-sm sm:text-base font-medium text-[var(--studio-ink)]">
                      <MarkupDisplay html={q.questionHtml} />
                    </div>

                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.optionsHtml.map((optHtml, oi) => {
                        const optionRight = oi === q.answer;
                        const optionUserWrong = ans === oi && oi !== q.answer;
                        return (
                          <div
                            key={oi}
                            className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2 ${
                              optionRight
                                ? 'border-emerald-500/50 bg-emerald-500/10 text-[var(--studio-ink)] font-semibold'
                                : optionUserWrong
                                  ? 'border-red-500/50 bg-red-500/10 text-[var(--studio-ink)]'
                                  : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-muted)]'
                            }`}
                          >
                            <span className="font-mono font-bold shrink-0">
                              {OPTION_LETTERS[oi]}.
                            </span>
                            <div className="flex-1 min-w-0">
                              <MarkupDisplay html={optHtml} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {q.explanationHtml && (
                      <div className="mt-3 rounded-xl bg-[var(--studio-surface-subtle)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--studio-muted)]">
                        <strong className="text-[var(--studio-ink)]">Explanation: </strong>
                        {parseQuizMarkup(q.explanationHtml).plainText}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <RankCardStudioModal
          open={rankCardOpen}
          initialData={{
            studentName,
            level: activeLevel,
            headlineTitle: `${activeSubject.code}: ${activeSubject.title}`,
            scorePct: result.percentage,
            scoreDetail: `${result.netScore}/${result.totalQuestions} (${result.accuracyPct}% acc)`,
            rankLabel: result.percentage >= 60 ? 'Exemption Zone' : 'Mock Finisher',
            badgesLabel,
          }}
          referralCode={referralCode}
          palette={palette}
          onClose={() => setRankCardOpen(false)}
          onRecordDownload={() => onRecordDownload?.()}
          onRecordShare={() => onRecordShare?.()}
        />
      </section>
    );
  }

  return (
    <section
      id="mock-test"
      aria-labelledby="mock-lobby-heading"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--studio-rule)]">
        <div>
          <p className="text-xs font-mono font-semibold tracking-wide text-[var(--studio-accent)] flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Timed ICMAI Exam Simulation</span>
          </p>
          <h2
            id="mock-lobby-heading"
            className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
          >
            Subject-Wise ICMAI Mock Test Simulator
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)] max-w-2xl">
            Combine Module Questions, Topic-Wise banks, MQPs, and PYQs into a unified timed exam with question palette, negative marking, and section analytics.
          </p>
        </div>

        <div
          role="group"
          aria-label="Mock Test syllabus level"
          className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] self-start lg:self-auto shrink-0"
        >
          {(['Foundation', 'Intermediate'] as StudyLevel[]).map((lvl) => {
            const active = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectLevel(lvl)}
                className={`studio-focus min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      {/* Step 1: Select Paper */}
      <div className="mt-6">
        <h3 className="text-xs font-mono font-semibold uppercase tracking-wide text-[var(--studio-muted)] mb-3">
          1. Select {activeLevel} Paper
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {levelSubjects.map((subject) => {
            const isSelected = activeSubject.id === subject.id;
            const quizCount = (materialsBySubject[subject.id] ?? []).filter(
              (m) => m.type === 'html',
            ).length;
            return (
              <button
                key={subject.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectSubject(subject.id)}
                className={`studio-focus text-left rounded-xl border p-4 transition-colors flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-surface)] shadow-sm'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-surface)]/65 hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                <div>
                  <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                    {subject.code}
                    {subject.group ? ` · ${subject.group}` : ''}
                  </p>
                  <p className="mt-1 font-heading text-sm font-bold text-[var(--studio-ink)] leading-snug">
                    {subject.title}
                  </p>
                </div>
                <p className="text-xs text-[var(--studio-muted)] tabular-nums">
                  {quizCount} MCQ sets pooled
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2 & 3: Exam Format & Start */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
          <h3 className="text-xs font-mono font-semibold uppercase tracking-wide text-[var(--studio-muted)] mb-3">
            2. Choose Mock Length
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {MOCK_TEST_PRESETS.map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPresetId(preset.id)}
                  className={`studio-focus text-left rounded-xl border p-3.5 transition-colors ${
                    active
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-bg)]'
                      : 'border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/55 hover:bg-[var(--studio-surface-hover)]'
                  }`}
                >
                  <p className="font-heading text-sm font-bold text-[var(--studio-ink)]">
                    {preset.label}
                  </p>
                  <p className="mt-1 text-xs text-[var(--studio-muted)] leading-snug">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wide text-[var(--studio-muted)] mb-3">
              3. Marking Scheme &amp; Launch
            </h3>
            <div role="group" aria-label="Marking scheme" className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={!negativeMarking}
                onClick={() => setNegativeMarking(false)}
                className={`studio-focus min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  !negativeMarking
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                }`}
              >
                Standard (+1 / 0)
              </button>
              <button
                type="button"
                aria-pressed={negativeMarking}
                onClick={() => setNegativeMarking(true)}
                className={`studio-focus min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  negativeMarking
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                }`}
              >
                Negative (+1 / -0.25)
              </button>
            </div>
          </div>

          {loadError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[var(--studio-ink)]"
            >
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleStartMock()}
            className="studio-focus inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-all duration-150"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Start {activeSubject.code} Mock Test</span>
          </button>
        </div>
      </div>
    </section>
  );
}
