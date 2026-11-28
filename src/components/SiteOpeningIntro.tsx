import React, { useEffect, useState } from 'react';

export function SiteOpeningIntro() {
  const [phase, setPhase] = useState<'entering' | 'exiting' | 'done'>(() => {
    if (typeof window === 'undefined') {
      return 'done';
    }
    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'done';
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    return 'entering';
  });

  useEffect(() => {
    if (phase === 'done') {
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 760);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1180);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPhase('done');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase('done')}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#080D1A] text-[#F1F5F9] transition-all duration-400 ease-out ${
        phase === 'exiting'
          ? 'opacity-0 -translate-y-4 pointer-events-none'
          : 'opacity-100 translate-y-0'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(60% 45% at 25% 20%, rgba(29, 78, 216, 0.24) 0%, transparent 70%), radial-gradient(50% 45% at 78% 75%, rgba(245, 158, 11, 0.16) 0%, transparent 70%)',
      }}
    >
      <div className="studio-intro-emblem flex flex-col items-center text-center px-6 max-w-sm w-full">
        <div className="w-14 h-14 rounded-2xl border border-blue-500/40 bg-slate-900/90 flex items-center justify-center shadow-lg mb-4 overflow-hidden">
          <img
            src="logo.png"
            alt=""
            className="w-10 h-10 object-contain"
          />
        </div>

        <p className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-white">
          CMA Hustle
        </p>
        <p className="mt-1 text-xs font-mono tracking-wider uppercase text-blue-300">
          Foundation · Intermediate Studio
        </p>

        <div className="mt-5 w-44 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="studio-intro-bar h-full w-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-amber-400" />
        </div>
      </div>
    </div>
  );
}
