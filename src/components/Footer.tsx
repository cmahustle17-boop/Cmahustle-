import React from 'react';
import type { StudyLevel } from '../data/syllabus';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  onSelectLevel: (level: StudyLevel) => void;
}

export function Footer({ onSelectLevel }: FooterProps) {
  return (
    <footer id="connect" className="py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-heading text-lg font-bold text-[var(--ledger-ink)]">
            Connect with CMA Hustle
          </p>
          <p className="mt-1 text-sm text-[var(--ledger-muted)]">
            Follow on Instagram and join the WhatsApp channel for new PDFs, topic-wise quizzes, and PYQ drops.
          </p>
        </div>

        <SocialLinks variant="compact" />
      </div>

      <div className="mt-8 pt-6 border-t border-[var(--ledger-rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--ledger-muted)]">
        <p>CMA Hustle · ICMAI Foundation (4 Papers) &amp; Intermediate (8 Papers)</p>
        <div className="flex items-center gap-4">
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Foundation')}
            className="ledger-focus hover:text-[var(--ledger-ink)] hover:underline underline-offset-4"
          >
            Foundation Syllabus
          </a>
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Intermediate')}
            className="ledger-focus hover:text-[var(--ledger-ink)] hover:underline underline-offset-4"
          >
            Intermediate Syllabus
          </a>
          <a
            href="#top"
            className="ledger-focus hover:text-[var(--ledger-ink)] hover:underline underline-offset-4"
          >
            Back to Top
          </a>
        </div>
      </div>
    </footer>
  );
}
