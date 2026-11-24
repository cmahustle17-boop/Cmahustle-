import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  getSubjectsByLevel,
  type StudyLevel,
  type SubjectDefinition,
} from '../data/syllabus';
import type { MaterialItem } from '../utils/materials';

interface SubjectDirectoryProps {
  activeLevel: StudyLevel;
  selectedSubjectId: string;
  materialsBySubject: Record<string, MaterialItem[]>;
  onSelectLevel: (level: StudyLevel) => void;
  onSelectSubject: (subjectId: string) => void;
}

interface SubjectCardProps {
  subject: SubjectDefinition;
  items: MaterialItem[];
  isSelected: boolean;
  onSelect: () => void;
}

function formatSubjectCountSummary(quizCount: number, pdfCount: number): string {
  if (quizCount === 0 && pdfCount === 0) {
    return '2 Sub-Subjects';
  }
  const parts: string[] = [];
  if (quizCount > 0) {
    parts.push(`${quizCount} ${quizCount === 1 ? 'Quiz' : 'Quizzes'}`);
  }
  if (pdfCount > 0) {
    parts.push(`${pdfCount} ${pdfCount === 1 ? 'PDF' : 'PDFs'}`);
  }
  return parts.join(' · ');
}

function SubjectCard({ subject, items, isSelected, onSelect }: SubjectCardProps) {
  const quizCount = items.filter((item) => item.type === 'html').length;
  const pdfCount = items.filter((item) => item.type === 'pdf').length;
  const summaryLabel = formatSubjectCountSummary(quizCount, pdfCount);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`ledger-focus group text-left w-full p-5 rounded-lg border transition-colors flex flex-col justify-between gap-4 ${
        isSelected
          ? 'bg-[var(--ledger-surface)] border-[var(--ledger-ink)] shadow-sm'
          : 'bg-transparent border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
          <span className="font-semibold text-[var(--ledger-ink)]">
            {subject.code}
            {subject.group ? ` · ${subject.group}` : ''}
          </span>
          <span>{summaryLabel}</span>
        </div>

        <h3 className="mt-2 font-heading text-lg font-bold leading-snug text-[var(--ledger-ink)]">
          {subject.title}
        </h3>

        <ol className="mt-3 space-y-1 text-sm text-[var(--ledger-muted)]">
          <li className="flex items-baseline gap-2">
            <span className="font-mono text-xs tabular-nums text-[var(--ledger-muted)]">
              1.
            </span>
            <span>{subject.subSubjects[0]}</span>
          </li>
          <li className="flex items-baseline gap-2">
            <span className="font-mono text-xs tabular-nums text-[var(--ledger-muted)]">
              2.
            </span>
            <span>{subject.subSubjects[1]}</span>
          </li>
        </ol>
      </div>

      <div className="pt-3 border-t border-[var(--ledger-rule)] flex items-center justify-between text-xs sm:text-sm font-semibold text-[var(--ledger-ink)]">
        <span>{isSelected ? 'Selected Paper' : 'Open Quizzes & Notes'}</span>
        {isSelected ? (
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowRight
            className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
            aria-hidden="true"
          />
        )}
      </div>
    </button>
  );
}

export function SubjectDirectory({
  activeLevel,
  selectedSubjectId,
  materialsBySubject,
  onSelectLevel,
  onSelectSubject,
}: SubjectDirectoryProps) {
  const subjects = getSubjectsByLevel(activeLevel);
  const groupOneSubjects = subjects.filter((s) => s.group === 'Group I');
  const groupTwoSubjects = subjects.filter((s) => s.group === 'Group II');

  const handleChooseSubject = (subjectId: string) => {
    onSelectSubject(subjectId);
    const workspaceEl = document.getElementById('workspace');
    if (workspaceEl) {
      workspaceEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="subjects"
      className="scroll-mt-20 py-10 sm:py-12 border-b border-[var(--ledger-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]">
            Course Subjects
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--ledger-muted)]">
            Select a paper to open its two sub-subjects, interactive quizzes, and study notes.
          </p>
        </div>

        <div
          role="group"
          aria-label="Course level selector"
          className="inline-flex items-center p-1 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] self-start md:self-auto"
        >
          <button
            type="button"
            aria-pressed={activeLevel === 'Foundation'}
            onClick={() => onSelectLevel('Foundation')}
            className={`ledger-focus min-h-[40px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeLevel === 'Foundation'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
            }`}
          >
            Foundation (4 Papers)
          </button>
          <button
            type="button"
            aria-pressed={activeLevel === 'Intermediate'}
            onClick={() => onSelectLevel('Intermediate')}
            className={`ledger-focus min-h-[40px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeLevel === 'Intermediate'
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
            }`}
          >
            Intermediate (8 Papers)
          </button>
        </div>
      </div>

      {activeLevel === 'Foundation' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              items={materialsBySubject[subject.id] ?? []}
              isSelected={selectedSubjectId === subject.id}
              onSelect={() => handleChooseSubject(subject.id)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <div>
            <h3 className="text-sm font-semibold tracking-wide text-[var(--ledger-muted)] mb-3">
              Intermediate Group I · Papers 5 to 8
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groupOneSubjects.map((subject) => (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  items={materialsBySubject[subject.id] ?? []}
                  isSelected={selectedSubjectId === subject.id}
                  onSelect={() => handleChooseSubject(subject.id)}
                />
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-wide text-[var(--ledger-muted)] mb-3">
              Intermediate Group II · Papers 9 to 12
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groupTwoSubjects.map((subject) => (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  items={materialsBySubject[subject.id] ?? []}
                  isSelected={selectedSubjectId === subject.id}
                  onSelect={() => handleChooseSubject(subject.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
