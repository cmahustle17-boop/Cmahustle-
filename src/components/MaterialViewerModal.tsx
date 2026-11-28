import React, { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { resolveMaterialPath, type MaterialItem } from '../utils/materials';

interface MaterialViewerModalProps {
  item: MaterialItem | null;
  onClose: () => void;
}

export function MaterialViewerModal({ item, onClose }: MaterialViewerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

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
      if (iframeRef.current) {
        iframeRef.current.src = 'about:blank';
      }
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [item]);

  const handleClose = () => {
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
              className="w-full h-full border-0 block"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
