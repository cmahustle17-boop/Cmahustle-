import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckSquare,
  ListChecks,
  MessageSquareText,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getSubjectsByLevel, type StudyLevel, type SubjectDefinition } from '../data/syllabus';
import { useAiTutor } from '../hooks/useAiTutor';
import { AI_QUICK_PROMPTS, cleanFormulaLine, type AiTutorMode } from '../utils/aiTutor';
import type { MaterialItem } from '../utils/materials';
import type { ParsedQuizResult } from '../utils/quizResults';
import { AiQuizGeneratorPanel } from './AiQuizGeneratorPanel';

interface AiTutorSectionProps {
  activeLevel: StudyLevel;
  selectedSubject: SubjectDefinition;
  onQuizCompleted?: (item: MaterialItem, result: ParsedQuizResult) => void;
}

type AiWorkspaceTab = 'tutor' | 'quiz-generator';

const MODE_OPTIONS: Array<{
  id: AiTutorMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'doubt',
    label: 'Concept Doubt',
    description: 'Law sections, AS/Ind AS rules & concepts',
    icon: BookOpen,
  },
  {
    id: 'formula_help',
    label: 'Formula & Numericals',
    description: 'Step-by-step Costing, Maths & FM derivations',
    icon: Calculator,
  },
  {
    id: 'mcq_explain',
    label: 'MCQ Explanation',
    description: 'Understand correct answers & exam traps',
    icon: CheckSquare,
  },
];

function renderInlineSegments(line: string): React.ReactNode[] {
  const cleaned = cleanFormulaLine(line);
  const tokens = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--studio-ink)]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--studio-surface-subtle)] border border-[var(--studio-rule)] font-mono text-xs text-[var(--studio-ink)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedAiAnswer({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--studio-ink)]">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-1" aria-hidden="true" />;
        }

        if (/^-{3,}$/.test(line)) {
          return <hr key={index} className="border-[var(--studio-rule)] my-2" />;
        }

        if (line.startsWith('### ') || line.startsWith('## ')) {
          const heading = line.replace(/^#{2,3}\s+/, '');
          return (
            <h4 key={index} className="font-heading text-sm sm:text-base font-bold pt-1 text-[var(--studio-ink)]">
              {renderInlineSegments(heading)}
            </h4>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span aria-hidden="true" className="text-[var(--studio-accent)] font-bold mt-0.5">
                ·
              </span>
              <span className="min-w-0 flex-1">{renderInlineSegments(bulletMatch[1])}</span>
            </div>
          );
        }

        const numberedMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="font-mono text-xs font-semibold text-[var(--studio-accent)] mt-0.5 shrink-0">
                {numberedMatch[1]}
              </span>
              <span className="min-w-0 flex-1">{renderInlineSegments(numberedMatch[2])}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineSegments(line)}</p>;
      })}
    </div>
  );
}

