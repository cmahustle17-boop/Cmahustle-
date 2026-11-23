import React from 'react';
import { Search, X } from 'lucide-react';
import type { FilterLevel, MaterialItem } from '../utils/materials';

interface MaterialLedgerProps {
  items: MaterialItem[];
  totalCount: number;
  loading: boolean;
  error: boolean;
  activeLevel: FilterLevel;
  searchQuery: string;
  onLevelChange: (level: FilterLevel) => void;
  onSearchChange: (query: string) => void;
  onRetry: () => void;
  onOpenItem: (item: MaterialItem) => void;
}

const FILTER_OPTIONS: FilterLevel[] = ['All', 'Foundation', 'Intermediate'];

export function MaterialLedger({
  items,
  totalCount,
  loading,
  error,
  activeLevel,
  searchQuery,
  onLevelChange,
  onSearchChange,
  onRetry,
  onOpenItem,
}: MaterialLedgerProps) {
  const hasFilters = activeLevel !== 'All' || searchQuery.trim().length > 0;

  return (
    <section id="material" className="py-10 sm:py-14 border-b border-[var(--ledger-rule)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]">
            Study Material
          </h2>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Choose a level or search by paper and topic.
          </p>
        </div>

        {!loading && !error && totalCount > 0 && (
          <p className="text-xs sm:text-sm font-medium text-[var(--ledger-muted)] tabular-nums">
            {items.length} / {totalCount} entries
          </p>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-5 border-b-2 border-[var(--ledger-rule)]">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="material-search" className="sr-only">
            Search material
          </label>
          <Search
            className="w-4 h-4 text-[var(--ledger-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="material-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by topic, paper, or title..."
            className="ledger-focus w-full min-h-[44px] pl-9 pr-9 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="ledger-focus absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded text-[var(--ledger-muted)] hover:text-[var(--ledger-ink)]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Level filter"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((level) => {
            const isActive = activeLevel === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={isActive}
                onClick={() => onLevelChange(level)}
                className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                    : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger Column Header (Desktop) */}
      {!loading && !error && items.length > 0 && (
        <div
          aria-hidden="true"
          className="hidden md:grid md:grid-cols-[96px_minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-4 px-3 py-2.5 text-xs font-semibold tracking-wide text-[var(--ledger-muted)] border-b border-[var(--ledger-rule)]"
        >
          <span>Type</span>
          <span>Title</span>
          <span>Level &amp; Paper</span>
          <span className="text-right">Action</span>
        </div>
      )}

      {/* States */}
      {loading && (
        <div className="py-12 text-center text-sm text-[var(--ledger-muted)]">
          Loading study materials...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="py-10 px-4 text-center border-b border-[var(--ledger-rule)]"
        >
          <p className="text-base font-semibold text-[var(--ledger-ink)]">
            Could not load materials.json
          </p>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Check that public/materials.json is valid JSON and try again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="ledger-focus mt-4 min-h-[44px] px-5 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] font-semibold text-sm transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && totalCount === 0 && (
        <div className="py-12 px-4 text-center border-b border-[var(--ledger-rule)]">
          <p className="text-base font-semibold text-[var(--ledger-ink)]">
            No study materials added yet
          </p>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Once you add PDFs or HTML quizzes, they will appear here in the ledger.
          </p>
        </div>
      )}

      {!loading && !error && totalCount > 0 && items.length === 0 && hasFilters && (
        <div className="py-12 px-4 text-center border-b border-[var(--ledger-rule)]">
          <p className="text-base font-semibold text-[var(--ledger-ink)]">
            No materials match this search or filter
          </p>
          <button
            type="button"
            onClick={() => {
              onLevelChange('All');
              onSearchChange('');
            }}
            className="ledger-focus mt-4 min-h-[40px] px-4 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-sm font-semibold text-[var(--ledger-ink)] transition-colors"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Ledger Rows */}
      {!loading && !error && items.length > 0 && (
        <ul className="divide-y divide-[var(--ledger-rule)] border-b border-[var(--ledger-rule)]">
          {items.map((item, idx) => {
            const rowNumber = String(idx + 1).padStart(2, '0');
            const isHtml = item.type === 'html';

            return (
              <li
                key={`${item.file}-${idx}`}
                className="grid grid-cols-1 md:grid-cols-[96px_minmax(0,1.4fr)_minmax(0,1fr)_auto] items-start md:items-center gap-2.5 md:gap-4 px-2 sm:px-3 py-4 hover:bg-[var(--ledger-surface)] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                    {rowNumber}
                  </span>
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[11px] font-bold tracking-wider uppercase"
                    style={{
                      backgroundColor: isHtml
                        ? 'var(--ledger-tag-html-bg)'
                        : 'var(--ledger-tag-pdf-bg)',
                      color: isHtml
                        ? 'var(--ledger-tag-html-ink)'
                        : 'var(--ledger-tag-pdf-ink)',
                    }}
                  >
                    {item.type}
                  </span>
                </div>

                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[var(--ledger-ink)] leading-snug">
                    {item.title}
                  </h3>
                </div>

                <div className="min-w-0 text-sm text-[var(--ledger-muted)] leading-snug">
                  <span className="font-medium text-[var(--ledger-ink)]">{item.level}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.paper}</span>
                </div>

                <div className="pt-1 md:pt-0 flex md:justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    aria-label={`Open ${item.title}`}
                    className="ledger-focus min-h-[44px] md:min-h-[38px] px-4 py-2 rounded-md border border-[var(--ledger-ink)] bg-transparent hover:bg-[var(--ledger-ink)] hover:text-[var(--ledger-bg)] text-[var(--ledger-ink)] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
