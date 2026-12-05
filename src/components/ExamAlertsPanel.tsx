import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Check,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MessageCircle,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import { resolveShareBaseUrl } from '../utils/growthAndBadges';
import { ICMAI_UPDATES_PORTAL_URL } from '../utils/icmaiNotices';
import {
  canNativeShareImageFile,
  downloadRankCardPng,
  renderExamBriefCardToCanvas,
  renderFormulaCardToCanvas,
  shareRankCardNative,
} from '../utils/rankCardCanvas';
import type { AppPageId } from '../utils/routes';
import { getLocalDateKey, type CountdownBreakdown } from '../utils/studyPlanner';
import {
  buildExamMilestoneAlerts,
  buildWhatsAppExamBriefText,
  buildWhatsAppExamBriefUrl,
  buildWhatsAppFormulaText,
  buildWhatsAppFormulaUrl,
  pickFormulaRecallCard,
  type BrowserNotificationSupportState,
  type StudyReminderPrefs,
} from '../utils/studyReminders';
import type { ThemePaletteId } from '../utils/themes';
import { WHATSAPP_URL } from './SocialLinks';

interface ExamAlertsPanelProps {
  activeLevel: StudyLevel;
  countdown: CountdownBreakdown;
  todayCompleted: number;
  dailyGoal: number;
  prefs: StudyReminderPrefs;
  permission: BrowserNotificationSupportState;
  recallOffset: number;
  statusMessage: string | null;
  inAppAlertText: string | null;
  palette?: ThemePaletteId;
  onRequestPermission: () => Promise<void>;
  onToggleEnabled: () => void;
  onChangeStudyTime: (time: string) => void;
  onToggleFormulaRecall: () => void;
  onToggleIcmaiExamAlerts: () => void;
  onCycleRecallCard: () => void;
  onSendTestAlert: () => Promise<void>;
  onDismissInAppAlert: () => void;
  onNavigate: (page: AppPageId, level?: StudyLevel) => void;
  onRecordShare?: () => void;
}

