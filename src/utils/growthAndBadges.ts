import type { StudyLevel } from '../data/syllabus';

export const GROWTH_HUB_STORAGE_KEY = 'cma_hustle_growth_hub_v1';

export interface GrowthState {
  sharesCount: number;
  downloadsCount: number;
  invitedByCode: string | null;
  interestedPackIds: string[];
}

export interface GrowthBadgeMetrics {
  quizzesCompleted: number;
  bestScorePct: number;
  cardsRevised: number;
  sharesCount: number;
  downloadsCount: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  subtitle: string;
  targetLabel: string;
  unlocked: boolean;
  progressPct: number;
}

export interface StudyPackRoadmapItem {
  id: string;
  title: string;
  level: StudyLevel | 'Foundation & Intermediate';
  tagline: string;
  highlights: string[];
  accessType: 'share-unlock' | 'early-access';
}

export const EXEMPTION_PLAYBOOK_ITEMS: Array<{
  title: string;
  rule: string;
}> = [
  {
    title: '60+ Exemption Rule (Sec A + B Strategy)',
    rule: 'Aim for 85%+ accuracy in compulsory MCQs first (25–30 marks) so you only need 35/70 in descriptive working notes to lock a 60+ Exemption.',
  },
  {
    title: 'Step-Marking Insurance on Numericals',
    rule: 'Always write the governing formula (EOQ, WACC, Sec 115BAC slab, Overhead rate) before substituting figures—ICMAI awards full step marks even if final arithmetic shifts.',
  },
  {
    title: 'Direct Tax & GST Cut-Off Checklist',
    rule: 'Double-check Section 17(5) blocked credits, RCM triggers, and TDS thresholds 194C/194J/194H right before attempting tax case studies.',
  },
  {
    title: 'Last 90-Minute Attempt Order',
    rule: 'Never get stuck > 90 seconds on one MCQ. Mark for review, clear all known theory/formula MCQs in Round 1, then solve heavy calculations in Round 2.',
  },
];

export const PRO_STUDY_PACKS: StudyPackRoadmapItem[] = [
  {
    id: 'exemption-playbook',
    title: 'ICMAI 60+ Exemption Playbook & Exam-Day Checklist',
    level: 'Foundation & Intermediate',
    tagline: 'Share 1 Rank Card or complete 3 quizzes to unlock inside this app.',
    highlights: [
      'Paper-wise 60+ exemption scoring blueprint',
      'Negative-marking cutoff guide & time split',
      'Last-24-hour GST/Tax/Costing rapid checklist',
    ],
    accessType: 'share-unlock',
  },
  {
    id: 'pro-full-mocks',
    title: 'All-India 100-Mark Full Syllabus CBT Series',
    level: 'Intermediate',
    tagline: 'Upcoming curated Group 1 & Group 2 grand test series with detailed rank percentiles.',
    highlights: [
      '4 full 3-hour CBT papers per Group (Paper 5–12)',
      'Working-note PDF keys & Video explanation drops',
      'Early-access alerts on WhatsApp channel',
    ],
    accessType: 'early-access',
  },
  {
    id: 'pro-marathon-pack',
    title: 'Last-Day Scanner & Handwritten Formula Compendium',
    level: 'Foundation',
    tagline: 'All 4 Foundation papers condensed into crisp exam-morning revision sheets.',
    highlights: [
      'Indian Contract Act & Sale of Goods section grid',
      'Business Maths & Stats shortcut formula tables',
      'Instant printable PDF pack access alert',
    ],
    accessType: 'early-access',
  },
];

export function createDefaultGrowthState(): GrowthState {
  return {
    sharesCount: 0,
    downloadsCount: 0,
    invitedByCode: null,
    interestedPackIds: [],
  };
}

export function normalizeGrowthState(raw: unknown): GrowthState {
  const defaults = createDefaultGrowthState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const obj = raw as Partial<GrowthState>;
  const safeNum = (val: unknown) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;

  return {
    sharesCount: safeNum(obj.sharesCount),
    downloadsCount: safeNum(obj.downloadsCount),
    invitedByCode:
      typeof obj.invitedByCode === 'string' && /^CMA-[A-Z0-9]{3,12}$/.test(obj.invitedByCode.trim())
        ? obj.invitedByCode.trim()
        : null,
    interestedPackIds: Array.isArray(obj.interestedPackIds)
      ? Array.from(
          new Set(
            obj.interestedPackIds.filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0,
            ),
          ),
        )
      : [],
  };
}

export function deriveReferralCode(seedName: string): string {
  const clean = (seedName || 'CMA')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(3, 'X');

  let hash = 0;
  const source = seedName || 'CMAHUSTLE';
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 33 + source.charCodeAt(i)) >>> 0;
  }
  const suffix = String((hash % 900) + 100);
  return `CMA-${clean}${suffix}`;
}

export const CANONICAL_SHARE_ORIGIN = 'https://cmahustle.pages.dev';

export function resolveShareBaseUrl(rawOrigin?: string): string {
  const candidate = (rawOrigin || '').trim().replace(/\/+$/, '');
  if (!candidate) return CANONICAL_SHARE_ORIGIN;
  if (
    /localhost|127\.0\.0\.1|run\.app|webcontainer|stackblitz/i.test(candidate) ||
    candidate.length > 40
  ) {
    return CANONICAL_SHARE_ORIGIN;
  }
  return candidate;
}

