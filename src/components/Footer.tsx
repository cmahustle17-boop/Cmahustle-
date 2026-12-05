import React from 'react';
import type { StudyLevel } from '../data/syllabus';
import { buildHashRoute, type AppPageId } from '../utils/routes';
import { PWAInstallButton } from './PWAInstallButton';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  onSelectLevel: (level: StudyLevel) => void;
  onNavigate: (page: AppPageId, level?: StudyLevel) => void;
}

export function Footer({ onSelectLevel, onNavigate }: FooterProps) {
  return (
    <footer id="connect" className="pt-10 pb-20 md:pb-12">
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
            href={buildHashRoute({ page: 'subjects', level: 'Foundation' })}
            onClick={(e) => {
              e.preventDefault();
              onSelectLevel('Foundation');
              onNavigate('subjects', 'Foundation');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Foundation Syllabus
          </a>
          <a
            href={buildHashRoute({ page: 'subjects', level: 'Intermediate' })}
            onClick={(e) => {
              e.preventDefault();
              onSelectLevel('Intermediate');
              onNavigate('subjects', 'Intermediate');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Intermediate Syllabus
          </a>
          <a
            href={buildHashRoute({ page: 'mock-test' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('mock-test');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Mock Test
          </a>
          <a
            href={buildHashRoute({ page: 'cards' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('cards');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Formula Cards
          </a>
          <a
            href={buildHashRoute({ page: 'ai-tutor' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('ai-tutor');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            AI Tutor
          </a>
          <a
            href={buildHashRoute({ page: 'discussions' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('discussions');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Doubt Discussion
          </a>
          <a
            href={buildHashRoute({ page: 'reviews' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('reviews');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Leaderboard &amp; Reviews
          </a>
          <a
            href={buildHashRoute({ page: 'growth' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('growth');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Alerts &amp; Rank Cards
          </a>
          <a
            href={buildHashRoute({ page: 'home' })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="studio-focus hover:text-[var(--studio-ink)] hover:underline underline-offset-4"
          >
            Home
          </a>
        </div>
      </div>
    </footer>
  );
}
