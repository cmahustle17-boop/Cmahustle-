import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { resolveMaterialPath, type MaterialItem } from '../utils/materials';
import { parseQuizResultDomValues, type ParsedQuizResult } from '../utils/quizResults';

interface MaterialViewerModalProps {
  item: MaterialItem | null;
  onClose: () => void;
  onQuizCompleted?: (item: MaterialItem, result: ParsedQuizResult) => void;
}

export function MaterialViewerModal({
  item,
  onClose,
  onQuizCompleted,
}: MaterialViewerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const submittedForCurrentAttemptRef = useRef(false);
  const onQuizCompletedRef = useRef(onQuizCompleted);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    onQuizCompletedRef.current = onQuizCompleted;
  }, [onQuizCompleted]);

  const cleanupObserver = () => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    submittedForCurrentAttemptRef.current = false;
    setIframeLoaded(false);
    cleanupObserver();

    if (!dialog) {
      return;
    }

    if (item) {
      if (!dialog.open) {
        dialog.showModal();
      }
      document.body.style.overflow = 'hidden';
    } else {
      setExpanded(false);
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
  }, [item]);

  const handleIframeLoad = () => {
    setIframeLoaded(true);
    cleanupObserver();
    submittedForCurrentAttemptRef.current = false;

    if (!item || item.type !== 'html') {
      return;
    }

    const iframe = iframeRef.current;
    if (!iframe) return;

    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const resultEl = doc.getElementById('screenResult');
      if (!resultEl) return;

      const checkAndEmitResult = () => {
        const isVisible = !resultEl.classList.contains('hidden');
        if (!isVisible) {
          submittedForCurrentAttemptRef.current = false;
          return;
        }
        if (submittedForCurrentAttemptRef.current) {
          return;
        }

        const parsed = parseQuizResultDomValues({
          correctText: doc.getElementById('statCorrect')?.textContent,
          wrongText: doc.getElementById('statWrong')?.textContent,
          skippedText: doc.getElementById('statSkipped')?.textContent,
          scoreLineText: doc.getElementById('scoreLine')?.textContent,
          scorePctText: doc.getElementById('scorePct')?.textContent,
        });

        if (parsed) {
          submittedForCurrentAttemptRef.current = true;
          onQuizCompletedRef.current?.(item, parsed);
        }
      };

      const observer = new MutationObserver(() => {
        checkAndEmitResult();
      });
      observer.observe(resultEl, {
        attributes: true,
        attributeFilter: ['class'],
      });
      observerRef.current = observer;
      checkAndEmitResult();
    } catch {
      // Ignore cross-origin frame access if opened externally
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
      className={`m-auto p-0 border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-ink)] shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs transition-all duration-150 ${
        expanded
          ? 'w-screen h-dvh max-w-none max-h-none rounded-none'
          : 'w-[calc(100vw-0.75rem)] sm:w-[calc(100vw-2.5rem)] max-w-6xl h-[92dvh] max-h-[880px] rounded-2xl'
      }`}
    >
      {item && (
        <div className="flex flex-col h-full">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-[var(--studio-rule)] bg-[var(--studio-surface)]">
            <div className="min-w-0 flex-1 flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-md border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)] font-mono text-[11px] font-bold uppercase tracking-wide text-[var(--studio-accent)] shrink-0">
                {item.type === 'html' ? 'Quiz' : 'PDF'}
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="material-viewer-title"
                  className="font-heading text-sm sm:text-base font-bold text-[var(--studio-ink)] truncate"
                >
                  {item.title}
                </h2>
                <p className="text-[11px] sm:text-xs text-[var(--studio-muted)] truncate">
                  {item.level} · {item.paper} · {item.subSubject}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? 'Restore viewer size' : 'Expand viewer to full screen'}
                className="studio-focus hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap shrink-0 transition-colors"
              >
                {expanded ? (
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{expanded ? 'Exit Full' : 'Expand'}</span>
              </button>

              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-focus inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="hidden sm:inline">Open in new tab</span>
                <span className="sm:hidden">New Tab</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close material viewer"
                className="studio-focus inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] hover:opacity-90 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="relative flex-1 min-h-0 bg-[var(--studio-bg)]">
            {!iframeLoaded && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-0.5 bg-[var(--studio-accent-soft)] overflow-hidden z-10"
              >
                <div className="h-full w-1/2 bg-[var(--studio-accent)] animate-pulse" />
              </div>
            )}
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
