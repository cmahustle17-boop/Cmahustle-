import React, { useState } from 'react';
import { BookMarked, ExternalLink } from 'lucide-react';
import notesBannerImg from '../assets/images/banner_notes_archive_1795889082199.jpg';
import { STUDY_NOTES_COLLECTIONS } from '../data/notes';
import type { StudyLevel } from '../data/syllabus';
import { buildHashRoute, type AppPageId } from '../utils/routes';

interface NotesSectionProps {
  activeLevel: StudyLevel;
  onNavigate: (page: AppPageId) => void;
}

const NOTES_BANNER_IMAGE = notesBannerImg;
const NOTES_BANNER_FALLBACK = './images/notes-banner.jpg';

export function NotesSection({ activeLevel, onNavigate }: NotesSectionProps) {
  const [bannerSrc, setBannerSrc] = useState(NOTES_BANNER_IMAGE);

  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="py-8 sm:py-12 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
        <div>
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
            <h1
              id="notes-heading"
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
            >
              Study Notes
            </h1>
          </div>
          <p className="mt-1 text-sm sm:text-base text-[var(--studio-muted)]">
            Complete subject-wise chapter notes and revision packs organized by course level.
          </p>
        </div>

        <a
          href={buildHashRoute({ page: 'cards' })}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('cards');
          }}
          className="studio-focus inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <span>Formula &amp; Revision Cards</span>
        </a>
      </div>

      {/* Editorial Study Archive Visual Banner */}
      <div className="group relative rounded-2xl overflow-hidden border border-[var(--studio-rule)] bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 mb-6 min-h-[168px] sm:min-h-[196px] flex items-end">
        <img
          src={bannerSrc}
          alt="Reference library study table with bound volumes and desk lamp"
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (bannerSrc !== NOTES_BANNER_FALLBACK) {
              setBannerSrc(NOTES_BANNER_FALLBACK);
            }
          }}
          className="studio-image-zoom absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20"
        />
        <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
          <div>
            <p className="text-xs font-mono text-amber-300">
              Complete Revision Archive · Free Student Access
            </p>
            <h2 className="mt-1 font-heading text-lg sm:text-xl font-bold">
              Foundation Notes &amp; Inter Notes Library
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 max-w-md">
            Handwritten summaries, statutory notes, and formula sheets ready for direct download.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STUDY_NOTES_COLLECTIONS.map((collection) => {
          const isCurrentLevel = collection.level === activeLevel;
          return (
            <article
              key={collection.id}
              className={`studio-card-hover rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                isCurrentLevel
                  ? 'bg-[var(--studio-surface)] border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)] shadow-sm'
                  : 'bg-[var(--studio-surface)] border-[var(--studio-rule)]'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                  <span className="font-semibold text-[var(--studio-accent)] whitespace-nowrap">
                    {collection.scopeLabel}
                  </span>
                  <span className="whitespace-nowrap">Complete Notes</span>
                </div>

                <h3 className="mt-2 font-heading text-xl font-bold text-[var(--studio-ink)]">
                  {collection.title}
                </h3>

                <p className="mt-2 text-sm text-[var(--studio-muted)] leading-relaxed">
                  {collection.description}
                </p>

                <p className="mt-3 pt-3 border-t border-[var(--studio-rule)] text-xs text-[var(--studio-muted)] leading-relaxed">
                  <span className="font-semibold text-[var(--studio-ink)]">Includes: </span>
                  {collection.subjectsCovered}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a
                  href={collection.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${collection.title}`}
                  className="studio-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  <span>Open {collection.title}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => onNavigate('quizzes')}
                  className="studio-focus inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
                >
                  Paper-Wise PDFs &amp; Quizzes
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
