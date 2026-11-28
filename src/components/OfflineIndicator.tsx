import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-ink)] text-[var(--studio-bg)] px-3.5 py-2 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--studio-cta)] shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached formulas &amp; opened quizzes remain available</span>
    </div>
  );
}