export function ExamAlertsPanel({
  activeLevel,
  countdown,
  todayCompleted,
  dailyGoal,
  prefs,
  permission,
  recallOffset,
  statusMessage,
  inAppAlertText,
  palette = 'midnight',
  onRequestPermission,
  onToggleEnabled,
  onChangeStudyTime,
  onToggleFormulaRecall,
  onToggleIcmaiExamAlerts,
  onCycleRecallCard,
  onSendTestAlert,
  onDismissInAppAlert,
  onNavigate,
  onRecordShare,
}: ExamAlertsPanelProps) {
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [copiedFormula, setCopiedFormula] = useState(false);
  const [showCardPreview, setShowCardPreview] = useState(true);
  const [cardShareStatus, setCardShareStatus] = useState<string | null>(null);
  const formulaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const briefCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const recallCard = useMemo(
    () => pickFormulaRecallCard(activeLevel, getLocalDateKey(), recallOffset),
    [activeLevel, recallOffset],
  );

  const milestoneAlerts = useMemo(
    () => buildExamMilestoneAlerts(countdown, activeLevel, todayCompleted, dailyGoal),
    [countdown, activeLevel, todayCompleted, dailyGoal],
  );

  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const appOrigin = useMemo(() => resolveShareBaseUrl(rawOrigin), [rawOrigin]);

  const formulaText = useMemo(
    () => buildWhatsAppFormulaText(recallCard, appOrigin),
    [recallCard, appOrigin],
  );

  const whatsappFormulaHref = useMemo(
    () => buildWhatsAppFormulaUrl(recallCard, appOrigin),
    [recallCard, appOrigin],
  );

  const briefText = useMemo(
    () => buildWhatsAppExamBriefText(countdown, dailyGoal, todayCompleted, activeLevel, appOrigin),
    [countdown, dailyGoal, todayCompleted, activeLevel, appOrigin],
  );

  const whatsappBriefHref = useMemo(
    () => buildWhatsAppExamBriefUrl(countdown, dailyGoal, todayCompleted, activeLevel, appOrigin),
    [countdown, dailyGoal, todayCompleted, activeLevel, appOrigin],
  );

  useEffect(() => {
    if (formulaCanvasRef.current) {
      renderFormulaCardToCanvas(formulaCanvasRef.current, recallCard, palette);
    }
  }, [recallCard, palette, showCardPreview]);

  useEffect(() => {
    if (briefCanvasRef.current) {
      renderExamBriefCardToCanvas(
        briefCanvasRef.current,
        { level: activeLevel, countdown, todayCompleted, dailyGoal },
        palette,
      );
    }
  }, [activeLevel, countdown, todayCompleted, dailyGoal, palette]);

  const handleCopyFormula = async () => {
    try {
      await navigator.clipboard.writeText(formulaText);
      setCopiedFormula(true);
      onRecordShare?.();
      window.setTimeout(() => setCopiedFormula(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShareFormulaWithCard = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const canvas = formulaCanvasRef.current;
    const filename = `cma-hustle-${recallCard.paperCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-formula-card.png`;
    if (!canvas) {
      onRecordShare?.();
      return;
    }
    if (canNativeShareImageFile()) {
      e.preventDefault();
      void shareRankCardNative(
        canvas,
        `CMA Hustle · ${recallCard.title}`,
        formulaText,
        appOrigin,
        filename,
      ).then(() => {
        onRecordShare?.();
        setCardShareStatus('Formula Card PNG + organized text shared to WhatsApp!');
      });
      return;
    }

    const ok = downloadRankCardPng(canvas, filename);
    onRecordShare?.();
    setCardShareStatus(
      ok
        ? 'Formula Card PNG downloaded + clean WhatsApp text opened! Drop the PNG into WhatsApp.'
        : 'Clean short Formula text opened in WhatsApp!',
    );
  };

  const handleShareBriefWithCard = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const canvas = briefCanvasRef.current;
    const filename = `cma-hustle-${activeLevel.toLowerCase()}-countdown-card.png`;
    if (!canvas) {
      onRecordShare?.();
      return;
    }
    if (canNativeShareImageFile()) {
      e.preventDefault();
      void shareRankCardNative(
        canvas,
        `CMA Hustle · ${activeLevel} Prep Card`,
        briefText,
        appOrigin,
        filename,
      ).then(() => {
        onRecordShare?.();
        setCardShareStatus('Countdown Card PNG + study status shared to WhatsApp!');
      });
      return;
    }

    const ok = downloadRankCardPng(canvas, filename);
    onRecordShare?.();
    setCardShareStatus(
      ok
        ? 'Countdown Card PNG downloaded + short status opened in WhatsApp!'
        : 'Short study status opened in WhatsApp!',
    );
  };

  const handleDownloadFormulaCard = () => {
    if (!formulaCanvasRef.current) return;
    const filename = `cma-hustle-${recallCard.paperCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-formula-card.png`;
    const ok = downloadRankCardPng(formulaCanvasRef.current, filename);
    if (ok) {
      onRecordShare?.();
      setCardShareStatus('Formula Card PNG downloaded — ready to share on WhatsApp!');
    }
  };

  const permissionLabel =
    permission === 'granted'
      ? 'Browser Push Ready'
      : permission === 'denied'
        ? 'Blocked in Browser (In-App Active)'
        : permission === 'unsupported'
          ? 'In-App & WhatsApp Alerts Ready'
          : 'Permission Not Requested';

  return (
    <div className="space-y-6">
      {inAppAlertText && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--studio-accent)]/45 bg-[var(--studio-accent-soft)]/55 p-4 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <BellRing className="w-5 h-5 text-[var(--studio-accent)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                Triggered Study Recall Alert
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--studio-ink)] break-words">
                {inAppAlertText}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissInAppAlert}
            aria-label="Dismiss triggered study alert"
            className="studio-focus p-1.5 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface)] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: PWA Push & Daily Study Reminder Settings */}
        <div className="lg:col-span-6 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--studio-rule)]">
            <div className="flex items-start gap-2.5">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] flex items-center justify-center shrink-0"
              >
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                  Push Exam Reminders &amp; Alerts
                </h3>
                <p className="mt-0.5 text-xs text-[var(--studio-muted)]">
                  {permissionLabel} · Schedule a daily study &amp; formula ping
                </p>
              </div>
            </div>

            {permission !== 'granted' && (
              <button
                type="button"
                onClick={() => void onRequestPermission()}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enable Alerts</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="daily-reminder-time"
                className="block text-xs font-semibold text-[var(--studio-muted)] mb-1.5"
              >
                Daily Study Ping Time
              </label>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
                <input
                  id="daily-reminder-time"
                  type="time"
                  value={prefs.studyTime}
                  onChange={(e) => onChangeStudyTime(e.target.value)}
                  className="studio-focus flex-1 min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-sm font-mono tabular-nums text-[var(--studio-ink)]"
                />
              </div>
            </div>

            <div className="flex flex-col justify-end">
              <button
                type="button"
                role="switch"
                aria-checked={prefs.enabled}
                onClick={onToggleEnabled}
                className={`studio-focus min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                  prefs.enabled
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]/60 text-[var(--studio-ink)]'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-bg)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                <span>Daily Reminder Schedule</span>
                <span className="font-mono font-bold text-[var(--studio-accent)]">
                  {prefs.enabled ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              role="checkbox"
              aria-checked={prefs.dailyFormulaRecall}
              onClick={onToggleFormulaRecall}
              className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
                  Daily 5-Minute Formula Recall Ping
                </p>
                <p className="text-xs text-[var(--studio-muted)] truncate">
                  Rotates high-yield {activeLevel} Costing, Tax, and Law cards daily
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                  prefs.dailyFormulaRecall
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-surface)]'
                }`}
              >
                {prefs.dailyFormulaRecall && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              role="checkbox"
              aria-checked={prefs.icmaiExamAlerts}
              onClick={onToggleIcmaiExamAlerts}
              className="studio-focus w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
                  ICMAI Exam Form, Admit Card &amp; Sprint Alerts
                </p>
                <p className="text-xs text-[var(--studio-muted)] truncate">
                  Countdown-linked sprint reminders for your selected exam attempt
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                  prefs.icmaiExamAlerts
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-surface)]'
                }`}
              >
                {prefs.icmaiExamAlerts && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>

          {statusMessage && (
            <p className="text-xs font-medium text-[var(--studio-accent)]">{statusMessage}</p>
          )}

          <div className="pt-3 border-t border-[var(--studio-rule)] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void onSendTestAlert()}
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--studio-ink)] text-[var(--studio-bg)] hover:opacity-90 text-xs font-semibold transition-opacity whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send Test Alert Now</span>
            </button>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>Join WhatsApp Alerts Channel</span>
              <ExternalLink className="w-3 h-3 text-[var(--studio-muted)]" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right: Today's 5-Minute Formula Recall + WhatsApp Quick Send */}
        <div className="lg:col-span-6 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[var(--studio-rule)]">
            <div>
              <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                5-Minute Formula Recall · {recallCard.level} · {recallCard.paperCode}
              </p>
              <h3 className="mt-1 font-heading text-lg font-bold text-[var(--studio-ink)]">
                {recallCard.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                setAnswerRevealed(false);
                onCycleRecallCard();
              }}
              aria-label="Load next 5-minute formula recall card"
              className="studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Next Formula</span>
            </button>
          </div>

          <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/65 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--studio-muted)]">
                {recallCard.subjectName} · {recallCard.category}
              </span>
              <button
                type="button"
                onClick={() => setAnswerRevealed((prev) => !prev)}
                className="studio-focus inline-flex items-center gap-1 text-xs font-semibold text-[var(--studio-accent)] hover:underline whitespace-nowrap"
              >
                {answerRevealed ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide Rule</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reveal Rule</span>
                  </>
                )}
              </button>
            </div>

            {answerRevealed ? (
              <div className="space-y-2">
                <p className="font-mono text-xs sm:text-sm font-bold text-[var(--studio-ink)] leading-relaxed">
                  {recallCard.formulaOrRule}
                </p>
                <ul className="space-y-1 text-xs text-[var(--studio-muted)]">
                  {recallCard.points.map((pt, i) => (
                    <li key={i}>• {pt}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[var(--studio-muted)] leading-relaxed">
                Try recalling the exact rule or formula for <strong>{recallCard.title}</strong> mentally before clicking <strong>Reveal Rule</strong>.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={whatsappFormulaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleShareFormulaWithCard}
              data-testid="whatsapp-formula-share-btn"
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send Card + Text on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleDownloadFormulaCard}
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
              <span>Save Card PNG</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyFormula()}
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
              <span>{copiedFormula ? 'Copied' : 'Copy Text'}</span>
            </button>

            <a
              href={whatsappBriefHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleShareBriefWithCard}
              data-testid="whatsapp-brief-share-btn"
              className="studio-focus inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              <span>Share Status Card</span>
            </a>
          </div>

          {cardShareStatus && (
            <p
              role="status"
              data-testid="formula-share-status"
              className="text-xs font-medium text-[var(--studio-accent)]"
            >
              {cardShareStatus}
            </p>
          )}

          {/* Shareable Formula PNG Card Preview */}
          <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--studio-ink)]">
                <ImageIcon className="w-3.5 h-3.5 text-[var(--studio-accent)]" aria-hidden="true" />
                <span>Shareable WhatsApp Card Preview</span>
              </span>
              <button
                type="button"
                onClick={() => setShowCardPreview((prev) => !prev)}
                className="studio-focus text-xs font-semibold text-[var(--studio-accent)] hover:underline"
              >
                {showCardPreview ? 'Hide Preview' : 'Show Preview'}
              </button>
            </div>

            {showCardPreview && (
              <div className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-3 items-center">
                <canvas
                  ref={formulaCanvasRef}
                  data-testid="formula-card-canvas"
                  className="w-[150px] h-[150px] rounded-xl border border-[var(--studio-rule)] shadow-xs shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-mono font-semibold text-[var(--studio-muted)]">
                    Organized Short Caption:
                  </p>
                  <pre className="text-[11px] font-sans text-[var(--studio-ink)]/85 whitespace-pre-wrap break-words leading-relaxed">
                    {formulaText}
                  </pre>
                </div>
              </div>
            )}

            {/* Offscreen canvas when collapsed + countdown brief canvas */}
            {!showCardPreview && (
              <canvas ref={formulaCanvasRef} className="hidden" aria-hidden="true" />
            )}
            <canvas ref={briefCanvasRef} className="hidden" aria-hidden="true" />
          </div>

          {/* Upcoming ICMAI Milestone Alerts */}
          {prefs.icmaiExamAlerts && (
            <div className="pt-3 border-t border-[var(--studio-rule)] space-y-2.5">
              <p className="text-xs font-mono font-semibold text-[var(--studio-muted)]">
                Active ICMAI Exam &amp; Prep Alerts
              </p>
              {milestoneAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[var(--studio-ink)]">
                      {alert.title}
                    </p>
                    <p className="text-xs text-[var(--studio-muted)] mt-0.5">{alert.summary}</p>
                  </div>
                  {alert.actionType === 'notices' ? (
                    <a
                      href={ICMAI_UPDATES_PORTAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="studio-focus inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-surface)] text-xs font-semibold text-[var(--studio-accent)] whitespace-nowrap shrink-0"
                    >
                      <span>{alert.actionLabel}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(alert.actionType === 'mock-test' ? 'mock-test' : 'cards', activeLevel)
                      }
                      className="studio-focus inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap shrink-0"
                    >
                      <span>{alert.actionLabel}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
