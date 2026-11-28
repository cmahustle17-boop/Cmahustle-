import React from 'react';
import type { StudyLevel } from '../data/syllabus';
import { PWAInstallButton } from './PWAInstallButton';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  onSelectLevel: (level: StudyLevel) => void;
}

export function Footer({ onSelectLevel }: FooterProps) {
  return (
    <footer id="connect" className="py-10 sm:py-12">
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-heading text-lg sm:text-xl font-bold text-[var(--studio-ink)]">
            Connect with CMA Hustle
          </p>
          <p className="mt-1 text-sm text-[var(--studio-muted)]">
            Follow on Instagram and join the WhatsApp channel for new PDFs, topic-wise quizzes, and PYQ drops.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="footer" />
          <SocialLinks variant="compact" />
        </div>
      </div>

      <div className="mt-6 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--studio-muted)]">
        <p>CMA Hustle · ICMAI Foundation (4 Papers) &amp; Intermediate (8 Papers)</p>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Foundation')}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Foundation Syllabus
          </a>
          <a
            href="#subjects"
            onClick={() => onSelectLevel('Intermediate')}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Intermediate Syllabus
          </a>
          <a
            href="#revision-cards"
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Formula Cards
          </a>
          <a
            href="#ai-tutor"
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            AI Tutor
          </a>
          <a
            href="#reviews"
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Reviews
          </a>
          <a
            href="#top"
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Back to Top
          </a>
        </div>
      </div>
    </footer>
  );
}
