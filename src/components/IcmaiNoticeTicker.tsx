import React from 'react';
import { BellRing, ExternalLink } from 'lucide-react';
import { ICMAI_UPDATES_PORTAL_URL, type IcmaiNoticeItem } from '../utils/icmaiNotices';

interface IcmaiNoticeTickerProps {
  notices: IcmaiNoticeItem[];
}

export function IcmaiNoticeTicker({ notices }: IcmaiNoticeTickerProps) {
  if (notices.length === 0) {
    return null;
  }

  // Duplicate list once for seamless continuous marquee scrolling
  const trackItems = [...notices, ...notices];

  return (
    <section
      aria-label="Official ICMAI announcements"
      className="border-b border-[var(--studio-rule)] bg-[var(--studio-surface)]/95 backdrop-blur-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-3">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--studio-accent)] shrink-0 pr-2 border-r border-[var(--studio-rule)]">
          <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">ICMAI Notices</span>
        </div>

        <div className="studio-marquee-wrap relative flex-1 min-w-0 overflow-hidden">
          <div className="studio-marquee-track items-center gap-7">
            {trackItems.map((notice, idx) => {
              const isDuplicate = idx >= notices.length;
              return (
                <a
                  key={`${notice.id}-${idx}`}
                  href={notice.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={isDuplicate ? -1 : undefined}
                  aria-hidden={isDuplicate ? 'true' : undefined}
                  className="studio-focus inline-flex items-center gap-2 text-xs text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors whitespace-nowrap shrink-0 py-1"
                >
                  <span className="font-mono font-semibold text-[var(--studio-accent)]">
                    {notice.tag}
                  </span>
                  <span aria-hidden="true" className="text-[var(--studio-muted)]">
                    ·
                  </span>
                  <span className="font-medium">{notice.title}</span>
                  <ExternalLink className="w-3 h-3 text-[var(--studio-muted)] shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>

        <a
          href={ICMAI_UPDATES_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View all official ICMAI notices"
          className="studio-focus hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] pl-2 border-l border-[var(--studio-rule)] whitespace-nowrap shrink-0 transition-colors"
        >
          <span>All Notices</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
