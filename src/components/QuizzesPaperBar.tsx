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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[var(--studio-ink)]">
            Practice Quizzes &amp; Paper Materials
          </h1>
          <p className="text-xs sm:text-sm text-[var(--studio-muted)]">
            Switch between Foundation and Intermediate papers anytime below.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter papers by level"
          className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] self-start sm:self-auto"
        >
          {(['Foundation', 'Intermediate'] as const).map((lvl) => {
            const active = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectLevel(lvl)}
                className={`studio-focus min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {papers.map((paper) => {
          const active = paper.id === selectedSubjectId;
          return (
            <button
              key={paper.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectSubject(paper.id)}
              className={`studio-focus min-h-[40px] px-3.5 py-1.5 rounded-xl border text-left transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                  : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
              }`}
            >
              <span className="text-xs font-mono font-semibold">{paper.code}</span>
              <span className="ml-1.5 text-xs opacity-85 hidden sm:inline">
                · {paper.title.length > 26 ? `${paper.title.slice(0, 26)}…` : paper.title}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
