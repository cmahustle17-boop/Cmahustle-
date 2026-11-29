import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Users } from 'lucide-react';
import { formatStatCount, type SiteStats } from '../utils/stats';

interface LiveUsageStripProps {
  stats: SiteStats;
  loading: boolean;
}

function AnimatedNumber({ value, loading }: { value: number; loading: boolean }) {
  const [displayValue, setDisplayValue] = useState(value);
  const hasRevealedRef = React.useRef(false);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!hasRevealedRef.current) {
      hasRevealedRef.current = true;
      setDisplayValue(value);
      return;
    }

    const start = displayValue;
    const diff = value - start;
    if (diff === 0) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const duration = 260;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplayValue(Math.round(start + diff * eased));
      if (elapsed < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, loading]);

  if (loading) {
    return <span>—</span>;
  }

  return <span>{formatStatCount(displayValue)}</span>;
}

export function LiveUsageStrip({ stats, loading }: LiveUsageStripProps) {
  const cards = [
    {
      id: 'visitors',
      label: 'People Visited',
      sublabel: 'Real-time site & app visits',
      value: stats.siteOpens,
      Icon: Users,
    },
    {
      id: 'quiz-taken',
      label: 'Quiz Attends',
      sublabel: 'Quizzes opened & attended',
      value: stats.quizOpens,
      Icon: BookOpenCheck,
    },
  ];

  return (
    <section
      id="activity-counts"
      aria-label="Website visitor and quiz attendance count"
      className="studio-enter-delay-2 py-6 border-b border-[var(--studio-rule)]"
    >
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map(({ id, label, sublabel, value, Icon }) => (
          <div
            key={id}
            data-testid={`counter-${id}`}
            className="studio-card-hover rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] px-5 sm:px-6 py-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-11 h-11 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] flex items-center justify-center shrink-0"
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <dt className="text-sm font-semibold text-[var(--studio-ink)] whitespace-nowrap">
                  {label}
                </dt>
                <p className="text-xs text-[var(--studio-muted)] whitespace-nowrap">{sublabel}</p>
              </div>
            </div>

            <dd className="font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--studio-ink)] leading-none shrink-0">
              <AnimatedNumber value={value} loading={loading} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
