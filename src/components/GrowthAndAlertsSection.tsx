import React, { useState } from 'react';
import {
  Award,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  MessageCircle,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Unlock,
} from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import {
  buildReferralInviteUrl,
  buildWhatsAppReferralUrl,
  EXEMPTION_PLAYBOOK_ITEMS,
  PRO_STUDY_PACKS,
  resolveShareBaseUrl,
  type AchievementBadge,
  type GrowthState,
} from '../utils/growthAndBadges';
import type { AppPageId } from '../utils/routes';
import type { CountdownBreakdown } from '../utils/studyPlanner';
import type {
  BrowserNotificationSupportState,
  StudyReminderPrefs,
} from '../utils/studyReminders';
import type { ThemePaletteId } from '../utils/themes';
import { ExamAlertsPanel } from './ExamAlertsPanel';
import { RankCardStudioModal, type RankCardInitialData } from './RankCardStudioModal';
import { WHATSAPP_URL } from './SocialLinks';

interface GrowthAndAlertsSectionProps {
  activeLevel: StudyLevel;
  studentName: string;
  bestScorePct: number;
  quizzesCompleted: number;
  rankLabel: string;
  palette: ThemePaletteId;
  growth: GrowthState;
  referralCode: string;
  badges: AchievementBadge[];
  exemptionUnlocked: boolean;
  countdown: CountdownBreakdown;
  todayCompleted: number;
  dailyGoal: number;
  reminderPrefs: StudyReminderPrefs;
  notificationPermission: BrowserNotificationSupportState;
  recallOffset: number;
  reminderStatusMessage: string | null;
  inAppAlertText: string | null;
  onRequestNotificationPermission: () => Promise<void>;
  onToggleReminderEnabled: () => void;
  onChangeStudyTime: (time: string) => void;
  onToggleFormulaRecall: () => void;
  onToggleIcmaiExamAlerts: () => void;
  onCycleRecallCard: () => void;
  onSendTestAlert: () => Promise<void>;
  onDismissInAppAlert: () => void;
  onRecordShare: () => void;
  onRecordDownload: () => void;
  onToggleInterestedPack: (packId: string) => void;
  onNavigate: (page: AppPageId, level?: StudyLevel) => void;
}

