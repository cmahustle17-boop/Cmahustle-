import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenText,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getSubjectsByLevel, type StudyLevel } from '../data/syllabus';
import {
  AI_QUIZ_TOPIC_PRESETS,
  type AiQuizDifficulty,
  type AiQuizMode,
  type GeneratedAiQuiz,
} from '../utils/aiQuiz';
import type { MaterialItem } from '../utils/materials';
import type { ParsedQuizResult } from '../utils/quizResults';

interface AiQuizGeneratorPanelProps {
  tutorLevel: StudyLevel;
  paperId: string;
  onChangeLevel: (level: StudyLevel) => void;
  onChangePaperId: (paperId: string) => void;
  onQuizCompleted?: (item: MaterialItem, result: ParsedQuizResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function AiQuizGeneratorPanel({
  tutorLevel,
  paperId,
  onChangeLevel,
  onChangePaperId,
  onQuizCompleted,
}: AiQuizGeneratorPanelProps) {
  const [mode, setMode] = useState<AiQuizMode>('mcq');
  const [count, setCount] = useState<5 | 10>(5);
  const [difficulty, setDifficulty] = useState<AiQuizDifficulty>('exam');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedQuiz, setGeneratedQuiz] = useState<GeneratedAiQuiz | null>(null);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const levelPapers = useMemo(() => getSubjectsByLevel(tutorLevel), [tutorLevel]);
  const activePaper = useMemo(
    () => levelPapers.find((p) => p.id === paperId) ?? null,
    [levelPapers, paperId],
  );
  const presets = useMemo(
    () => AI_QUIZ_TOPIC_PRESETS.filter((p) => p.level === tutorLevel),
    [tutorLevel],
  );

  const runGeneration = async (override?: {
    level: StudyLevel;
    paperId: string;
    mode: AiQuizMode;
    topic: string;
  }) => {
    const reqLevel = override?.level ?? tutorLevel;
    const reqPaperId = override?.paperId ?? (activePaper ? activePaper.id : '');
    const reqMode = override?.mode ?? mode;
    const reqTopic = (override?.topic ?? topic).trim();

    if (reqTopic.length < 3) {
      setError('Please enter a CMA topic or chapter name (at least 3 characters).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/ai-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: reqLevel,
          paperId: reqPaperId || null,
          mode: reqMode,
          count,
          difficulty,
          topic: reqTopic,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        quiz?: GeneratedAiQuiz;
        error?: string;
      } | null;

      if (!response.ok || !payload?.quiz) {
        setError(payload?.error || 'Could not generate custom quiz right now. Please try again.');
        return;
      }

      setGeneratedQuiz(payload.quiz);
      setSelectedAnswers({});
      setSubmitted(false);
    } catch {
      setError('Unable to reach the AI Quiz Builder right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!generatedQuiz || submitted) return;
    setSubmitted(true);

    if (onQuizCompleted) {
      let correct = 0;
      let wrong = 0;
      let skipped = 0;

      generatedQuiz.questions.forEach((q) => {
        const ans = selectedAnswers[q.id];
        if (typeof ans !== 'number') skipped += 1;
        else if (ans === q.correctIndex) correct += 1;
        else wrong += 1;
      });

      const totalQuestions = generatedQuiz.questions.length;
      const percentage = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;

      const syntheticItem: MaterialItem = {
        title: `AI Custom: ${generatedQuiz.title}`,
        level: tutorLevel,
        paper: activePaper ? `${activePaper.code}: ${activePaper.title}` : `${tutorLevel} Custom`,
        subjectId: activePaper?.id ?? (tutorLevel === 'Foundation' ? 'paper-1' : 'paper-5'),
        subSubject: activePaper?.subSubjects[0] ?? 'Custom Topic',
        category: 'Topic-Wise',
        type: 'html',
        file: `ai-custom/${Date.now()}`,
      };

      onQuizCompleted(syntheticItem, {
        correct,
        wrong,
        skipped,
        totalQuestions,
        score: correct,
        percentage,
      });
    }
  };

  const answeredCount = generatedQuiz
    ? generatedQuiz.questions.filter((q) => typeof selectedAnswers[q.id] === 'number').length
    : 0;

  const scoreCount = generatedQuiz
    ? generatedQuiz.questions.filter((q) => selectedAnswers[q.id] === q.correctIndex).length
    : 0;

  return (
    <div className="mt-5 space-y-5">
      {/* Builder Configuration Card */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-[var(--studio-muted)] whitespace-nowrap shrink-0">
            Quick {tutorLevel} Topics:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={loading}
                onClick={() => {
                  onChangeLevel(preset.level);
                  onChangePaperId(preset.paperId);
                  setMode(preset.mode);
                  setTopic(preset.topic);
                  void runGeneration({
                    level: preset.level,
                    paperId: preset.paperId,
                    mode: preset.mode,
                    topic: preset.topic,
                  });
                }}
                className="studio-focus min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:border-[var(--studio-ink)] hover:text-[var(--studio-ink)] text-xs font-medium text-[var(--studio-muted)] transition-colors disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Mode Switch */}
            <div>
              <p className="text-xs font-semibold text-[var(--studio-muted)] mb-1.5">Format</p>
              <div role="group" aria-label="Quiz generation format" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={mode === 'mcq'}
                  onClick={() => setMode('mcq')}
                  className={`studio-focus inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    mode === 'mcq'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Topic MCQs</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'case_study'}
                  onClick={() => setMode('case_study')}
                  className={`studio-focus inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    mode === 'case_study'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                  }`}
                >
                  <BookOpenText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Case Study</span>
                </button>
              </div>
            </div>

            {/* Question Count */}
            <div>
              <p className="text-xs font-semibold text-[var(--studio-muted)] mb-1.5">Questions</p>
              <div role="group" aria-label="Number of generated questions" className="grid grid-cols-2 gap-1.5">
                {([5, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    onClick={() => setCount(n)}
                    className={`studio-focus min-h-[40px] px-3 rounded-xl border text-xs font-semibold font-mono tabular-nums transition-colors ${
                      count === n
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                        : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                    }`}
                  >
                    {n} MCQs
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <p className="text-xs font-semibold text-[var(--studio-muted)] mb-1.5">Difficulty</p>
              <div role="group" aria-label="Quiz difficulty" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={difficulty === 'standard'}
                  onClick={() => setDifficulty('standard')}
                  className={`studio-focus min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    difficulty === 'standard'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                  }`}
                >
                  Practice
                </button>
                <button
                  type="button"
                  aria-pressed={difficulty === 'exam'}
                  onClick={() => setDifficulty('exam')}
                  className={`studio-focus min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                    difficulty === 'exam'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                      : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)]'
                  }`}
                >
                  Exam Level
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runGeneration();
            }}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <label htmlFor="ai-quiz-topic-input" className="sr-only">
              Enter topic or chapter for quiz generation
            </label>
            <input
              id="ai-quiz-topic-input"
              type="text"
              maxLength={200}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Section 17(5) Blocked Credit, Indian Contract Act Damages, or Process Costing..."
              className="studio-focus flex-1 w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
            />
            <button
              type="submit"
              disabled={loading || topic.trim().length < 3}
              className="studio-focus inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] disabled:opacity-50 text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{loading ? 'Building Quiz...' : 'Generate Quiz'}</span>
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[var(--studio-ink)]"
            >
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-8 text-center">
          <Loader2 className="w-7 h-7 text-[var(--studio-accent)] animate-spin mx-auto" aria-hidden="true" />
          <p className="mt-3 font-heading text-base font-bold text-[var(--studio-ink)]">
            Crafting {count} ICMAI {mode === 'case_study' ? 'Case-Study MCQs' : 'Topic MCQs'}...
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[var(--studio-muted)]">
            Checking sections, numerical steps, and answer explanations.
          </p>
        </div>
      )}

      {/* Interactive Generated Quiz Runner */}
      {!loading && generatedQuiz && (
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] overflow-hidden shadow-xs">
          <div className="h-1.5 w-full bg-[var(--studio-surface-subtle)]" aria-hidden="true">
            <div
              className="h-full bg-[var(--studio-accent)] transition-all duration-200"
              style={{
                width: `${generatedQuiz.questions.length > 0 ? Math.round((answeredCount / generatedQuiz.questions.length) * 100) : 0}%`,
              }}
            />
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--studio-rule)]">
              <div>
                <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                  CMA AI Quiz Builder · {generatedQuiz.questions.length} Questions
                </p>
                <h3 className="mt-1 font-heading text-xl font-bold text-[var(--studio-ink)]">
                  {generatedQuiz.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {submitted && (
                  <span className="font-mono text-sm font-bold tabular-nums text-[var(--studio-tag-html-ink)] mr-2">
                    Score: {scoreCount}/{generatedQuiz.questions.length} (
                    {Math.round((scoreCount / generatedQuiz.questions.length) * 100)}%)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setSubmitted(false);
                  }}
                  className="studio-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Answers</span>
                </button>
              </div>
            </div>

            {generatedQuiz.caseScenario && (
              <div className="rounded-xl border border-[var(--studio-accent)]/35 bg-[var(--studio-accent-soft)]/35 p-4 sm:p-5">
                <p className="text-xs font-mono font-semibold uppercase tracking-wide text-[var(--studio-accent)] mb-1.5">
                  Case Study Scenario
                </p>
                <p className="text-sm leading-relaxed text-[var(--studio-ink)] whitespace-pre-line">
                  {generatedQuiz.caseScenario}
                </p>
              </div>
            )}

            <div className="space-y-4">
              {generatedQuiz.questions.map((q, qIdx) => {
                const picked = selectedAnswers[q.id];
                const isRight = submitted && picked === q.correctIndex;
                const isWrong = submitted && typeof picked === 'number' && picked !== q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-4 sm:p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--studio-surface)] border border-[var(--studio-rule)] font-mono text-xs font-bold text-[var(--studio-accent)] shrink-0 mt-0.5">
                          Q{String(qIdx + 1).padStart(2, '0')}
                        </span>
                        <p className="text-sm sm:text-base font-semibold text-[var(--studio-ink)] leading-snug">
                          {q.question}
                        </p>
                      </div>
                      {submitted && (
                        <span className="shrink-0">
                          {isRight ? (
                            <CheckCircle2
                              className="w-5 h-5 text-[var(--studio-tag-html-ink)]"
                              aria-label="Correct"
                            />
                          ) : isWrong ? (
                            <XCircle
                              className="w-5 h-5 text-[var(--studio-tag-pdf-ink)]"
                              aria-label="Incorrect"
                            />
                          ) : null}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oi) => {
                        const isPicked = picked === oi;
                        const showCorrect = submitted && oi === q.correctIndex;
                        const showWrong = submitted && isPicked && oi !== q.correctIndex;

                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={submitted}
                            aria-pressed={isPicked}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [q.id]: oi,
                              }))
                            }
                            className={`studio-focus min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm flex items-start gap-2.5 transition-all ${
                              showCorrect
                                ? 'border-emerald-500/60 bg-emerald-500/15 text-[var(--studio-ink)] font-semibold'
                                : showWrong
                                  ? 'border-red-500/60 bg-red-500/15 text-[var(--studio-ink)]'
                                  : isPicked
                                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]/50 text-[var(--studio-ink)] font-medium ring-1 ring-[var(--studio-accent)]/35'
                                    : 'border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)]/60 hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-md font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 border ${
                                showCorrect
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : showWrong
                                    ? 'bg-red-600 text-white border-red-600'
                                    : isPicked
                                      ? 'bg-[var(--studio-accent)] text-white border-[var(--studio-accent)]'
                                      : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-rule)]'
                              }`}
                            >
                              {OPTION_LETTERS[oi]}
                            </span>
                            <span className="flex-1 min-w-0 leading-snug pt-0.5">{opt}</span>
                            {showCorrect && (
                              <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--studio-muted)]">
                        <strong className="text-[var(--studio-ink)]">
                          Correct Option ({OPTION_LETTERS[q.correctIndex]}):{' '}
                        </strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
              {answeredCount} of {generatedQuiz.questions.length} answered
            </span>

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="studio-focus min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors"
              >
                Check Answers &amp; Score
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void runGeneration()}
                className="studio-focus min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] text-sm font-semibold transition-colors"
              >
                Generate Another Set
              </button>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
