import React from 'react';

export const INSTAGRAM_URL =
  'https://www.instagram.com/cma_hustlee?vrfl=MWZidmNsY3RuNXpxMg==';
export const WHATSAPP_URL =
  'https://whatsapp.com/channel/0029VbCtNr02v1IqTvfcWr2B';

interface SocialLinksProps {
  variant?: 'compact' | 'hero';
}

function InstagramSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function WhatsAppSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.75 1.24 1.61 2 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

const INSTAGRAM_GRADIENT =
  'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';

export function SocialLinks({ variant = 'compact' }: SocialLinksProps) {
  if (variant === 'hero') {
    return (
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full sm:w-auto">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="CMA Hustle Instagram"
          className="ledger-focus inline-flex items-center justify-center sm:justify-start gap-3 w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-[var(--ledger-ink)] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0"
        >
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white shrink-0"
            style={{ background: INSTAGRAM_GRADIENT }}
          >
            <InstagramSvg className="w-4 h-4" />
          </span>
          <span>Instagram</span>
        </a>

        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="CMA Hustle WhatsApp channel"
          className="ledger-focus inline-flex items-center justify-center sm:justify-start gap-3 w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-[var(--ledger-ink)] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0"
        >
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-white shrink-0"
            style={{ backgroundColor: '#25D366' }}
          >
            <WhatsAppSvg className="w-4 h-4" />
          </span>
          <span>WhatsApp channel</span>
        </a>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="CMA Hustle Instagram"
        className="ledger-focus inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-white transition-transform hover:scale-105"
        style={{ background: INSTAGRAM_GRADIENT }}
      >
        <InstagramSvg className="w-4 h-4" />
      </a>
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="CMA Hustle WhatsApp channel"
        className="ledger-focus inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-white transition-transform hover:scale-105"
        style={{ backgroundColor: '#25D366' }}
      >
        <WhatsAppSvg className="w-4 h-4" />
      </a>
    </div>
  );
}
