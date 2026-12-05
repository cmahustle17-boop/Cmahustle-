import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircleQuestion,
  MessageSquareText,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { getSubjectsByLevel, SYLLABUS_SUBJECTS, type StudyLevel } from '../data/syllabus';
import type { ModerationBannerState } from '../hooks/useDiscussions';
import {
  analyzeDiscussionModeration,
  DOUBT_AUTHOR_MAX_LENGTH,
  DOUBT_BODY_MAX_LENGTH,
  DOUBT_REPLY_MAX_LENGTH,
  DOUBT_TITLE_MAX_LENGTH,
  filterAndSortDiscussions,
  MODERATION_POLICY_SUMMARY,
  type DiscussionSort,
  type DoubtPostRecord,
  type DoubtReplyRecord,
} from '../utils/discussions';
import { formatRelativeTimestamp } from '../utils/reviews';

interface DiscussionSectionProps {
  activeLevel: StudyLevel;
  posts: DoubtPostRecord[];
  loading: boolean;
  submitting: boolean;
  autoDeletedCount: number;
  moderationBanner: ModerationBannerState | null;
  currentUserId: string | null;
  signedInUserName: string | null;
  onClearModerationBanner: () => void;
  onSubmitDoubt: (input: {
    authorName: string;
    level: StudyLevel;
    subjectId: string;
    topic: string;
    title: string;
    body: string;
  }) => Promise<{ ok: true; postId: string; autoCleaned: boolean } | { ok: false; reason: string }>;
  onSubmitReply: (
    postId: string,
    input: { authorName: string; body: string },
  ) => Promise<{ ok: true; autoCleaned: boolean } | { ok: false; reason: string }>;
  onToggleResolved: (post: DoubtPostRecord) => Promise<void>;
  onUpvoteDoubt: (post: DoubtPostRecord) => Promise<void>;
  onDeleteDoubt: (post: DoubtPostRecord) => Promise<void>;
  onDeleteReply: (postId: string, reply: DoubtReplyRecord) => Promise<void>;
  onRunSpamSweep: () => void;
}

const LEVEL_FILTERS: Array<'All' | StudyLevel> = ['All', 'Foundation', 'Intermediate'];
const SORT_OPTIONS: Array<{ id: DiscussionSort; label: string }> = [
  { id: 'newest', label: 'Newest' },
  { id: 'unanswered', label: 'Unanswered' },
  { id: 'helpful', label: 'Most Helpful' },
];

