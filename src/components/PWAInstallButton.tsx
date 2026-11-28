import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'footer';
}

export function PWAInstallButton({ variant = 'hero' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  // In hero, surface only when the browser exposes native install or iOS Safari
  if (variant === 'hero' && !isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonLabel = isInstallable
    ? 'Install App'
    : isIOS
      ? 'Install on iPhone'
      : 'Install Mobile App';

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'hero'
            ? 'studio-focus inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
            : 'studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? (
          <Download className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-6 shadow-2xl text-[var(--studio-ink)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                  CMA Hustle App
                </p>
                <h3 id="pwa-install-title" className="mt-1 font-heading text-xl font-bold">
                  Install on Your Device
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="studio-focus p-2 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-subtle)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[var(--studio-muted)]">
              <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-3.5">
                <p className="font-semibold text-[var(--studio-ink)]">Android / Chrome / Edge</p>
                <p className="mt-1 text-xs leading-relaxed">
                  Open the browser menu (<span className="font-semibold text-[var(--studio-ink)]">⋮</span> or address bar install icon) and tap{' '}
                  <span className="font-semibold text-[var(--studio-ink)]">Install app</span> or{' '}
                  <span className="font-semibold text-[var(--studio-ink)]">Add to Home screen</span>.
                </p>
              </div>

              <div className="rounded-xl bg-[var(--studio-surface-subtle)] p-3.5">
                <p className="font-semibold text-[var(--studio-ink)]">iPhone / iPad (Safari)</p>
                <p className="mt-1 text-xs leading-relaxed">
                  Tap the <span className="font-semibold text-[var(--studio-ink)]">Share</span> button in Safari, scroll down, and tap{' '}
                  <span className="font-semibold text-[var(--studio-ink)]">Add to Home Screen</span>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="studio-focus mt-5 w-full min-h-[44px] rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
