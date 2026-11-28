import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Layers, Search, X } from 'lucide-react';
import { REVISION_CARDS } from '../data/revisionCards';
import type { StudyLevel } from '../data/syllabus';
import {
  filterRevisionCards,
  type RevisionCardCategoryFilter,
  type RevisionCardLevelFilter,
} from '../utils/revisionCards';

interface RevisionCardsSectionProps {
  activeLevel: StudyLevel;
  savedIds: string[];
  revisedIds: string[];
  onToggleSaved: (cardId: string) => void;
  onToggleRevised: (cardId: string) => void;
}

const CATEGORIES: RevisionCardCategoryFilter[] = ['All', 'Formula', 'Law & Tax', 'Concept'];
const INITIAL_VISIBLE_COUNT = 6;

export function RevisionCardsSection({
  activeLevel,
  savedIds,
  revisedIds,
  onToggleSaved,
  onToggleRevised,
}: RevisionCardsSectionProps) {
  const [levelFilter, setLevelFilter] = useState<RevisionCardLevelFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<RevisionCardCategoryFilter>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const filteredCards = useMemo(
    () =>
      filterRevisionCards(REVISION_CARDS, {
        level: levelFilter,
        category: categoryFilter,
        query: searchQuery,
        savedOnly,
        savedIds,
      }),
    [levelFilter, categoryFilter, searchQuery, savedOnly, savedIds],
  );

  const isExpanded = showAll || Boolean(searchQuery.trim()) || savedOnly || categoryFilter !== 'All';
  const visibleCards = isExpanded
    ? filteredCards
    : filteredCards.slice(0, INITIAL_VISIBLE_COUNT);
  const hasHiddenCards = !isExpanded && filteredCards.length > INITIAL_VISIBLE_COUNT;

  return (
    <section
      id="revision-cards"
      aria-labelledby="revision-cards-heading"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
            <p className="text-xs font-mono font-semibold tracking-wide text-[var(--studio-accent)]">
              Quick Cheat Sheets · {REVISION_CARDS.length} High-Yield Cards
            </p>
          </div>
          <h2
            id="revision-cards-heading"
            className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
          >
            Formula &amp; Revision Cards
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)] max-w-2xl">
            Key costing formulas, Maths &amp; FM equations, Income Tax / GST sections, and Law thresholds — accessible offline anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)] mr-1">
            {revisedIds.length}/{REVISION_CARDS.length} revised
          </span>

          <div
            role="group"
            aria-label="Filter revision cards by level"
            className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]"
          >
            {(['All', 'Foundation', 'Intermediate'] as const).map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevelFilter(lvl)}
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
      </div>

      {/* Category & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-6">
        <div
          role="group"
          aria-label="Filter revision cards by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((category) => {
            const active = categoryFilter === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(category)}
                className={`studio-focus min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                {category === 'Formula' ? 'Formulas' : category === 'Concept' ? 'Concepts' : category}
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`studio-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              savedOnly
                ? 'bg-[var(--studio-accent)] text-white border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved ({savedIds.length})</span>
          </button>
        </div>

        <div className="relative w-full lg:w-80">
          <label htmlFor="revision-cards-search" className="sr-only">
            Search formula and revision cards
          </label>
          <Search
            className="w-4 h-4 text-[var(--studio-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="revision-cards-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search EOQ, WACC, Sec 138, GST..."
            className="studio-focus w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear revision card search"
              className="studio-focus absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      {visibleCards.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCards.map((card) => {
              const isSaved = savedIds.includes(card.id);
              const isRevised = revisedIds.includes(card.id);

              return (
                <article
                  key={card.id}
                  className="studio-card-hover rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--studio-muted)]">
                      <span className="truncate">
                        <span className="font-semibold text-[var(--studio-accent)]">
                          {card.paperCode}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{card.subjectName}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-[var(--studio-ink)]">
                        {card.category}
                      </span>
                    </div>

                    <h3 className="mt-2 font-heading text-lg font-bold text-[var(--studio-ink)] leading-snug">
                      {card.title}
                    </h3>

                    <div className="mt-3 rounded-xl bg-[var(--studio-surface-subtle)] px-3.5 py-2.5 text-xs sm:text-[13px] font-mono font-semibold text-[var(--studio-ink)] leading-relaxed break-words">
                      {card.formulaOrRule}
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs sm:text-[13px] text-[var(--studio-muted)] leading-relaxed">
                      {card.points.map((point, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[var(--studio-accent)] font-bold">
                            ·
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[var(--studio-rule)] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => onToggleSaved(card.id)}
                      className={`studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        isSaved
                          ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] border-[var(--studio-accent)]'
                          : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isRevised}
                      onClick={() => onToggleRevised(card.id)}
                      className={`studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        isRevised
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                          : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRevised ? 'Revised' : 'Mark Revised'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {(hasHiddenCards || (showAll && filteredCards.length > INITIAL_VISIBLE_COUNT)) && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="studio-focus min-h-[44px] px-6 py-2.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-sm font-semibold text-[var(--studio-ink)] transition-colors"
              >
                {showAll
                  ? 'Show Fewer Cards'
                  : `Show All ${filteredCards.length} Revision Cards`}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="py-10 px-4 text-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]">
          <p className="text-sm font-semibold text-[var(--studio-ink)]">
            {savedOnly
              ? 'No saved formula or revision cards yet.'
              : 'No formula or revision cards match your filter.'}
          </p>
          <p className="mt-1 text-xs text-[var(--studio-muted)]">
            {savedOnly
              ? 'Tap "Save" on any card to keep it in your quick-revision list.'
              : 'Try clearing your search or switching back to All levels.'}
          </p>
        </div>
      )}
    </section>
  );
}
