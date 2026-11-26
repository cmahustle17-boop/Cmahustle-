import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  parseInlineScoreText,
  parseOfflineQuizValues,
  type ParsedQuizResult,
} from '../utils/community';
import { resolveMaterialPath, type MaterialItem } from '../utils/materials';

interface MaterialViewerModalProps {
  item: MaterialItem | null;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  authSuggestNewTab: boolean;
  onSignIn: () => Promise<User | null>;
  onSaveAttempt: (item: MaterialItem, result: ParsedQuizResult) => Promise<boolean>;
  onClose: () => void;
}

export function MaterialViewerModal({
  item,
  user,
  authBusy,
  authError,
  authSuggestNewTab,
  onSignIn,
  onSaveAttempt,
  onClose,
}: MaterialViewerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const recordedSignatureRef = useRef<string | null>(null);

  const [detectedResult, setDetectedResult] = useState<ParsedQuizResult | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const cleanupObserver = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setDetectedResult(null);
    setSaveState('idle');
    recordedSignatureRef.current = null;
    cleanupObserver();
  }, [cleanupObserver, item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (item) {
      if (!dialog.open) {
        dialog.showModal();
      }
      document.body.style.overflow = 'hidden';
    } else {
      cleanupObserver();
      if (iframeRef.current) {
        iframeRef.current.src = 'about:blank';
      }
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
    }

    return () => {
      cleanupObserver();
      document.body.style.overflow = '';
    };
  }, [cleanupObserver, item]);

  const persistResult = useCallback(
    async (targetItem: MaterialItem, result: ParsedQuizResult, signature: string) => {
      if (recordedSignatureRef.current === signature) {
        return;
      }
      recordedSignatureRef.current = signature;
      setSaveState('saving');
      try {
        const ok = await onSaveAttempt(targetItem, result);
        setSaveState(ok ? 'saved' : 'idle');
        if (!ok) {
          recordedSignatureRef.current = null;
        }
      } catch {
        recordedSignatureRef.current = null;
        setSaveState('error');
      }
    },
    [onSaveAttempt],
  );

  // If user signs in while holding a detected quiz result, save it immediately
  useEffect(() => {
    if (item && detectedResult && user?.emailVerified && saveState === 'idle') {
      const signature = `${item.file}:${detectedResult.correct}:${detectedResult.wrong}:${detectedResult.skipped}:${detectedResult.score}`;
      void persistResult(item, detectedResult, signature);
    }
  }, [detectedResult, item, persistResult, saveState, user]);

  const inspectIframeQuizState = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe || !item || item.type !== 'html') {
      return;
    }

    let doc: Document | null = null;
    try {
      doc = iframe.contentDocument;
    } catch {
      doc = null;
    }
    if (!doc) {
      return;
    }

    // Case 1: Offline Quiz template (#screenResult becomes visible on submit)
    const screenResult = doc.getElementById('screenResult');
    if (screenResult) {
      if (screenResult.classList.contains('hidden')) {
        // User restarted the quiz
        setDetectedResult((prev) => {
          if (prev) {
            recordedSignatureRef.current = null;
            setSaveState('idle');
            return null;
          }
          return prev;
        });
        return;
      }

      const parsed = parseOfflineQuizValues({
        correctText: doc.getElementById('statCorrect')?.textContent ?? '',
        wrongText: doc.getElementById('statWrong')?.textContent ?? '',
        skippedText: doc.getElementById('statSkipped')?.textContent ?? '',
        scoreLineText: doc.getElementById('scoreLine')?.textContent ?? '',
        scorePctText: doc.getElementById('scorePct')?.textContent ?? '',
      });

      if (parsed) {
        const signature = `${item.file}:${parsed.correct}:${parsed.wrong}:${parsed.skipped}:${parsed.score}`;
        setDetectedResult(parsed);
        if (user?.emailVerified && recordedSignatureRef.current !== signature) {
          void persistResult(item, parsed, signature);
        }
      }
      return;
    }

    // Case 2: Inline quiz template (#score-text updates as questions are answered)
    const scoreTextEl = doc.getElementById('score-text');
    if (scoreTextEl) {
      const parsed = parseInlineScoreText(scoreTextEl.textContent ?? '');
      if (parsed && parsed.skipped === 0) {
        const signature = `${item.file}:${parsed.correct}:${parsed.wrong}:${parsed.skipped}:${parsed.score}`;
        setDetectedResult(parsed);
        if (user?.emailVerified && recordedSignatureRef.current !== signature) {
          void persistResult(item, parsed, signature);
        }
      } else if (!parsed) {
        setDetectedResult(null);
        setSaveState('idle');
        recordedSignatureRef.current = null;
      }
    }
  }, [item, persistResult, user]);

  const handleIframeLoad = () => {
    cleanupObserver();
    const iframe = iframeRef.current;
    if (!iframe || !item || item.type !== 'html') {
      return;
    }

    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body) {
        return;
      }
      const observer = new MutationObserver(() => {
        inspectIframeQuizState();
      });
      observer.observe(doc.body, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: true,
        characterData: true,
      });
      observerRef.current = observer;
      inspectIframeQuizState();
    } catch {
      // Ignore cross-origin frame access if external URL
    }
  };

  const handleSignInAndSave = async () => {
    const signedUser = await onSignIn();
    if (signedUser && item && detectedResult) {
      const signature = `${item.file}:${detectedResult.correct}:${detectedResult.wrong}:${detectedResult.skipped}:${detectedResult.score}`;
      await persistResult(item, detectedResult, signature);
    }
  };

  const handleClose = () => {
    cleanupObserver();
    if (iframeRef.current) {
      iframeRef.current.src = 'about:blank';
    }
    onClose();
  };

  const resolvedUrl = item ? resolveMaterialPath(item.file) : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="material-viewer-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          handleClose();
        }
      }}
      className="m-auto w-[calc(100vw-1rem)] sm:w-[calc(100vw-3rem)] max-w-5xl h-[88vh] max-h-[820px] p-0 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-[var(--ledger-ink)] shadow-xl backdrop:bg-black/60"
    >
      {item && (
        <div className="flex flex-col h-full">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[var(--ledger-rule)] bg-[var(--ledger-surface)]">
            <div className="min-w-0 flex-1">
              <h2
                id="material-viewer-title"
                className="font-heading text-base sm:text-lg font-bold text-[var(--ledger-ink)] truncate"
              >
                {item.title}
              </h2>
              <p className="text-xs text-[var(--ledger-muted)] truncate">
                {item.level} · {item.paper}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ledger-focus inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] hover:bg-[var(--ledger-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--ledger-ink)] whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Open in new tab</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close material viewer"
                className="ledger-focus inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-md bg-[var(--ledger-ink)] text-[var(--ledger-bg)] hover:opacity-90 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {detectedResult && (
            <div className="px-4 py-2.5 border-b border-[var(--ledger-rule)] bg-[var(--ledger-bg)] flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono tabular-nums text-[var(--ledger-ink)]">
                  <CheckCircle2
                    className="w-4 h-4 text-[var(--ledger-tag-html-ink)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-bold">
                    Score: {detectedResult.score} / {detectedResult.totalQuestions} (
                    {detectedResult.percentage}%)
                  </span>
                  <span className="text-[var(--ledger-muted)]">
                    · {detectedResult.correct} Right · {detectedResult.wrong} Wrong ·{' '}
                    {detectedResult.skipped} Skipped
                  </span>
                </div>

                <div className="shrink-0">
                  {!user ? (
                    <button
                      type="button"
                      onClick={() => void handleSignInAndSave()}
                      disabled={authBusy}
                      className="ledger-focus min-h-[36px] px-3.5 py-1.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      {authBusy ? 'Signing in...' : 'Sign in with Google to Save Score'}
                    </button>
                  ) : saveState === 'saving' ? (
                    <span className="text-xs font-medium text-[var(--ledger-muted)]">
                      Saving score to leaderboard...
                    </span>
                  ) : saveState === 'saved' ? (
                    <span className="text-xs font-semibold text-[var(--ledger-tag-html-ink)]">
                      Saved to your progress &amp; leaderboard
                    </span>
                  ) : saveState === 'error' ? (
                    <button
                      type="button"
                      onClick={() => {
                        const signature = `${item.file}:${detectedResult.correct}:${detectedResult.wrong}:${detectedResult.skipped}:${detectedResult.score}`;
                        void persistResult(item, detectedResult, signature);
                      }}
                      className="ledger-focus min-h-[34px] px-3 py-1 rounded-md border border-[var(--ledger-margin-red)] text-xs font-semibold text-[var(--ledger-tag-pdf-ink)]"
                    >
                      Retry saving score
                    </button>
                  ) : null}
                </div>
              </div>

              {!user && authError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded border border-[var(--ledger-margin-red)] bg-[var(--ledger-surface)] text-xs text-[var(--ledger-ink)]"
                >
                  <span>{authError}</span>
                  {authSuggestNewTab && typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ledger-focus inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--ledger-marigold)] text-[#12263A] font-semibold whitespace-nowrap"
                    >
                      <span>Open in New Tab</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0 bg-white">
            <iframe
              ref={iframeRef}
              key={resolvedUrl}
              title={item.title}
              src={resolvedUrl}
              onLoad={handleIframeLoad}
              className="w-full h-full border-0 block"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
