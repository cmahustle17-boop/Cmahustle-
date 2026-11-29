import React, { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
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
      className="m-auto w-[calc(100vw-1rem)] sm:w-[calc(100vw-3rem)] max-w-5xl h-[88vh] max-h-[820px] p-0 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-ink)] shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs"
    >
      {item && (
        <div className="flex flex-col h-full">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--studio-rule)] bg-[var(--studio-surface)]">
            <div className="min-w-0 flex-1">
              <h2
                id="material-viewer-title"
                className="font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)] truncate"
              >
                {item.title}
              </h2>
              <p className="text-xs text-[var(--studio-muted)] truncate">
                {item.level} · {item.paper}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Open in new tab</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close material viewer"
                className="studio-focus inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] hover:opacity-90 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 bg-[var(--studio-bg)]">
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
