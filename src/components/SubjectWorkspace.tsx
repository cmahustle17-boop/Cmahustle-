import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ExternalLink,
  FileText,
  Moon,
  Search,
  Sun,
  Timer,
  X,
} from 'lucide-react';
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
  sectionView?: MaterialSectionView;
  onSectionViewChange?: (view: MaterialSectionView) => void;
  onToggleTheme: () => void;
  onRetry: () => void;
  onOpenItem: (item: MaterialItem) => void;
  onStartMockTest?: (level: SubjectDefinition['level'], subjectId: string) => void;
}

export type MaterialSectionView = 'all' | 'quizzes' | 'pdfs';

const QUIZ_CATEGORIES: QuizCategoryFilter[] = [
  'All',
  'Module Questions',
  'Topic-Wise',
  'MQPs',
  'PYQs',
];

function StudioRows({
  items,
  showPaper,
  onOpenItem,
}: {
  items: MaterialItem[];
  showPaper: boolean;
  onOpenItem: (item: MaterialItem) => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] overflow-hidden shadow-xs">
      <div
        aria-hidden="true"
        className="hidden md:grid md:grid-cols-[108px_minmax(0,1.55fr)_minmax(0,1fr)_auto] gap-4 px-5 py-3 text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--studio-muted)] bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-rule)]"
      >
        <span>Type</span>
        <span>Material Title</span>
        <span>{showPaper ? 'Paper & Sub-Subject' : 'Section & Category'}</span>
        <span className="text-right">Launch</span>
      </div>

      <ul className="divide-y divide-[var(--studio-rule)]">
        {items.map((item, idx) => {
          const rowNumber = String(idx + 1).padStart(2, '0');
          const isHtml = item.type === 'html';

          return (
            <li
              key={`${item.file}-${idx}`}
              className="group grid grid-cols-1 md:grid-cols-[108px_minmax(0,1.55fr)_minmax(0,1fr)_auto] items-start md:items-center gap-2.5 md:gap-4 px-4 sm:px-5 py-4 hover:bg-[var(--studio-surface-hover)]/65 transition-colors"
            >
              <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                <span className="text-[var(--studio-muted)] font-semibold">{rowNumber}</span>
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-md border border-[var(--studio-rule)] bg-[var(--studio-bg)] font-semibold text-[11px]"
                  style={{
                    color: isHtml ? 'var(--studio-tag-html-ink)' : 'var(--studio-tag-pdf-ink)',
                  }}
                >
                  {isHtml ? 'QUIZ' : 'PDF'}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-semibold text-[var(--studio-ink)] leading-snug group-hover:text-[var(--studio-accent)] transition-colors">
                  {item.title}
                </h4>
              </div>

              <div className="min-w-0 text-xs sm:text-sm text-[var(--studio-muted)] leading-snug">
                <span className="font-medium text-[var(--studio-ink)]">{item.subSubject}</span>
                <span aria-hidden="true"> · </span>
                <span>{showPaper ? item.paper : item.category}</span>
              </div>

              <div className="pt-1 md:pt-0 flex md:justify-end">
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  aria-label={`Open ${item.title}`}
                  className="studio-focus inline-flex items-center gap-1.5 min-h-[42px] md:min-h-[38px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] group-hover:border-[var(--studio-accent)] hover:bg-[var(--studio-ink)] hover:text-[var(--studio-bg)] hover:border-[var(--studio-ink)] text-[var(--studio-ink)] text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0"
                >
                  <span>{isHtml ? 'Start Quiz' : 'Open PDF'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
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
  sectionView: controlledSectionView,
  onSectionViewChange,
  onToggleTheme,
  onRetry,
  onOpenItem,
  onStartMockTest,
}: SubjectWorkspaceProps) {
  const [subSubjectFilter, setSubSubjectFilter] = useState<string>('All');
  const [internalSectionView, setInternalSectionView] = useState<MaterialSectionView>('all');
  const [quizCategory, setQuizCategory] = useState<QuizCategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllSubjects, setSearchAllSubjects] = useState(false);

  const sectionView = controlledSectionView ?? internalSectionView;
  const setSectionView = onSectionViewChange ?? setInternalSectionView;

  React.useEffect(() => {
    setSubSubjectFilter('All');
    setQuizCategory('All');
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
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--studio-rule)]"
    >
      {/* Subject Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--studio-rule)]">
        <div>
          <p className="text-xs font-mono font-semibold tracking-wide text-[var(--studio-accent)]">
            {subject.level}
            {subject.group ? ` · ${subject.group}` : ''} · {subject.code}
          </p>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]">
            {subject.title}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--studio-muted)]">
            Sub-subjects: {subject.subSubjects[0]} · {subject.subSubjects[1]}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 self-start lg:self-auto shrink-0">
          {onStartMockTest && (
            <button
              type="button"
              onClick={() => onStartMockTest(subject.level, subject.id)}
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Timer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mock Test</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light studio theme' : 'Switch to dark theme'}
            className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-[var(--studio-cta)]" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {/* Clean Section Switcher (All / Quizzes / Notes) */}
          {!loading && !error && (
            <div
              role="group"
              aria-label="Material section view"
              className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]"
            >
              <button
                type="button"
                aria-pressed={sectionView === 'all'}
                onClick={() => setSectionView('all')}
                className={`studio-focus min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'all'
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                    : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                All ({scopedQuizzesForCounts.length + totalNotesCount})
              </button>
              <button
                type="button"
                aria-pressed={sectionView === 'quizzes'}
                onClick={() => setSectionView('quizzes')}
                className={`studio-focus min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'quizzes'
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                    : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                Quizzes ({scopedQuizzesForCounts.length})
              </button>
              <button
                type="button"
                aria-pressed={sectionView === 'pdfs'}
                onClick={() => setSectionView('pdfs')}
                className={`studio-focus min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  sectionView === 'pdfs'
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                    : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                Notes ({totalNotesCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sub-subject Filter & Search Bar */}
      <div className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--studio-rule)]">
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
                className={`studio-focus min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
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
              className="w-4 h-4 text-[var(--studio-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="studio-focus w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="studio-focus absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-pressed={searchAllSubjects}
            onClick={() => setSearchAllSubjects((prev) => !prev)}
            className={`studio-focus min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              searchAllSubjects
                ? 'bg-[var(--studio-accent)] text-white border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
            }`}
          >
            {searchAllSubjects ? 'Searching All 12 Papers' : 'Search All Papers'}
          </button>
        </div>
      </div>

      {/* Global Load / Error States */}
      {loading && (
        <div className="py-12 text-center text-sm text-[var(--studio-muted)]">
          Loading study materials...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="py-10 px-4 text-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] mt-6">
          <p className="text-base font-semibold text-[var(--studio-ink)]">
            Unable to load study materials
          </p>
          <p className="mt-1 text-sm text-[var(--studio-muted)]">
            Please refresh the page or try again in a moment.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="studio-focus mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] font-semibold text-sm transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-12 pt-8">
          {/* SECTION 1: PRACTICE QUIZZES */}
          {(sectionView === 'all' || sectionView === 'quizzes') && (
            <div id="quizzes-section" className="scroll-mt-24">
              <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--studio-ink)]">
                      Practice Quizzes
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[var(--studio-muted)]">
                    Module questions, topic-wise MCQs, model question papers (MQPs), and previous
                    year questions (PYQs)
                    {searchAllSubjects ? ' across all papers.' : ` for ${subject.code}.`}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Quiz category filter"
                  className="inline-flex flex-wrap items-center gap-1.5 self-start xl:self-auto shrink-0"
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
                        className={`studio-focus min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border tabular-nums ${
                          isActive
                            ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                            : 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        {label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredQuizzes.length > 0 ? (
                <StudioRows
                  items={filteredQuizzes}
                  showPaper={searchAllSubjects}
                  onOpenItem={onOpenItem}
                />
              ) : (
                <div className="py-10 px-4 text-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]">
                  <p className="text-sm font-semibold text-[var(--studio-ink)]">
                    {searchQuery || quizCategory !== 'All' || subSubjectFilter !== 'All'
                      ? 'No quizzes match the current search or filter.'
                      : `Quizzes for ${subject.code} are coming soon.`}
                  </p>
                  <p className="mt-1 text-xs text-[var(--studio-muted)]">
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
              className={sectionView === 'all' ? 'pt-6 border-t border-[var(--studio-rule)]' : ''}
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--studio-ink)]">
                      Study Notes
                    </h3>
                  </div>
                  <p className="mt-1 text-sm text-[var(--studio-muted)]">
                    Complete chapter notes, summary sheets, and revision PDFs
                    {searchAllSubjects ? ' across Foundation & Intermediate.' : ` for ${subject.level}.`}
                  </p>
                </div>

                <p className="text-xs font-medium text-[var(--studio-muted)] tabular-nums shrink-0">
                  {totalNotesCount} {totalNotesCount === 1 ? 'item' : 'items'} available
                </p>
              </div>

              {filteredNoteCollections.length > 0 && (
                <div className="mb-6 grid grid-cols-1 gap-3">
                  {filteredNoteCollections.map((notePack) => (
                    <div
                      key={notePack.id}
                      className="studio-card-hover rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                          {notePack.scopeLabel}
                        </p>
                        <h4 className="mt-1 font-heading text-lg font-bold text-[var(--studio-ink)]">
                          {notePack.title}
                        </h4>
                        <p className="mt-1 text-sm text-[var(--studio-muted)]">
                          {notePack.description}
                        </p>
                      </div>

                      <a
                        href={notePack.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${notePack.title}`}
                        className="studio-focus inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <span>Open {notePack.title}</span>
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {filteredPdfs.length > 0 ? (
                <StudioRows
                  items={filteredPdfs}
                  showPaper={searchAllSubjects}
                  onOpenItem={onOpenItem}
                />
              ) : (
                filteredNoteCollections.length === 0 && (
                  <div className="py-10 px-4 text-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]">
                    <p className="text-sm font-semibold text-[var(--studio-ink)]">
                      No study notes match the current search.
                    </p>
                    <p className="mt-1 text-xs text-[var(--studio-muted)]">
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
