import React from 'react';
import { getSubjectsByLevel, type StudyLevel } from '../data/syllabus';

interface QuizzesPaperBarProps {
  activeLevel: StudyLevel;
  selectedSubjectId: string;
  onSelectLevel: (level: StudyLevel) => void;
  onSelectSubject: (subjectId: string) => void;
}

export function QuizzesPaperBar({
  activeLevel,
  selectedSubjectId,
  onSelectLevel,
  onSelectSubject,
}: QuizzesPaperBarProps) {
  const papers = getSubjectsByLevel(activeLevel);

  return (
    <section
      aria-label="Quick paper switcher"
      className="py-5 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--studio-accent)]">
            Quiz &amp; Study Material Browser
          </p>
          <h1 className="mt-0.5 font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--studio-ink)]">
            Practice Quizzes &amp; Paper Materials
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--studio-muted)]">
            Browse Foundation and Intermediate MCQ banks, module tests, MQPs, PYQs, and notes.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter papers by level"
          className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] self-start sm:self-auto shrink-0"
        >
          {(['Foundation', 'Intermediate'] as const).map((lvl) => {
            const active = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectLevel(lvl)}
                className={`studio-focus min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {papers.map((paper) => {
          const active = paper.id === selectedSubjectId;
          const groupTag =
            paper.group === 'Group I' ? 'G1' : paper.group === 'Group II' ? 'G2' : null;
          return (
            <button
              key={paper.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectSubject(paper.id)}
              className={`studio-focus min-h-[48px] px-3.5 py-2 rounded-xl border text-left transition-all min-w-0 ${
                active
                  ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-ink)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/35'
                  : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-mono font-bold ${
                    active ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                  }`}
                >
                  {paper.code}
                </span>
                {groupTag && (
                  <span className="text-[10px] font-mono font-semibold text-[var(--studio-muted)]">
                    {groupTag}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--studio-muted)] truncate">
                {paper.title}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