export function DiscussionSection({
  activeLevel,
  posts,
  loading,
  submitting,
  autoDeletedCount,
  moderationBanner,
  currentUserId,
  signedInUserName,
  onClearModerationBanner,
  onSubmitDoubt,
  onSubmitReply,
  onToggleResolved,
  onUpvoteDoubt,
  onDeleteDoubt,
  onDeleteReply,
  onRunSpamSweep,
}: DiscussionSectionProps) {
  const [composerLevel, setComposerLevel] = useState<StudyLevel>(activeLevel);
  const [composerSubjectId, setComposerSubjectId] = useState<string>(
    () => getSubjectsByLevel(activeLevel)[0]?.id ?? 'paper-1',
  );
  const [authorName, setAuthorName] = useState(signedInUserName ?? '');
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const [levelFilter, setLevelFilter] = useState<'All' | StudyLevel>('All');
  const [subjectFilter, setSubjectFilter] = useState<'all' | string>('all');
  const [sortBy, setSortBy] = useState<DiscussionSort>('newest');
  const [search, setSearch] = useState('');

  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyAuthors, setReplyAuthors] = useState<Record<string, string>>({});

  useEffect(() => {
    setComposerLevel(activeLevel);
    const first = getSubjectsByLevel(activeLevel)[0]?.id;
    if (first) setComposerSubjectId(first);
  }, [activeLevel]);

  useEffect(() => {
    if (signedInUserName && !authorName.trim()) {
      setAuthorName(signedInUserName);
    }
  }, [signedInUserName]);

  const composerSubjects = useMemo(
    () => getSubjectsByLevel(composerLevel),
    [composerLevel],
  );

  const filterSubjects = useMemo(() => {
    if (levelFilter === 'All') return SYLLABUS_SUBJECTS;
    return getSubjectsByLevel(levelFilter);
  }, [levelFilter]);

  const filteredPosts = useMemo(
    () =>
      filterAndSortDiscussions(posts, {
        level: levelFilter,
        subjectId: subjectFilter,
        search,
        sort: sortBy,
      }),
    [posts, levelFilter, subjectFilter, search, sortBy],
  );

  const resolvedCount = useMemo(
    () => posts.filter((p) => p.resolved).length,
    [posts],
  );

  const liveComposerModeration = useMemo(() => {
    const combined = [authorName, topic, title, body].filter(Boolean).join(' ');
    return analyzeDiscussionModeration(combined, 1);
  }, [authorName, topic, title, body]);

  const toggleExpandPost = (postId: string) => {
    setExpandedPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleSubmitDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSubmitDoubt({
      authorName,
      level: composerLevel,
      subjectId: composerSubjectId,
      topic: topic.trim() || 'Syllabus Doubt',
      title,
      body,
    });

    if (res.ok) {
      setTopic('');
      setTitle('');
      setBody('');
      setExpandedPostIds((prev) => ({ ...prev, [res.postId]: true }));
    } else if (liveComposerModeration.hasPromotion) {
      // Auto-clear promotional inputs immediately after blocking/deleting
      setTopic('');
      setTitle('');
      setBody('');
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const draftBody = replyDrafts[postId] ?? '';
    const draftAuthor =
      replyAuthors[postId] || authorName || signedInUserName || 'CMA Peer';

    const res = await onSubmitReply(postId, {
      authorName: draftAuthor,
      body: draftBody,
    });

    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    } else if (analyzeDiscussionModeration(draftBody, 4).action === 'deleted') {
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  return (
    <section
      id="discussions"
      aria-labelledby="discussions-heading"
      className="py-8 sm:py-10 space-y-6"
    >
      {/* Header + Stats Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--studio-rule)]">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <MessageCircleQuestion className="w-5 h-5 text-[var(--studio-accent)]" aria-hidden="true" />
            <h1
              id="discussions-heading"
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
            >
              CMA Doubt Discussion
            </h1>
          </div>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--studio-muted)] leading-relaxed">
            Ask conceptual ICMAI Foundation &amp; Intermediate doubts and help fellow students.
            Promotional links, WhatsApp/Telegram invites, and spam are automatically deleted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-5 self-start lg:self-auto rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] px-4 sm:px-5 py-3 shadow-xs">
          <div>
            <p className="text-xs font-semibold text-[var(--studio-muted)]">Doubts</p>
            <p className="font-heading text-lg font-bold font-mono tabular-nums text-[var(--studio-ink)]">
              {posts.length}
            </p>
          </div>
          <div className="h-7 w-px bg-[var(--studio-rule)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-[var(--studio-muted)]">Resolved</p>
            <p className="font-heading text-lg font-bold font-mono tabular-nums text-[var(--studio-ink)]">
              {resolvedCount}
            </p>
          </div>
          <div className="h-7 w-px bg-[var(--studio-rule)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-[var(--studio-muted)]">Spam Deleted</p>
            <p
              data-testid="promo-blocked-count"
              className="font-heading text-lg font-bold font-mono tabular-nums text-[var(--studio-accent)]"
            >
              {autoDeletedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Zero-Promo Auto-Moderation Shield Banner */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <ShieldCheck
            className="w-5 h-5 text-[var(--studio-tag-html-ink)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
              Auto-Delete Promotional Links Shield Active
            </p>
            <p className="text-xs text-[var(--studio-muted)] mt-0.5 leading-relaxed">
              {MODERATION_POLICY_SUMMARY}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRunSpamSweep}
          className="studio-focus inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
          <span>Scan &amp; Clean Feed</span>
        </button>
      </div>

      {/* Moderation Action Alert */}
      {moderationBanner && (
        <div
          role="status"
          data-testid="moderation-banner"
          className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
            moderationBanner.type === 'deleted'
              ? 'border-red-500/40 bg-red-500/10 text-[var(--studio-ink)]'
              : moderationBanner.type === 'cleaned'
                ? 'border-amber-500/40 bg-amber-500/10 text-[var(--studio-ink)]'
                : 'border-emerald-500/35 bg-emerald-500/10 text-[var(--studio-ink)]'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {moderationBanner.type === 'deleted' ? (
              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <p className="text-xs sm:text-sm font-medium leading-relaxed">
              {moderationBanner.text}
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss moderation notice"
            onClick={onClearModerationBanner}
            className="studio-focus p-1 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-ink)] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.25fr)] gap-7 items-start">
        {/* Left: Ask a Doubt Form */}
        <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 shadow-xs lg:sticky lg:top-20">
          <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--studio-ink)]">
            Ask a Study Doubt
          </h2>
          <p className="mt-1 text-xs text-[var(--studio-muted)]">
            {signedInUserName
              ? `Posting as ${signedInUserName} (synced live to Discussion).`
              : 'Post directly on this device or sign in with Google to sync across peers.'}
          </p>

          <form onSubmit={(e) => void handleSubmitDoubt(e)} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="doubt-author-input"
                className="block text-xs font-semibold text-[var(--studio-ink)] mb-1.5"
              >
                Your Name
              </label>
              <input
                id="doubt-author-input"
                type="text"
                required
                maxLength={DOUBT_AUTHOR_MAX_LENGTH}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Riya Sharma"
                className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="doubt-level-select"
                  className="block text-xs font-semibold text-[var(--studio-ink)] mb-1.5"
                >
                  Course Level
                </label>
                <select
                  id="doubt-level-select"
                  value={composerLevel}
                  onChange={(e) => {
                    const nextLevel = e.target.value as StudyLevel;
                    setComposerLevel(nextLevel);
                    const first = getSubjectsByLevel(nextLevel)[0]?.id;
                    if (first) setComposerSubjectId(first);
                  }}
                  className="studio-focus w-full min-h-[42px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
                >
                  <option value="Foundation">CMA Foundation</option>
                  <option value="Intermediate">CMA Intermediate</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="doubt-paper-select"
                  className="block text-xs font-semibold text-[var(--studio-ink)] mb-1.5"
                >
                  ICMAI Paper
                </label>
                <select
                  id="doubt-paper-select"
                  value={composerSubjectId}
                  onChange={(e) => setComposerSubjectId(e.target.value)}
                  className="studio-focus w-full min-h-[42px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
                >
                  {composerSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code}: {sub.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="doubt-topic-input"
                className="block text-xs font-semibold text-[var(--studio-ink)] mb-1.5"
              >
                Chapter / Section (Optional)
              </label>
              <input
                id="doubt-topic-input"
                type="text"
                maxLength={80}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Sec 17(5) GST, EOQ Model, Contract Act Sec 10"
                className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="doubt-title-input"
                  className="block text-xs font-semibold text-[var(--studio-ink)]"
                >
                  Doubt Question Headline
                </label>
                <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                  {title.length}/{DOUBT_TITLE_MAX_LENGTH}
                </span>
              </div>
              <input
                id="doubt-title-input"
                type="text"
                required
                maxLength={DOUBT_TITLE_MAX_LENGTH}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Write a clear one-line doubt question..."
                className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="doubt-body-input"
                  className="block text-xs font-semibold text-[var(--studio-ink)]"
                >
                  Explain Your Doubt (No links/contacts)
                </label>
                <span className="text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                  {body.length}/{DOUBT_BODY_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="doubt-body-input"
                rows={4}
                required
                maxLength={DOUBT_BODY_MAX_LENGTH}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe where you got stuck in the formula, law section, tax rule, or MCQ..."
                className="studio-focus w-full px-3.5 py-2.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
              />
            </div>

            {liveComposerModeration.hasPromotion && (
              <div
                role="alert"
                data-testid="live-promo-warning"
                className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs text-[var(--studio-ink)] leading-relaxed"
              >
                <p className="font-semibold flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Promotional / link content detected ({liveComposerModeration.reasons.join(', ')})
                  </span>
                </p>
                <p className="mt-1 text-[var(--studio-muted)]">
                  Links, WhatsApp/Telegram invites, numbers, and promotions are automatically
                  deleted on submit.
                </p>
              </div>
            )}

            <button
              type="submit"
              data-testid="submit-doubt-btn"
              disabled={submitting}
              className="studio-focus w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Checking & Posting...' : 'Post Doubt'}</span>
            </button>
          </form>
        </div>

        {/* Right: Filter Bar + Doubt Thread Feed */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Filter doubts by level"
                className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)]"
              >
                {LEVEL_FILTERS.map((lvl) => {
                  const active = levelFilter === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLevelFilter(lvl);
                        setSubjectFilter('all');
                      }}
                      className={`studio-focus min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

              <div
                role="group"
                aria-label="Sort doubts"
                className="inline-flex items-center p-1 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)]"
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortBy(opt.id)}
                      className={`studio-focus min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                          : 'text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] gap-2.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--studio-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search section, chapter, or keyword..."
                  aria-label="Search CMA doubts"
                  className="studio-focus w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
                />
              </div>

              <select
                aria-label="Filter doubts by paper"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="studio-focus w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
              >
                <option value="all">All Papers</option>
                {filterSubjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code}: {sub.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading && posts.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--studio-muted)] rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]">
              Loading CMA doubt discussions...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)]">
              <p className="text-sm font-semibold text-[var(--studio-ink)]">
                No doubts match this filter yet.
              </p>
              <p className="mt-1 text-xs text-[var(--studio-muted)]">
                Ask your syllabus doubt on the left or switch to All Papers.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {filteredPosts.map((post, idx) => {
                const isExpanded = expandedPostIds[post.id] ?? idx === 0;
                const canManagePost =
                  post.uid === 'local_guest' || (Boolean(currentUserId) && post.uid === currentUserId);
                const replyBody = replyDrafts[post.id] ?? '';
                const replyModeration = analyzeDiscussionModeration(replyBody, 1);

                return (
                  <li
                    key={post.id}
                    data-testid="doubt-card"
                    className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--studio-muted)] font-mono">
                      <span>
                        {post.level} · {post.paper} · {post.topic}
                      </span>
                      <span
                        className={
                          post.resolved
                            ? 'text-[var(--studio-tag-html-ink)] font-semibold'
                            : 'text-[var(--studio-accent)] font-semibold'
                        }
                      >
                        {post.resolved ? 'Resolved' : 'Open Doubt'}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)] leading-snug">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[var(--studio-ink)]/90 leading-relaxed whitespace-pre-line">
                        {post.body}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[var(--studio-rule)] flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[var(--studio-muted)]">
                        Asked by <strong className="text-[var(--studio-ink)]">{post.authorName}</strong> ·{' '}
                        {formatRelativeTimestamp(post.createdAtMs)}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void onUpvoteDoubt(post)}
                          className="studio-focus inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors"
                        >
                          <ThumbsUp className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                          <span className="font-mono tabular-nums">{post.helpfulCount}</span>
                        </button>

                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleExpandPost(post.id)}
                          className="studio-focus inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors"
                        >
                          <MessageSquareText className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                          <span>
                            {post.replies.length === 1
                              ? '1 Answer'
                              : `${post.replies.length} Answers`}
                          </span>
                        </button>

                        {canManagePost && (
                          <>
                            <button
                              type="button"
                              onClick={() => void onToggleResolved(post)}
                              className="studio-focus inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                              <span>{post.resolved ? 'Reopen' : 'Mark Resolved'}</span>
                            </button>

                            <button
                              type="button"
                              aria-label="Delete doubt"
                              onClick={() => void onDeleteDoubt(post)}
                              className="studio-focus inline-flex items-center justify-center min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-red-500/10 text-xs font-semibold text-[var(--studio-muted)] hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Replies & Peer Answer Form */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-[var(--studio-rule)] space-y-3">
                        {post.replies.length > 0 ? (
                          <ul className="space-y-2.5">
                            {post.replies.map((reply) => {
                              const canDeleteReply =
                                reply.uid === 'local_guest' ||
                                (Boolean(currentUserId) && reply.uid === currentUserId);
                              return (
                                <li
                                  key={reply.id}
                                  className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-3.5 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-[var(--studio-ink)]">
                                      {reply.authorName}
                                    </span>
                                    <div className="flex items-center gap-2 text-[var(--studio-muted)]">
                                      <span>{formatRelativeTimestamp(reply.createdAtMs)}</span>
                                      {canDeleteReply && (
                                        <button
                                          type="button"
                                          aria-label="Delete reply"
                                          onClick={() => void onDeleteReply(post.id, reply)}
                                          className="studio-focus p-1 rounded text-[var(--studio-muted)] hover:text-red-500"
                                        >
                                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-xs sm:text-sm text-[var(--studio-ink)] leading-relaxed whitespace-pre-line">
                                    {reply.body}
                                  </p>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="text-xs text-[var(--studio-muted)]">
                            No peer explanations yet — share your conceptual answer below.
                          </p>
                        )}

                        <form
                          onSubmit={(e) => void handleSubmitReply(e, post.id)}
                          noValidate
                          className="space-y-2 pt-1"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.45fr)_minmax(0,1fr)] gap-2">
                            <input
                              type="text"
                              maxLength={DOUBT_AUTHOR_MAX_LENGTH}
                              value={replyAuthors[post.id] ?? authorName}
                              onChange={(e) =>
                                setReplyAuthors((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              placeholder="Your Name"
                              aria-label="Reply author name"
                              className="studio-focus min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
                            />
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={DOUBT_REPLY_MAX_LENGTH}
                                value={replyBody}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [post.id]: e.target.value,
                                  }))
                                }
                                placeholder="Write helpful CMA answer (no links/spam)..."
                                aria-label="Write helpful answer"
                                className="studio-focus flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
                              />
                              <button
                                type="submit"
                                disabled={submitting}
                                className="studio-focus inline-flex items-center justify-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-60"
                              >
                                Reply
                              </button>
                            </div>
                          </div>

                          {replyModeration.hasPromotion && (
                            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                              Promotional link/contact detected in reply — will be automatically
                              deleted on submit.
                            </p>
                          )}
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
