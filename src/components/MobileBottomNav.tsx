import React from 'react';
import { BookMarked, BookOpen, ClipboardCheck, Home, Sparkles } from 'lucide-react';
import type { AppPageId } from '../utils/routes';

interface MobileBottomNavProps {
  activePage: AppPageId;
  onNavigate: (page: AppPageId) => void;
}

const TABS: Array<{
  id: AppPageId;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'subjects', label: 'Subjects', Icon: BookOpen },
  { id: 'quizzes', label: 'Quizzes', Icon: ClipboardCheck },
  { id: 'notes', label: 'Notes', Icon: BookMarked },
  { id: 'ai-tutor', label: 'AI Tutor', Icon: Sparkles },
];

export function MobileBottomNav({ activePage, onNavigate }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile page navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-[var(--studio-rule)] bg-[var(--studio-header-bg)] backdrop-blur-md"
    >
      <div className="h-full grid grid-cols-5 items-stretch max-w-xl mx-auto px-1">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`studio-focus flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-[var(--studio-accent)]'
                  : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
