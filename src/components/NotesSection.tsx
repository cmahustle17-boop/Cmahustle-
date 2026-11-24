import React from 'react';
import { BookMarked, ExternalLink } from 'lucide-react';
import { STUDY_NOTES_COLLECTIONS } from '../data/notes';
import type { StudyLevel } from '../data/syllabus';

interface NotesSectionProps {
  activeLevel: StudyLevel;
}

export function NotesSection({ activeLevel }: NotesSectionProps) {
  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="scroll-mt-20 py-10 sm:py-12 border-b border-[var(--ledger-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
        <div>
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[var(--ledger-ink)]" aria-hidden="true" />
            <h2
              id="notes-heading"
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]"
            >
              Study Notes
            </h2>
          </div>
          <p className="mt-1 text-sm sm:text-base text-[var(--ledger-muted)]">
            Complete subject-wise notes and revision material organized by course level.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STUDY_NOTES_COLLECTIONS.map((collection) => {
          const isCurrentLevel = collection.level === activeLevel;
          return (
            <article
              key={collection.id}
              className={`rounded-lg border p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors ${
                isCurrentLevel
                  ? 'bg-[var(--ledger-surface)] border-[var(--ledger-ink)] shadow-sm'
                  : 'bg-transparent border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                  <span className="font-semibold text-[var(--ledger-ink)] whitespace-nowrap">
                    {collection.scopeLabel}
                  </span>
                  <span className="whitespace-nowrap">Complete Notes</span>
                </div>

                <h3 className="mt-2 font-heading text-xl font-bold text-[var(--ledger-ink)]">
                  {collection.title}
                </h3>

                <p className="mt-2 text-sm text-[var(--ledger-muted)] leading-relaxed">
                  {collection.description}
                </p>

                <p className="mt-3 pt-3 border-t border-[var(--ledger-rule)] text-xs text-[var(--ledger-muted)] leading-relaxed">
                  <span className="font-semibold text-[var(--ledger-ink)]">Includes: </span>
                  {collection.subjectsCovered}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <a
                  href={collection.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${collection.title}`}
                  className="ledger-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open {collection.title}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