export function AiTutorSection({
  activeLevel,
  selectedSubject,
  onQuizCompleted,
}: AiTutorSectionProps) {
  const [activeTab, setActiveTab] = useState<AiWorkspaceTab>('tutor');
  const [tutorLevel, setTutorLevel] = useState<StudyLevel>(activeLevel);
  const [paperId, setPaperId] = useState<string>(selectedSubject.id);
  const [mode, setMode] = useState<AiTutorMode>('doubt');
  const [question, setQuestion] = useState('');

  const { messages, loading, error, askQuestion, clearMessages, clearError } = useAiTutor();

  useEffect(() => {
    setTutorLevel(activeLevel);
  }, [activeLevel]);

  useEffect(() => {
    setPaperId(selectedSubject.id);
  }, [selectedSubject.id]);

  const levelPapers = useMemo(() => getSubjectsByLevel(tutorLevel), [tutorLevel]);

  const activePaper = useMemo(
    () => levelPapers.find((p) => p.id === paperId) ?? null,
    [levelPapers, paperId],
  );

  const paperLabel = activePaper
    ? `${activePaper.level} · ${activePaper.code}: ${activePaper.title}`
    : `${tutorLevel} (All Papers)`;

  const quickPrompts = useMemo(
    () => AI_QUICK_PROMPTS.filter((prompt) => prompt.level === tutorLevel),
    [tutorLevel],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const ok = await askQuestion({
      question,
      level: tutorLevel,
      paperId: activePaper ? activePaper.id : null,
      paperLabel,
      mode,
    });
    if (ok) {
      setQuestion('');
    }
  };

  const handleQuickPrompt = async (prompt: (typeof AI_QUICK_PROMPTS)[number]) => {
    if (loading) return;
    setTutorLevel(prompt.level);
    setPaperId(prompt.paperId);
    setMode(prompt.mode);
    setQuestion(prompt.question);

    const matched = getSubjectsByLevel(prompt.level).find((p) => p.id === prompt.paperId);
    const label = matched
      ? `${matched.level} · ${matched.code}: ${matched.title}`
      : `${prompt.level} (All Papers)`;

    const ok = await askQuestion({
      question: prompt.question,
      level: prompt.level,
      paperId: prompt.paperId,
      paperLabel: label,
      mode: prompt.mode,
    });
    if (ok) {
      setQuestion('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (question.trim().length >= 3 && !loading) {
        void handleSubmit(e);
      }
    }
  };

  return (
    <section
      id="ai-tutor"
      aria-labelledby="ai-tutor-heading"
      className="scroll-mt-24 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--studio-rule)]">
        <div>
          <p className="text-xs font-mono font-semibold tracking-wide text-[var(--studio-accent)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>AI Study Assistant · ICMAI Syllabus</span>
          </p>
          <h2
            id="ai-tutor-heading"
            className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
          >
            Ask CMA AI Doubt &amp; Formula Tutor
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)] max-w-2xl">
            Get clear explanations for Contract Act, Accounting Standards, Costing formulas, Income
            Tax, GST, and tricky MCQ concepts in English or Hinglish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
          <div
            role="group"
            aria-label="AI Tutor syllabus level"
            className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]"
          >
            {(['Foundation', 'Intermediate'] as StudyLevel[]).map((lvl) => {
              const active = tutorLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTutorLevel(lvl);
                    const first = getSubjectsByLevel(lvl)[0];
                    setPaperId(first ? first.id : '');
                  }}
                  className={`studio-focus min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

          <div className="min-w-[210px] sm:min-w-[240px]">
            <label htmlFor="ai-paper-select" className="sr-only">
              Select CMA Paper Context
            </label>
            <select
              id="ai-paper-select"
              value={activePaper ? activePaper.id : ''}
              onChange={(e) => setPaperId(e.target.value)}
              className="studio-focus w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-xs sm:text-sm font-medium text-[var(--studio-ink)]"
            >
              <option value="">All {tutorLevel} Papers</option>
              {levelPapers.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code}: {subject.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Workspace Tab Switcher: Doubt Tutor vs Quiz & Case Generator */}
      <div
        role="tablist"
        aria-label="AI study workspace mode"
        className="mt-5 inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tutor'}
          onClick={() => setActiveTab('tutor')}
          className={`studio-focus inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'tutor'
              ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
              : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
          }`}
        >
          <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          <span>Doubt &amp; Formula Tutor</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quiz-generator'}
          onClick={() => setActiveTab('quiz-generator')}
          className={`studio-focus inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'quiz-generator'
              ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
              : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
          }`}
        >
          <ListChecks className="w-4 h-4" aria-hidden="true" />
          <span>Custom Quiz &amp; Case Generator</span>
        </button>
      </div>

      {activeTab === 'quiz-generator' ? (
        <AiQuizGeneratorPanel
          tutorLevel={tutorLevel}
          paperId={paperId}
          onChangeLevel={(lvl) => {
            setTutorLevel(lvl);
            const first = getSubjectsByLevel(lvl)[0];
            setPaperId(first ? first.id : '');
          }}
          onChangePaperId={setPaperId}
          onQuizCompleted={onQuizCompleted}
        />
      ) : (
        <>
          {/* Mode Switcher */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {MODE_OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = mode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(option.id)}
              className={`studio-focus text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                active
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface)] shadow-sm'
                  : 'border-[var(--studio-rule)] bg-[var(--studio-surface)]/60 hover:bg-[var(--studio-surface-hover)]'
              }`}
            >
              <Icon
                aria-hidden={true}
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  active ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-muted)]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--studio-ink)]">{option.label}</p>
                <p className="text-xs text-[var(--studio-muted)] mt-0.5 leading-snug">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Workspace Box */}
      <div className="mt-5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] overflow-hidden">
        {/* Quick Prompts Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-[var(--studio-muted)] whitespace-nowrap shrink-0">
            Quick {tutorLevel} Prompts:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                disabled={loading}
                onClick={() => void handleQuickPrompt(prompt)}
                className="studio-focus min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:border-[var(--studio-ink)] hover:text-[var(--studio-ink)] text-xs font-medium text-[var(--studio-muted)] transition-colors disabled:opacity-50"
              >
                {prompt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Area */}
        <div
          aria-live="polite"
          className="px-4 sm:px-6 py-5 space-y-4 min-h-[200px] max-h-[440px] overflow-y-auto"
        >
          {messages.length === 0 && !loading && (
            <div className="py-6 text-center max-w-lg mx-auto">
              <p className="font-heading text-base font-bold text-[var(--studio-ink)]">
                Ask any doubt from {activePaper ? `${activePaper.code}` : `${tutorLevel} syllabus`}
              </p>
              <p className="mt-1.5 text-sm text-[var(--studio-muted)] leading-relaxed">
                Paste an MCQ you got wrong, ask for a Costing/FM formula derivation, or ask for a
                section summary in English or Hinglish.
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 ${
                  isUser
                    ? 'border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] ml-auto max-w-2xl'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] mr-auto max-w-3xl'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--studio-rule)]/70">
                  <span className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                    {isUser ? 'You' : 'CMA AI Tutor'}
                    {msg.paperLabel ? ` · ${msg.paperLabel.split(':')[0]}` : ''}
                  </span>
                  {!isUser && (
                    <span className="text-[11px] font-mono text-[var(--studio-muted)]">
                      CMA Chatbot
                    </span>
                  )}
                </div>

                {isUser ? (
                  <p className="text-sm text-[var(--studio-ink)] leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </p>
                ) : (
                  <FormattedAiAnswer text={msg.text} />
                )}
              </div>
            );
          })}

          {loading && (
            <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-4 max-w-xl">
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                CMA AI Tutor
              </p>
              <p className="mt-1.5 text-sm text-[var(--studio-muted)] animate-pulse">
                Reviewing ICMAI syllabus and preparing your answer...
              </p>
            </div>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-[var(--studio-ink)]"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="min-w-0 leading-relaxed">{error}</p>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="studio-focus text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Composer Form */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-6 py-4 border-t border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]"
        >
          <label htmlFor="ai-tutor-input" className="sr-only">
            Ask a CMA Foundation or Intermediate doubt
          </label>
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <textarea
              id="ai-tutor-input"
              rows={2}
              maxLength={800}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your CMA question, law section, or formula doubt (e.g., EOQ formula or Contract Act consideration rules)..."
              className="studio-focus flex-1 w-full min-h-[54px] px-3.5 py-2.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)] resize-y"
            />

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearMessages}
                  disabled={loading}
                  aria-label="Clear AI chat history"
                  className="studio-focus inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}

              <button
                type="submit"
                disabled={loading || question.trim().length < 3}
                className="studio-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] disabled:opacity-50 text-[var(--studio-cta-ink)] text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0"
              >
                <span>{loading ? 'Answering...' : 'Ask AI'}</span>
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[var(--studio-muted)]">
            Context: {paperLabel} · Press Enter to send, Shift+Enter for new line.
          </p>
        </form>
      </div>
        </>
      )}
    </section>
  );
}
