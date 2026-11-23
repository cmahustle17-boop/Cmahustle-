import React from 'react';
import { SocialLinks } from './SocialLinks';

export function Footer() {
  return (
    <footer id="connect" className="py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="font-heading text-lg font-bold text-[var(--ledger-ink)]">
            Connect with CMA Hustle
          </p>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Follow on Instagram and join the WhatsApp channel for new PDFs, MCQs, and exam updates.
          </p>
        </div>

        <SocialLinks variant="compact" />
      </div>

      <p className="mt-8 pt-6 border-t border-[var(--ledger-rule)] text-xs text-[var(--ledger-muted)]">
        CMA Hustle · ICMAI Foundation &amp; Intermediate practice register
      </p>
    </footer>
  );
}
