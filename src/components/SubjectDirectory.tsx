import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check } from 'lucide-react';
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

const FOUNDATION_COVER = '/src/assets/images/track_foundation_cover_1795889081133.jpg';
const INTERMEDIATE_COVER = '/src/assets/images/track_intermediate_cover_1795889082320.jpg';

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
      className={`studio-focus studio-card-hover group text-left w-full p-5 sm:p-6 rounded-2xl border flex flex-col justify-between gap-4 ${
        isSelected
          ? 'bg-[var(--studio-surface)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)] shadow-sm'
          : 'bg-[var(--studio-surface)] border-[var(--studio-rule)] hover:border-[var(--studio-accent)]/50'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-3 text-xs font-mono tabular-nums text-[var(--studio-muted)]">
          <span
            className={`font-semibold ${
              isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
            }`}
          >
            {subject.code}
            {subject.group ? ` · ${subject.group}` : ''}
          </span>
          <span>{summaryLabel}</span>
        </div>

        <h3 className="mt-2 font-heading text-lg font-bold leading-snug text-[var(--studio-ink)]">
          {subject.title}
        </h3>

        <ol className="mt-3 space-y-1.5 text-sm text-[var(--studio-muted)]">
          <li className="flex items-baseline gap-2">
            <span className="font-mono text-xs tabular-nums text-[var(--studio-muted)]">
              1.
            </span>
            <span>{subject.subSubjects[0]}</span>
          </li>
          <li className="flex items-baseline gap-2">
            <span className="font-mono text-xs tabular-nums text-[var(--studio-muted)]">
              2.
            </span>
            <span>{subject.subSubjects[1]}</span>
          </li>
        </ol>
      </div>

      <div className="pt-3 border-t border-[var(--studio-rule)] flex items-center justify-between text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
        <span className={isSelected ? 'text-[var(--studio-accent)]' : undefined}>
          {isSelected ? 'Selected Paper' : 'Open Quizzes & Notes'}
        </span>
        {isSelected ? (
          <Check className="w-4 h-4 shrink-0 text-[var(--studio-accent)]" aria-hidden="true" />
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
  const [foundationImgFailed, setFoundationImgFailed] = useState(false);
  const [interImgFailed, setInterImgFailed] = useState(false);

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
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]">
            Course Subjects
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--studio-muted)]">
            Choose a level and paper below to open its sub-subjects, quizzes, and study notes.
          </p>
        </div>

        <div
          role="group"
          aria-label="Course level selector"
          className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] self-start md:self-auto"
        >
          <button
            type="button"
            aria-pressed={activeLevel === 'Foundation'}
            onClick={() => onSelectLevel('Foundation')}
            className={`studio-focus min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeLevel === 'Foundation'
                ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
          >
            Foundation (4 Papers)
          </button>
          <button
            type="button"
            aria-pressed={activeLevel === 'Intermediate'}
            onClick={() => onSelectLevel('Intermediate')}
            className={`studio-focus min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeLevel === 'Intermediate'
                ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
          >
            Intermediate (8 Papers)
          </button>
        </div>
      </div>

      {/* Visual Course Level Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <button
          type="button"
          onClick={() => onSelectLevel('Foundation')}
          aria-pressed={activeLevel === 'Foundation'}
          className={`studio-focus studio-card-hover group text-left rounded-2xl border overflow-hidden grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[148px_minmax(0,1fr)] items-stretch ${
            activeLevel === 'Foundation'
              ? 'bg-[var(--studio-surface)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]'
              : 'bg-[var(--studio-surface)] border-[var(--studio-rule)]'
          }`}
        >
          <div className="relative bg-[var(--studio-surface-subtle)] overflow-hidden min-h-[112px]">
            {!foundationImgFailed ? (
              <img
                src={FOUNDATION_COVER}
                alt="CMA Foundation accounting and law study volumes"
                referrerPolicy="no-referrer"
                onError={() => setFoundationImgFailed(true)}
                className="studio-image-zoom absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--studio-muted)]">
                <BookOpen className="w-7 h-7" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
            <div>
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                Papers 1 to 4 · 77 Quizzes
              </p>
              <h3 className="mt-1 font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)]">
                CMA Foundation Track
              </h3>
              <p className="mt-1 text-xs text-[var(--studio-muted)] leading-relaxed">
                7,154 MCQs across Business Laws, Accounting, Maths &amp; Stats, and Economics.
              </p>
            </div>
            <p className="text-xs font-semibold text-[var(--studio-ink)]">
              {activeLevel === 'Foundation' ? 'Active Track' : 'Switch to Foundation'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectLevel('Intermediate')}
          aria-pressed={activeLevel === 'Intermediate'}
          className={`studio-focus studio-card-hover group text-left rounded-2xl border overflow-hidden grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[148px_minmax(0,1fr)] items-stretch ${
            activeLevel === 'Intermediate'
              ? 'bg-[var(--studio-surface)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]'
              : 'bg-[var(--studio-surface)] border-[var(--studio-rule)]'
          }`}
        >
          <div className="relative bg-[var(--studio-surface-subtle)] overflow-hidden min-h-[112px]">
            {!interImgFailed ? (
              <img
                src={INTERMEDIATE_COVER}
                alt="CMA Intermediate taxation and corporate finance archival binders"
                referrerPolicy="no-referrer"
                onError={() => setInterImgFailed(true)}
                className="studio-image-zoom absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--studio-muted)]">
                <BookOpen className="w-7 h-7" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
            <div>
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                Papers 5 to 12 · 100 Quizzes
              </p>
              <h3 className="mt-1 font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)]">
                CMA Intermediate Track
              </h3>
              <p className="mt-1 text-xs text-[var(--studio-muted)] leading-relaxed">
                2,277 MQP &amp; PYQ MCQs across Group I and Group II examination papers.
              </p>
            </div>
            <p className="text-xs font-semibold text-[var(--studio-ink)]">
              {activeLevel === 'Intermediate' ? 'Active Track' : 'Switch to Intermediate'}
            </p>
          </div>
        </button>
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
            <h3 className="text-sm font-semibold tracking-wide text-[var(--studio-muted)] mb-3">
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
            <h3 className="text-sm font-semibold tracking-wide text-[var(--studio-muted)] mb-3">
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
