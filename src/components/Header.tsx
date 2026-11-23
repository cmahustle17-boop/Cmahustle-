import React, { useState } from 'react';
import { SocialLinks } from './SocialLinks';

export function Header() {
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--ledger-rule)] bg-[var(--ledger-header-bg)] backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        <a
          href="#top"
          className="ledger-focus inline-flex items-center gap-2 sm:gap-2.5 text-[var(--ledger-ink)] whitespace-nowrap shrink-0"
        >
          {!logoMissing && (
            <img
              src="logo.png"
              alt="CMA Hustle logo"
              onLoad={() => setLogoLoaded(true)}
              onError={() => setLogoMissing(true)}
              className={`h-8 w-8 sm:h-10 sm:w-10 rounded-md bg-black object-contain shrink-0 border border-[var(--ledger-rule)] ${logoLoaded ? 'block' : 'hidden'}`}
            />
          )}
          <span className="font-heading text-base sm:text-xl font-bold tracking-tight">
            CMA Hustle
          </span>
        </a>

        <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-7 text-xs sm:text-sm font-medium">
          <a
            href="#material"
            className="ledger-focus text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Material
          </a>
          <a
            href="#connect"
            className="ledger-focus text-[var(--ledger-ink)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-1"
          >
            Connect
          </a>
        </nav>

        <SocialLinks variant="compact" />
      </div>
    </header>
  );
}
