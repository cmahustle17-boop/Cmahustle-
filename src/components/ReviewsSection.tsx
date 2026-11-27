import React, { useMemo, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import {
  filterReviewsByLevel,
  formatRelativeTimestamp,
  REVIEW_MESSAGE_MAX_LENGTH,
  REVIEW_NAME_MAX_LENGTH,
  validateReviewInput,
  type LevelFilter,
  type ReviewStats,
  type StudentReviewRecord,
} from '../utils/reviews';

interface ReviewsSectionProps {
  activeLevel: StudyLevel;
  reviews: StudentReviewRecord[];
  stats: ReviewStats;
  loading: boolean;
  onSubmitReview: (input: {
    authorName: string;
    level: StudyLevel;
    rating: number;
    message: string;
  }) => Promise<unknown>;
}

const LEVEL_FILTERS: LevelFilter[] = ['All', 'Foundation', 'Intermediate'];

export function ReviewsSection({
  activeLevel,
  reviews,
  stats,
  loading,
  onSubmitReview,
}: ReviewsSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [reviewLevel, setReviewLevel] = useState<StudyLevel>(activeLevel);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('All');

  React.useEffect(() => {
    setReviewLevel(activeLevel);
  }, [activeLevel]);

  const filteredReviews = useMemo(
    () => filterReviewsByLevel(reviews, levelFilter),
    [reviews, levelFilter],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const check = validateReviewInput(authorName, message, rating);
    if (!check.ok) {
      setStatus({ type: 'err', text: check.error });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReview({
        authorName: check.authorName,
        level: reviewLevel,
        rating: check.rating,
        message: check.message,
      });
      setAuthorName('');
      setMessage('');
      setRating(5);
      setStatus({ type: 'ok', text: 'Thank you! Your review is now live.' });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save review. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-20 py-10 sm:py-14 border-b border-[var(--ledger-rule)]"
    >
      {/* Clean Header + Compact Rating Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--ledger-rule)]">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-[var(--ledger-ink)]" aria-hidden="true" />
            <h2
              id="reviews-heading"
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ledger-ink)]"
            >
              Student Reviews
            </h2>
          </div>
          <p className="mt-1 text-sm sm:text-base text-[var(--ledger-muted)]">
            Anyone can share a review directly — just enter your name first, choose a rating, and
            post your feedback.
          </p>
        </div>

        <div className="flex items-center gap-6 self-start lg:self-auto border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] rounded-lg px-4 py-2.5">
          <div>
            <p className="text-xs font-semibold text-[var(--ledger-muted)] whitespace-nowrap">
              Reviews
            </p>
            <p className="font-heading text-lg font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
              {stats.totalReviews}
            </p>
          </div>
          <div className="h-7 w-px bg-[var(--ledger-rule)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-[var(--ledger-muted)] whitespace-nowrap">
              Avg. Rating
            </p>
            <p className="font-heading text-lg font-bold font-mono tabular-nums text-[var(--ledger-ink)]">
              {stats.averageRating > 0 ? `${stats.averageRating} / 5` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* 2-Column Ledger Layout: Name-First Review Form + Published Reviews */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] gap-8 items-start">
        <div className="rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-5 sm:p-6">
          <h3 className="font-heading text-lg font-bold text-[var(--ledger-ink)]">
            Write a Review
          </h3>
          <p className="mt-1 text-xs text-[var(--ledger-muted)]">
            No sign-in needed. Your name will appear alongside your review.
          </p>

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-5 space-y-4">
            {/* 1. Name First */}
            <div>
              <label
                htmlFor="review-name-input"
                className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1.5"
              >
                Your Name
              </label>
              <input
                id="review-name-input"
                type="text"
                required
                maxLength={REVIEW_NAME_MAX_LENGTH}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Enter your full name"
                className="ledger-focus w-full min-h-[44px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
              />
            </div>

            {/* 2. Star Rating */}
            <div>
              <span className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1.5">
                Rating
              </span>
              <div
                className="inline-flex items-center gap-1"
                role="radiogroup"
                aria-label="Star rating"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const selected = star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} out of 5 stars`}
                      onClick={() => setRating(star)}
                      className="ledger-focus p-1.5 rounded text-[var(--ledger-marigold)] hover:opacity-90"
                    >
                      <Star
                        className="w-5 h-5"
                        fill={selected ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                  {rating} / 5
                </span>
              </div>
            </div>

            {/* 3. Course Level */}
            <div>
              <label
                htmlFor="review-level-select"
                className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1.5"
              >
                Course Level
              </label>
              <select
                id="review-level-select"
                value={reviewLevel}
                onChange={(e) => setReviewLevel(e.target.value as StudyLevel)}
                className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-sm text-[var(--ledger-ink)]"
              >
                <option value="Foundation">CMA Foundation</option>
                <option value="Intermediate">CMA Intermediate</option>
              </select>
            </div>

            {/* 4. Review Text */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="review-message-input"
                  className="block text-xs font-semibold text-[var(--ledger-ink)]"
                >
                  Your Review
                </label>
                <span className="text-xs font-mono tabular-nums text-[var(--ledger-muted)]">
                  {message.length}/{REVIEW_MESSAGE_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="review-message-input"
                rows={4}
                required
                maxLength={REVIEW_MESSAGE_MAX_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share what helped you in the quizzes or notes, or suggest topics..."
                className="ledger-focus w-full px-3 py-2.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
              />
            </div>

            {status && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  status.type === 'ok'
                    ? 'text-[var(--ledger-tag-html-ink)]'
                    : 'text-[var(--ledger-tag-pdf-ink)]'
                }`}
              >
                {status.text}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="ledger-focus w-full min-h-[44px] px-5 py-2.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        {/* Published Reviews Feed */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-heading text-lg font-bold text-[var(--ledger-ink)]">
              Published Reviews ({filteredReviews.length})
            </h3>

            <div
              role="group"
              aria-label="Filter reviews by level"
              className="inline-flex items-center p-1 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]"
            >
              {LEVEL_FILTERS.map((filter) => {
                const active = levelFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLevelFilter(filter)}
                    className={`ledger-focus min-h-[34px] px-3 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                        : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-[var(--ledger-muted)]">
              Loading reviews...
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
              <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                No student reviews yet.
              </p>
              <p className="mt-1 text-xs text-[var(--ledger-muted)]">
                Enter your name on the left to post the first review.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--ledger-rule)] border-t border-b border-[var(--ledger-rule)]">
              {filteredReviews.map((item) => (
                <li key={item.id} className="py-4 px-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--ledger-ink)]">
                      {item.authorName}
                    </p>
                    <p className="text-xs text-[var(--ledger-muted)] font-mono tabular-nums">
                      {item.level} · {item.rating}/5 Stars · {formatRelativeTimestamp(item.createdAtMs)}
                    </p>
                  </div>

                  <p className="mt-2 text-sm text-[var(--ledger-ink)] leading-relaxed whitespace-pre-line">
                    {item.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
