import React, { useState } from 'react';
import { BookOpen, ExternalLink, FileText, Moon, Search, Sun, X } from 'lucide-react';
import {
  filterNoteCollections,
  getNotesCollectionByLevel,
  STUDY_NOTES_COLLECTIONS,
} from '../data/notes';
import type { SubjectDefinition } from '../data/syllabus';
import type { ThemeMode } from '../hooks/useThemePreference';
import {
  filterMaterials,
  type MaterialItem,
  type QuizCategoryFilter,
} from '../utils/materials';

interface SubjectWorkspaceProps {
  subject: SubjectDefinition;
  allMaterials: MaterialItem[];
  subjectMaterials: MaterialItem[];
  loading: boolean;
  error: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onRetry: () => void;
  onOpenItem: (item: MaterialItem) => void;
}

type MaterialSectionView = 'all' | 'quizzes' | 'pdfs';

const QUIZ_CATEGORIES: QuizCategoryFilter[] = [
  'All',
  'Module Questions',
  'Topic-Wise',
  'MQPs',
  'PYQs',
];

function LedgerRows({
  items,
  showPaper,
  onOpenItem,
}: {
  items: MaterialItem[];
  showPaper: boolean;
  onOpenItem: (item: MaterialItem) => void;
}) {
  return (
    <div className="border-t border-[var(--ledger-rule)]">
      <div
        aria-hidden="true"
        className="hidden md:grid md:grid-cols-[92px_minmax(0,1.5fr)_minmax(0,1fr)_auto] gap-4 px-3 py-2.5 text-xs font-semibold tracking-wide text-[var(--ledger-muted)] border-b border-[var(--ledger-rule)]"
      >
        <span>Format</span>
        <span>Title</span>
        <span>{showPaper ? 'Paper & Sub-Subject' : 'Sub-Subject & Section'}</span>
        <span className="text-right">Action</span>
      </div>

      <ul className="divide-y divide-[var(--ledger-rule)] border-b border-[var(--ledger-rule)]">
        {items.map((item, idx) => {
          const rowNumber = String(idx + 1).padStart(2, '0');
          const isHtml = item.type === 'html';

          return (
            <li
              key={`${item.file}-${idx}`}
              className="grid grid-cols-1 md:grid-cols-[92px_minmax(0,1.5fr)_minmax(0,1fr)_auto] items-start md:items-center gap-2.5 md:gap-4 px-2 sm:px-3 py-4 hover:bg-[var(--ledger-surface)] transition-colors"
            >
              <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                <span className="text-[var(--ledger-muted)]">{rowNumber}</span>
                <span aria-hidden="true" className="text-[var(--ledger-muted)]">
                  ·
                </span>
                <span
                  className="font-semibold"
                  style={{
                    color: isHtml ? 'var(--ledger-tag-html-ink)' : 'var(--ledger-tag-pdf-ink)',
                  }}
                >
                  {isHtml ? 'Quiz' : 'PDF'}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="text-base font-semibold text-[var(--ledger-ink)] leading-snug">
                  {item.title}
                </h4>
              </div>

              <div className="min-w-0 text-sm text-[var(--ledger-muted)] leading-snug">
                <span className="font-medium text-[var(--ledger-ink)]">{item.subSubject}</span>
                <span aria-hidden="true"> · </span>
                <span>{showPaper ? item.paper : item.category}</span>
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
    </div>
  );
}

export function SubjectWorkspace({
  subject,
  allMaterials,
  subjectMaterials,
  loading,
  error,
  theme,
  onToggleTheme,
  onRetry,
  onOpenItem,
}: SubjectWorkspaceProps) {
  const [subSubjectFilter, setSubSubjectFilter] = useState<string>('All');
  const [sectionView, setSectionView] = useState<MaterialSectionView>('all');
  const [quizCategory, setQuizCategory] = useState<QuizCategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllSubjects, setSearchAllSubjects] = useState(false);

  React.useEffect(() => {
    setSubSubjectFilter('All');
    setQuizCategory('All');
    setSectionView('all');
  }, [subject.id]);

  const baseList = searchAllSubjects ? allMaterials : subjectMaterials;

  // Compute live quiz category counts for the active scope (ignoring quizCategory itself)
  const scopedQuizzesForCounts = filterMaterials(baseList, 'All', searchQuery, {
    subjectId: searchAllSubjects ? undefined : subject.id,
    subSubject: searchAllSubjects ? 'All' : subSubjectFilter,
    type: 'html',
  });

  const filteredQuizzes = filterMaterials(baseList, 'All', searchQuery, {
    subjectId: searchAllSubjects ? undefined : subject.id,
    subSubject: searchAllSubjects ? 'All' : subSubjectFilter,
    type: 'html',
    quizCategory,
  });

  const filteredPdfs = filterMaterials(baseList, 'All', searchQuery, {
    subjectId: searchAllSubjects ? undefined : subject.id,
    subSubject: searchAllSubjects ? 'All' : subSubjectFilter,
    type: 'pdf',
  });

  const scopedNoteCollections = searchAllSubjects
    ? STUDY_NOTES_COLLECTIONS
    : [getNotesCollectionByLevel(subject.level)];
  const filteredNoteCollections = filterNoteCollections(scopedNoteCollections, searchQuery);
  const totalNotesCount = filteredPdfs.length + filteredNoteCollections.length;

  const categoryCounts: Record<QuizCategoryFilter, number> = {
    All: scopedQuizzesForCounts.length,
    'Module Questions': scopedQuizzesForCounts.filter((m) => m.category === 'Module Questions')
      .length,
    'Topic-Wise': scopedQuizzesForCounts.filter((m) => m.category === 'Topic-Wise').length,
    MQPs: scopedQuizzesForCounts.filter((m) => m.category === 'MQPs').length,
    PYQs: scopedQuizzesForCounts.filter((m) => m.category === 'PYQs').length,
  };

  const visibleQuizCategories = QUIZ_CATEGORIES.filter(
    (cat) => cat === 'All' || categoryCounts[cat] > 0 || quizCategory === cat,
  );

  return (
    <section
      id="workspace"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--ledger-rule)]"
    >
      {/* Subject Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--ledger-rule)]">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--ledger-muted)]">
            {subject.level}
            {subject.group ? ` · ${subject.group}` : ''} · {subject.code}
          </p>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]">
            {subject.title}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ledger-muted)]">
            Sub-subjects: {subject.subSubjects[0]} · {subject.subSubjects[1]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light paper theme' : 'Switch to dark theme'}
            className="ledger-focus inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-xs font-semibold text-[var(--ledger-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Light Paper' : 'Dark Mode'}</span>
          </button>

          {/* Clean Section Switcher (All / Quizzes / PDF Notes) */}
          {!loading && !error && (
            <div
              role="group"
              aria-label="Material section view"
              className="inline-flex items-center p-1 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]"
            >
              <button
                type="button"
                aria-pressed={sectionView === 'all'}
                onClick={() => setSectionView('all')}
                className={`ledger-focus min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'all'
                    ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                    : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                }`}
              >
                All ({scopedQuizzesForCounts.length + totalNotesCount})
              </button>
              <button
                type="button"
                aria-pressed={sectionView === 'quizzes'}
                onClick={() => setSectionView('quizzes')}
                className={`ledger-focus min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'quizzes'
                    ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                    : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                }`}
              >
                Quizzes ({scopedQuizzesForCounts.length})
              </button>
              <button
                type="button"
                aria-pressed={sectionView === 'pdfs'}
                onClick={() => setSectionView('pdfs')}
                className={`ledger-focus min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'pdfs'
                    ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                    : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                }`}
              >
                Notes ({totalNotesCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sub-subject Filter & Search Bar */}
      <div className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--ledger-rule)]">
        <div
          role="group"
          aria-label="Sub-subject filter"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          {['All', subject.subSubjects[0], subject.subSubjects[1]].map((sub) => {
            const isActive = !searchAllSubjects && subSubjectFilter === sub;
            return (
              <button
                key={sub}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setSearchAllSubjects(false);
                  setSubSubjectFilter(sub);
                }}
                className={`ledger-focus min-h-[40px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                    : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
                }`}
              >
                {sub === 'All' ? 'All Sub-Subjects' : sub}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="workspace-search" className="sr-only">
              Search material
            </label>
            <Search
              className="w-4 h-4 text-[var(--ledger-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="workspace-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchAllSubjects
                  ? 'Search across all 12 papers...'
                  : `Search in ${subject.code}...`
              }
              className="ledger-focus w-full min-h-[44px] pl-9 pr-9 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="ledger-focus absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded text-[var(--ledger-muted)] hover:text-[var(--ledger-ink)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-pressed={searchAllSubjects}
            onClick={() => setSearchAllSubjects((prev) => !prev)}
            className={`ledger-focus min-h-[44px] px-3.5 py-2 rounded-md border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              searchAllSubjects
                ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                : 'bg-[var(--ledger-surface)] text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface-hover)]'
            }`}
          >
            {searchAllSubjects ? 'Searching All 12 Papers' : 'Search All Papers'}
          </button>
        </div>
      </div>

      {/* Global Load / Error States */}
      {loading && (
        <div className="py-12 text-center text-sm text-[var(--ledger-muted)]">
          Loading study materials...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="py-10 px-4 text-center border-b border-[var(--ledger-rule)]">
          <p className="text-base font-semibold text-[var(--ledger-ink)]">
            Unable to load study materials
          </p>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Please refresh the page or try again in a moment.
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

      {!loading && !error && (
        <div className="space-y-12 pt-8">
          {/* SECTION 1: PRACTICE QUIZZES */}
          {(sectionView === 'all' || sectionView === 'quizzes') && (
            <div id="quizzes-section">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[var(--ledger-ink)]" aria-hidden="true" />
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--ledger-ink)]">
                      Practice Quizzes
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[var(--ledger-muted)]">
                    Module questions, topic-wise MCQs, model question papers (MQPs), and previous
                    year questions (PYQs)
                    {searchAllSubjects ? ' across all papers.' : ` for ${subject.code}.`}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Quiz category filter"
                  className="inline-flex flex-wrap items-center gap-1.5 self-start md:self-auto"
                >
                  {visibleQuizCategories.map((category) => {
                    const isActive = quizCategory === category;
                    const count = categoryCounts[category];
                    const label = category === 'All' ? 'All Quizzes' : category;
                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setQuizCategory(category)}
                        className={`ledger-focus min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border tabular-nums ${
                          isActive
                            ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                            : 'bg-transparent text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface)]'
                        }`}
                      >
                        {label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredQuizzes.length > 0 ? (
                <LedgerRows
                  items={filteredQuizzes}
                  showPaper={searchAllSubjects}
                  onOpenItem={onOpenItem}
                />
              ) : (
                <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                  <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                    {searchQuery || quizCategory !== 'All' || subSubjectFilter !== 'All'
                      ? 'No quizzes match the current search or filter.'
                      : `Quizzes for ${subject.code} are coming soon.`}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                    {searchQuery || quizCategory !== 'All' || subSubjectFilter !== 'All'
                      ? 'Try clearing your search or switching sub-subject tabs.'
                      : `Topic-wise MCQ banks, module tests, MQPs, and PYQs for ${subject.subSubjects[0]} and ${subject.subSubjects[1]} will appear here.`}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: STUDY NOTES */}
          {(sectionView === 'all' || sectionView === 'pdfs') && (
            <div
              id="pdfs-section"
              className={sectionView === 'all' ? 'pt-4 border-t border-[var(--ledger-rule)]' : ''}
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[var(--ledger-ink)]" aria-hidden="true" />
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--ledger-ink)]">
                      Study Notes
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[var(--ledger-muted)]">
                    Complete chapter notes, summary sheets, and revision PDFs
                    {searchAllSubjects ? ' across Foundation & Intermediate.' : ` for ${subject.level}.`}
                  </p>
                </div>

                <p className="text-xs font-medium text-[var(--ledger-muted)] tabular-nums shrink-0">
                  {totalNotesCount} {totalNotesCount === 1 ? 'item' : 'items'} available
                </p>
              </div>

              {filteredNoteCollections.length > 0 && (
                <div className="mb-6 grid grid-cols-1 gap-3">
                  {filteredNoteCollections.map((notePack) => (
                    <div
                      key={notePack.id}
                      className="rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-[var(--ledger-muted)]">
                          {notePack.scopeLabel}
                        </p>
                        <h4 className="mt-1 font-heading text-lg font-bold text-[var(--ledger-ink)]">
                          {notePack.title}
                        </h4>
                        <p className="mt-1 text-sm text-[var(--ledger-muted)]">
                          {notePack.description}
                        </p>
                      </div>

                      <a
                        href={notePack.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${notePack.title}`}
                        className="ledger-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <span>Open {notePack.title}</span>
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {filteredPdfs.length > 0 ? (
                <LedgerRows
                  items={filteredPdfs}
                  showPaper={searchAllSubjects}
                  onOpenItem={onOpenItem}
                />
              ) : (
                filteredNoteCollections.length === 0 && (
                  <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      No study notes match the current search.
                    </p>
                    <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                      Try clearing your search to view Foundation Notes or Inter Notes.
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
