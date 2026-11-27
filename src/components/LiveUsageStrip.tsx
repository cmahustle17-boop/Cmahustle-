import React from 'react';
import { formatStatCount, type SiteStats } from '../utils/stats';

interface LiveUsageStripProps {
  stats: SiteStats;
  loading: boolean;
}

interface CounterCellConfig {
  id: string;
  label: string;
  sublabel: string;
  value: number;
}

export function LiveUsageStrip({ stats, loading }: LiveUsageStripProps) {
  const cells: CounterCellConfig[] = [
    {
      id: 'visitors',
      label: 'People Visited',
      sublabel: 'Total unique visitors',
      value: stats.uniqueVisitors,
    },
    {
      id: 'quiz-taken',
      label: 'Quiz Taken',
      sublabel: 'Total quizzes opened',
      value: stats.quizOpens,
    },
  ];

  return (
    <section
      id="activity-counts"
      aria-label="Website visitor and quiz count"
      className="py-5 sm:py-6 border-b border-[var(--ledger-rule)]"
    >
      <div className="rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] overflow-hidden">
        <dl className="grid grid-cols-2 gap-px bg-[var(--ledger-rule)]">
          {cells.map((cell) => (
            <div
              key={cell.id}
              data-testid={`counter-${cell.id}`}
              className="bg-[var(--ledger-surface)] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4"
            >
              <div>
                <dt className="text-xs sm:text-sm font-semibold text-[var(--ledger-ink)] whitespace-nowrap">
                  {cell.label}
                </dt>
                <p className="text-[11px] sm:text-xs text-[var(--ledger-muted)] whitespace-nowrap">
                  {cell.sublabel}
                </p>
              </div>
              <dd className="font-heading text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--ledger-ink)] leading-tight">
                {loading ? '—' : formatStatCount(cell.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
