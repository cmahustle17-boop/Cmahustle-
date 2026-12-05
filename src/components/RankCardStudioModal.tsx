import React, { useEffect, useRef, useState } from 'react';
import { Award, Check, Copy, Download, MessageCircle, Share2, X } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import {
  buildReferralInviteUrl,
  buildWhatsAppReferralText,
  buildWhatsAppReferralUrl,
  resolveShareBaseUrl,
} from '../utils/growthAndBadges';
import {
  canNativeShareImageFile,
  downloadRankCardPng,
  renderRankCardToCanvas,
  shareRankCardNative,
  type RankCardAspect,
} from '../utils/rankCardCanvas';
import type { ThemePaletteId } from '../utils/themes';

export interface RankCardInitialData {
  studentName: string;
  level: StudyLevel;
  headlineTitle: string;
  scorePct: number;
  scoreDetail: string;
  rankLabel: string;
  badgesLabel: string;
}

interface RankCardStudioModalProps {
  open: boolean;
  initialData: RankCardInitialData;
  referralCode: string;
  palette: ThemePaletteId;
  onClose: () => void;
  onRecordDownload: () => void;
  onRecordShare: () => void;
}

export function RankCardStudioModal({
  open,
  initialData,
  referralCode,
  palette,
  onClose,
  onRecordDownload,
  onRecordShare,
}: RankCardStudioModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [studentName, setStudentName] = useState(initialData.studentName);
  const [level, setLevel] = useState<StudyLevel>(initialData.level);
  const [headlineTitle, setHeadlineTitle] = useState(initialData.headlineTitle);
  const [aspect, setAspect] = useState<RankCardAspect>('portrait');
  const [actionStatus, setActionStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStudentName(initialData.studentName);
    setLevel(initialData.level);
    setHeadlineTitle(initialData.headlineTitle);
    setActionStatus(null);
  }, [open, initialData]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderRankCardToCanvas(canvasRef.current, {
      studentName: studentName.trim() || 'CMA Student',
      level,
      headlineTitle: headlineTitle.trim() || 'ICMAI Practice Mock Test',
      scorePct: initialData.scorePct,
      scoreDetail: initialData.scoreDetail,
      rankLabel: initialData.rankLabel,
      badgesLabel: initialData.badgesLabel,
      referralCode,
      palette,
      aspect,
    });
  }, [
    open,
    studentName,
    level,
    headlineTitle,
    initialData.scorePct,
    initialData.scoreDetail,
    initialData.rankLabel,
    initialData.badgesLabel,
    referralCode,
    palette,
    aspect,
  ]);

  if (!open) return null;

  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const cleanOrigin = resolveShareBaseUrl(rawOrigin);
  const inviteUrl = buildReferralInviteUrl(cleanOrigin, referralCode);
  const resolvedName = studentName.trim() || 'CMA Student';
  const whatsappText = buildWhatsAppReferralText(
    inviteUrl,
    referralCode,
    resolvedName,
    initialData.scorePct,
    level,
  );
  const whatsappHref = buildWhatsAppReferralUrl(
    inviteUrl,
    referralCode,
    resolvedName,
    initialData.scorePct,
    level,
  );

  const slug = (studentName || 'cma-student').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const filename = `cma-hustle-${slug}-rank-card.png`;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const ok = downloadRankCardPng(canvasRef.current, filename);
    if (ok) {
      onRecordDownload();
      setActionStatus('PNG rank card downloaded — ready for WhatsApp Status or Instagram.');
    }
  };

  const handleWhatsAppWithCard = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!canvasRef.current) {
      onRecordShare();
      return;
    }

    if (canNativeShareImageFile()) {
      e.preventDefault();
      void shareRankCardNative(
        canvasRef.current,
        'CMA Hustle Score Card',
        whatsappText,
        inviteUrl,
        filename,
      ).then((result) => {
        onRecordShare();
        if (result === 'shared-image') {
          setActionStatus('Card PNG + organized caption shared to WhatsApp!');
        } else {
          setActionStatus('Organized message & card link ready to share.');
        }
      });
      return;
    }

    // Desktop fallback: download PNG card immediately while WhatsApp opens with short organized text
    const ok = downloadRankCardPng(canvasRef.current, filename);
    if (ok) {
      onRecordDownload();
    }
    onRecordShare();
    setActionStatus(
      'Rank Card PNG downloaded + WhatsApp opened with clean text! Drop the PNG into WhatsApp.',
    );
  };

  const handleNativeShare = async () => {
    if (!canvasRef.current) return;
    const result = await shareRankCardNative(
      canvasRef.current,
      'CMA Hustle Achievement Card',
      whatsappText,
      inviteUrl,
      filename,
    );
    if (result === 'shared-image' || result === 'shared-text') {
      onRecordShare();
      setActionStatus('Shared your CMA Hustle achievement card + organized caption!');
    } else {
      try {
        await navigator.clipboard.writeText(whatsappText);
        onRecordShare();
        setActionStatus('Organized score caption & short link copied to clipboard.');
      } catch {
        setActionStatus('Use Download PNG or WhatsApp Card Share below.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-card-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-[var(--studio-rule)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-5 h-5 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
            <h2
              id="rank-card-modal-title"
              className="font-heading text-base sm:text-lg font-bold text-[var(--studio-ink)] truncate"
            >
              Shareable Rank &amp; Certificate Card Studio
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rank card studio"
            className="studio-focus p-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label
                htmlFor="rank-card-name-input"
                className="block text-xs font-semibold text-[var(--studio-muted)] mb-1.5"
              >
                Student Name on Card
              </label>
              <input
                id="rank-card-name-input"
                type="text"
                maxLength={32}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your name"
                className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
              />
            </div>

            <div>
              <label
                htmlFor="rank-card-title-input"
                className="block text-xs font-semibold text-[var(--studio-muted)] mb-1.5"
              >
                Paper / Achievement Title
              </label>
              <input
                id="rank-card-title-input"
                type="text"
                maxLength={70}
                value={headlineTitle}
                onChange={(e) => setHeadlineTitle(e.target.value)}
                className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--studio-muted)] mb-1.5">CMA Level</p>
                <div role="group" aria-label="Card CMA Level" className="grid grid-cols-2 gap-1.5">
                  {(['Foundation', 'Intermediate'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={level === lvl}
                      onClick={() => setLevel(lvl)}
                      className={`studio-focus min-h-[38px] px-2 py-1 rounded-xl border text-xs font-semibold ${
                        level === lvl
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                          : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-rule)]'
                      }`}
                    >
                      {lvl === 'Intermediate' ? 'Inter' : 'Fnd'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--studio-muted)] mb-1.5">Card Format</p>
                <div role="group" aria-label="Card Aspect Format" className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={aspect === 'portrait'}
                    onClick={() => setAspect('portrait')}
                    className={`studio-focus min-h-[38px] px-2 py-1 rounded-xl border text-xs font-semibold ${
                      aspect === 'portrait'
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                        : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-rule)]'
                    }`}
                  >
                    Story 4:5
                  </button>
                  <button
                    type="button"
                    aria-pressed={aspect === 'landscape'}
                    onClick={() => setAspect('landscape')}
                    className={`studio-focus min-h-[38px] px-2 py-1 rounded-xl border text-xs font-semibold ${
                      aspect === 'landscape'
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                        : 'bg-[var(--studio-bg)] text-[var(--studio-muted)] border-[var(--studio-rule)]'
                    }`}
                  >
                    Wide 16:9
                  </button>
                </div>
              </div>
            </div>

            {/* Organized Caption Preview */}
            <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-3 space-y-1">
              <p className="text-[11px] font-mono font-semibold text-[var(--studio-accent)]">
                WhatsApp Card + Message Preview
              </p>
              <pre
                data-testid="whatsapp-caption-preview"
                className="text-[11px] font-sans text-[var(--studio-muted)] whitespace-pre-wrap break-words leading-relaxed"
              >
                {whatsappText}
              </pre>
            </div>

            <div className="pt-1 space-y-2.5">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppWithCard}
                data-testid="whatsapp-card-share-btn"
                className="studio-focus w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Send Card + Text on WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="studio-focus min-h-[42px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                  <span>Download PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="studio-focus min-h-[42px] px-3 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] inline-flex items-center justify-center gap-1.5"
                >
                  {actionStatus?.includes('copied') ? (
                    <Check className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
                  )}
                  <span>Share / Copy</span>
                </button>
              </div>
            </div>

            {actionStatus && (
              <p className="text-xs font-medium text-[var(--studio-accent)] flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{actionStatus}</span>
              </p>
            )}
          </div>

          {/* Canvas Preview */}
          <div className="lg:col-span-7 flex items-center justify-center rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-3 sm:p-4">
            <canvas
              ref={canvasRef}
              data-testid="rank-card-canvas"
              className="max-h-[480px] w-auto max-w-full rounded-xl shadow-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