export function GrowthAndAlertsSection({
  activeLevel,
  studentName,
  bestScorePct,
  quizzesCompleted,
  rankLabel,
  palette,
  growth,
  referralCode,
  badges,
  exemptionUnlocked,
  countdown,
  todayCompleted,
  dailyGoal,
  reminderPrefs,
  notificationPermission,
  recallOffset,
  reminderStatusMessage,
  inAppAlertText,
  onRequestNotificationPermission,
  onToggleReminderEnabled,
  onChangeStudyTime,
  onToggleFormulaRecall,
  onToggleIcmaiExamAlerts,
  onCycleRecallCard,
  onSendTestAlert,
  onDismissInAppAlert,
  onRecordShare,
  onRecordDownload,
  onToggleInterestedPack,
  onNavigate,
}: GrowthAndAlertsSectionProps) {
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const rawOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const origin = resolveShareBaseUrl(rawOrigin);

  const inviteUrl = buildReferralInviteUrl(origin, referralCode);
  const whatsappInviteHref = buildWhatsAppReferralUrl(
    inviteUrl,
    referralCode,
    studentName,
    bestScorePct,
    activeLevel,
  );

  const initialCardData: RankCardInitialData = {
    studentName,
    level: activeLevel,
    headlineTitle:
      quizzesCompleted > 0
        ? `ICMAI ${activeLevel} Practice Streak (${quizzesCompleted} quizzes)`
        : `ICMAI ${activeLevel} Exam Preparation`,
    scorePct: bestScorePct > 0 ? bestScorePct : 60,
    scoreDetail:
      quizzesCompleted > 0
        ? `${quizzesCompleted} quizzes · Best ${bestScorePct}%`
        : 'Ready for First Mock',
    rankLabel,
    badgesLabel: `${unlockedCount}/${badges.length} Badges`,
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      onRecordShare();
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section
      aria-labelledby="growth-alerts-heading"
      className="py-8 sm:py-10 border-b border-[var(--studio-rule)] space-y-8"
    >
      {/* Header Hero */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              Exam Alerts · Shareable Rank Cards · Referral Badges
            </p>
            <h1
              id="growth-alerts-heading"
              className="mt-1 font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--studio-ink)]"
            >
              Revision Alerts, Rank Cards &amp; Squad Growth
            </h1>
            <p className="mt-1.5 text-sm text-[var(--studio-muted)] max-w-2xl">
              Turn on daily 5-minute formula reminders, send WhatsApp study alerts, generate downloadable Instagram/WhatsApp Rank Cards, and unlock the 60+ Exemption Playbook.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCardModalOpen(true)}
              className="studio-focus inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Create Rank Card</span>
            </button>

            <a
              href={whatsappInviteHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onRecordShare}
              className="studio-focus inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-sm font-semibold text-[var(--studio-ink)] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-emerald-500" aria-hidden="true" />
              <span>Invite Squad</span>
            </a>
          </div>
        </div>

        {growth.invitedByCode && (
          <div className="mt-4 pt-4 border-t border-[var(--studio-rule)] flex items-center gap-2 text-xs text-[var(--studio-accent)] font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Joined via study squad code {growth.invitedByCode} — share 1 card or solve 3 quizzes to unlock the Bonus Exemption Playbook below.
            </span>
          </div>
        )}
      </div>

      {/* Feature #7: Push Exam Reminders & WhatsApp Formula Recall */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold text-[var(--studio-ink)]">
            WhatsApp &amp; Push Exam Reminders
          </h2>
        </div>

        <ExamAlertsPanel
          activeLevel={activeLevel}
          countdown={countdown}
          todayCompleted={todayCompleted}
          dailyGoal={dailyGoal}
          prefs={reminderPrefs}
          permission={notificationPermission}
          recallOffset={recallOffset}
          statusMessage={reminderStatusMessage}
          inAppAlertText={inAppAlertText}
          palette={palette}
          onRequestPermission={onRequestNotificationPermission}
          onToggleEnabled={onToggleReminderEnabled}
          onChangeStudyTime={onChangeStudyTime}
          onToggleFormulaRecall={onToggleFormulaRecall}
          onToggleIcmaiExamAlerts={onToggleIcmaiExamAlerts}
          onCycleRecallCard={onCycleRecallCard}
          onSendTestAlert={onSendTestAlert}
          onDismissInAppAlert={onDismissInAppAlert}
          onNavigate={onNavigate}
          onRecordShare={onRecordShare}
        />
      </div>

      {/* Feature #8A: Referral Link & Milestone Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--studio-rule)]">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Your Referral Squad Code
              </h2>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-[var(--studio-accent)]">
              {growth.sharesCount} Shares · {growth.downloadsCount} Cards
            </span>
          </div>

          <div className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/60 p-4 space-y-2">
            <p className="text-xs text-[var(--studio-muted)]">Personal Invite Code</p>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-bold text-[var(--studio-ink)] tracking-wide">
                {referralCode}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="studio-focus inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--studio-ink)] text-[var(--studio-bg)] text-xs font-semibold whitespace-nowrap"
              >
                {copiedInvite ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedInvite ? 'Copied Link' : 'Copy Link'}</span>
              </button>
            </div>
            <p className="text-[11px] font-mono text-[var(--studio-muted)] truncate">{inviteUrl}</p>
          </div>

          <p className="text-xs text-[var(--studio-muted)] leading-relaxed">
            Share your Rank Card or Squad Link in WhatsApp study groups to unlock <strong>Squad Captain</strong>, <strong>Campus Ambassador</strong>, and the <strong>60+ Exemption Playbook</strong>.
          </p>

          <button
            type="button"
            onClick={() => setCardModalOpen(true)}
            className="studio-focus w-full min-h-[42px] px-4 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--studio-ink)] transition-colors"
          >
            Customize &amp; Download PNG Rank Card
          </button>
        </div>

        {/* Badges Grid */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--studio-rule)]">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[var(--studio-accent)]" aria-hidden="true" />
              <h2 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Milestone &amp; Referral Badges
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--studio-accent)]">
              {unlockedCount}/{badges.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 transition-colors ${
                  badge.unlocked
                    ? 'border-[var(--studio-accent)]/50 bg-[var(--studio-accent-soft)]/35'
                    : 'border-[var(--studio-rule)] bg-[var(--studio-bg)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--studio-ink)]">{badge.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--studio-muted)]">{badge.subtitle}</p>
                  </div>
                  {badge.unlocked ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[var(--studio-accent)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock className="w-4 h-4 text-[var(--studio-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[var(--studio-muted)]">
                  <span>{badge.unlocked ? 'Unlocked' : 'In Progress'}</span>
                  <span>{badge.targetLabel}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-300"
                    style={{ width: `${badge.progressPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature #8B: Unlockable Exemption Playbook & Upcoming Pro Study Packs */}
      <div className="rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--studio-rule)]">
          <div>
            <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
              Bonus Vault &amp; Upcoming Test Series
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-[var(--studio-ink)]">
              60+ Exemption Playbook &amp; Pro Series Packs
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--studio-ink)]">
            {exemptionUnlocked ? (
              <>
                <Unlock className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                <span>Playbook Unlocked</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-[var(--studio-muted)]" aria-hidden="true" />
                <span>Share 1 Card or Complete 3 Quizzes to Unlock</span>
              </>
            )}
          </span>
        </div>

        {/* Unlocked / Locked Playbook Content */}
        {exemptionUnlocked ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {EXEMPTION_PLAYBOOK_ITEMS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)]/30 p-4"
              >
                <p className="text-sm font-bold text-[var(--studio-ink)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" aria-hidden="true" />
                  <span>{item.title}</span>
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--studio-muted)] leading-relaxed">
                  {item.rule}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--studio-rule)] bg-[var(--studio-surface-subtle)]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--studio-ink)]">
                Unlock the ICMAI 60+ Exemption Playbook for Free
              </p>
              <p className="mt-1 text-xs text-[var(--studio-muted)]">
                Download/share 1 Rank Card or complete 3 quizzes to reveal step-marking &amp; last-90-minute exam strategies right here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCardModalOpen(true)}
              className="studio-focus min-h-[40px] px-4 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Generate Rank Card to Unlock
            </button>
          </div>
        )}

        {/* Upcoming Pro Series Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {PRO_STUDY_PACKS.map((pack) => {
            const isWaitlisted = growth.interestedPackIds.includes(pack.id);
            const isPlaybook = pack.accessType === 'share-unlock';
            return (
              <div
                key={pack.id}
                className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                    {pack.level}
                  </p>
                  <h3 className="mt-1 font-heading text-base font-bold text-[var(--studio-ink)]">
                    {pack.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--studio-muted)]">{pack.tagline}</p>
                  <ul className="mt-3 space-y-1 text-xs text-[var(--studio-ink)]">
                    {pack.highlights.map((hl) => (
                      <li key={hl}>• {hl}</li>
                    ))}
                  </ul>
                </div>

                {isPlaybook ? (
                  <button
                    type="button"
                    onClick={() => (exemptionUnlocked ? onNavigate('mock-test') : setCardModalOpen(true))}
                    className="studio-focus min-h-[38px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)]"
                  >
                    {exemptionUnlocked ? 'Apply Strategy in Mock Test' : 'Unlock via Rank Card'}
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={isWaitlisted}
                      onClick={() => onToggleInterestedPack(pack.id)}
                      className={`studio-focus flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        isWaitlisted
                          ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-ink)]'
                          : 'border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                      }`}
                    >
                      {isWaitlisted ? 'Notify Enabled ✓' : 'Notify Me on Drop'}
                    </button>
                    <a
                      href={WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="studio-focus min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-muted)] hover:text-[var(--studio-ink)] inline-flex items-center"
                    >
                      WhatsApp
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <RankCardStudioModal
        open={cardModalOpen}
        initialData={initialCardData}
        referralCode={referralCode}
        palette={palette}
        onClose={() => setCardModalOpen(false)}
        onRecordDownload={onRecordDownload}
        onRecordShare={onRecordShare}
      />
    </section>
  );
}