export function parseIncomingReferralCode(search: string = '', hash: string = ''): string | null {
  const checkParams = (rawQuery: string): string | null => {
    const clean = rawQuery.startsWith('?') ? rawQuery.slice(1) : rawQuery;
    if (!clean) return null;
    const params = new URLSearchParams(clean);
    const candidate = (params.get('r') || params.get('ref') || '').trim().toUpperCase();
    return /^CMA-[A-Z0-9]{3,12}$/.test(candidate) ? candidate : null;
  };

  const fromSearch = checkParams(search);
  if (fromSearch) {
    return fromSearch;
  }
  const hashQueryIdx = hash.indexOf('?');
  if (hashQueryIdx >= 0) {
    return checkParams(hash.slice(hashQueryIdx + 1));
  }
  return null;
}

export function buildReferralInviteUrl(origin: string, code: string): string {
  const base = resolveShareBaseUrl(origin);
  return `${base}/?r=${encodeURIComponent(code)}`;
}

export function buildWhatsAppReferralText(
  inviteUrl: string,
  code: string,
  studentName: string,
  bestScorePct: number,
  level?: StudyLevel,
): string {
  const cleanUrl = inviteUrl.includes('run.app') || inviteUrl.includes('localhost')
    ? buildReferralInviteUrl(CANONICAL_SHARE_ORIGIN, code)
    : inviteUrl;
  const cleanName = (studentName || 'CMA Student').trim().slice(0, 32);
  const scoreLine =
    bestScorePct > 0
      ? `Best Score: *${bestScorePct}%*${bestScorePct >= 60 ? ' (Exemption Zone)' : ''}`
      : 'Prep Mode: *ICMAI Practice Streak*';

  return [
    `*CMA Hustle · Score Card*`,
    `Student: *${cleanName}*${level ? ` (${level})` : ''}`,
    scoreLine,
    `Squad Code: *${code}*`,
    '',
    `Free ICMAI MCQs & Mock Tests:`,
    cleanUrl,
  ].join('\n');
}

export function buildWhatsAppReferralUrl(
  inviteUrl: string,
  code: string,
  studentName: string,
  bestScorePct: number,
  level?: StudyLevel,
): string {
  const text = buildWhatsAppReferralText(inviteUrl, code, studentName, bestScorePct, level);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function isExemptionPlaybookUnlocked(
  growth: GrowthState,
  quizzesCompleted: number,
): boolean {
  return growth.sharesCount >= 1 || growth.downloadsCount >= 1 || quizzesCompleted >= 3;
}

export function evaluateGrowthBadges(metrics: GrowthBadgeMetrics): AchievementBadge[] {
  const clampPct = (val: number, goal: number) =>
    Math.min(100, Math.max(0, Math.round((val / Math.max(1, goal)) * 100)));

  return [
    {
      id: 'first-step',
      title: 'First Quiz Finisher',
      subtitle: 'Complete your first Practice Quiz or Mock Test',
      targetLabel: `${Math.min(1, metrics.quizzesCompleted)}/1 quiz`,
      unlocked: metrics.quizzesCompleted >= 1,
      progressPct: clampPct(metrics.quizzesCompleted, 1),
    },
    {
      id: 'exemption-contender',
      title: 'Exemption Contender (60%+)',
      subtitle: 'Score 60% or above in any CMA quiz or mock test',
      targetLabel: `${Math.min(60, metrics.bestScorePct)}%/60% best`,
      unlocked: metrics.bestScorePct >= 60,
      progressPct: clampPct(metrics.bestScorePct, 60),
    },
    {
      id: 'ranker-pace',
      title: 'All-India Ranker Pace (80%+)',
      subtitle: 'Hit 80%+ accuracy on a CMA assessment',
      targetLabel: `${Math.min(80, metrics.bestScorePct)}%/80% best`,
      unlocked: metrics.bestScorePct >= 80,
      progressPct: clampPct(metrics.bestScorePct, 80),
    },
    {
      id: 'formula-master',
      title: 'Formula Vault Builder',
      subtitle: 'Mark 5+ Formula & Law cards as revised',
      targetLabel: `${Math.min(5, metrics.cardsRevised)}/5 cards`,
      unlocked: metrics.cardsRevised >= 5,
      progressPct: clampPct(metrics.cardsRevised, 5),
    },
    {
      id: 'squad-captain',
      title: 'Squad Captain',
      subtitle: 'Download or share a Rank Card / Invite link',
      targetLabel: `${Math.min(1, metrics.sharesCount + metrics.downloadsCount)}/1 share`,
      unlocked: metrics.sharesCount + metrics.downloadsCount >= 1,
      progressPct: clampPct(metrics.sharesCount + metrics.downloadsCount, 1),
    },
    {
      id: 'campus-ambassador',
      title: 'Campus Ambassador',
      subtitle: 'Share your rank card or invite 3+ times with CMA peers',
      targetLabel: `${Math.min(3, metrics.sharesCount)}/3 shares`,
      unlocked: metrics.sharesCount >= 3,
      progressPct: clampPct(metrics.sharesCount, 3),
    },
  ];
}
