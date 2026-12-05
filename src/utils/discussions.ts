import { SYLLABUS_SUBJECTS, getSubjectById, type StudyLevel } from '../data/syllabus';

export const DOUBT_TITLE_MIN_LENGTH = 8;
export const DOUBT_TITLE_MAX_LENGTH = 140;
export const DOUBT_BODY_MIN_LENGTH = 12;
export const DOUBT_BODY_MAX_LENGTH = 1200;
export const DOUBT_REPLY_MIN_LENGTH = 4;
export const DOUBT_REPLY_MAX_LENGTH = 800;
export const DOUBT_AUTHOR_MIN_LENGTH = 2;
export const DOUBT_AUTHOR_MAX_LENGTH = 60;

export type DiscussionSort = 'newest' | 'unanswered' | 'helpful';

export interface DoubtReplyRecord {
  id: string;
  postId: string;
  uid: string;
  authorName: string;
  body: string;
  helpfulCount: number;
  createdAtMs: number;
}

export interface DoubtPostRecord {
  id: string;
  uid: string;
  authorName: string;
  level: StudyLevel;
  subjectId: string;
  paper: string;
  topic: string;
  title: string;
  body: string;
  resolved: boolean;
  helpfulCount: number;
  replyCount: number;
  createdAtMs: number;
  updatedAtMs: number;
  replies: DoubtReplyRecord[];
}

export type ModerationAction = 'clean' | 'cleaned' | 'deleted';

export interface ModerationAnalysis {
  action: ModerationAction;
  hasPromotion: boolean;
  cleanText: string;
  removedItems: string[];
  reasons: string[];
}

export const MODERATION_POLICY_SUMMARY =
  'Only ICMAI CMA syllabus doubts and helpful peer explanations are allowed. Website links, YouTube/Telegram/WhatsApp invites, phone numbers, coupon/referral codes, and course promotions are automatically deleted.';

const URL_PROTOCOL_REGEX =
  /\b(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>()]+/gi;

const MESSAGING_INVITE_REGEX =
  /\b(?:t\.me|telegram\.me|telegram\.dog|wa\.me|chat\.whatsapp\.com|discord\.gg|bit\.ly|tinyurl\.com|rb\.gy|cutt\.ly|youtu\.be|youtube\.com|instagram\.com|instagr\.am|facebook\.com|fb\.com|linkedin\.com|drive\.google\.com|docs\.google\.com|forms\.gle)(?:\/[^\s<>()]*)?/gi;

const BARE_DOMAIN_REGEX =
  /(?<![\w.])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|in|org|net|co|io|me|ly|app|dev|xyz|info|biz|site|online|store|shop|club|live)(?:\.[a-z]{2})?(?:\/[^\s<>()]*)?)(?![\w.])/gi;

const PHONE_CONTACT_REGEX =
  /(?:(?:\+?91[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}|\+\d{1,3}[\s.-]?\d{6,12})/g;

const HANDLE_PROMO_REGEX =
  /(?:telegram|insta|instagram|whatsapp|dm|ping|contact|reach|follow|channel|group)\s*(?:id|me|on|at|:|-)?\s*@[a-z0-9._]{3,}/gi;

const PROMO_PHRASE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Channel / group invite',
    regex: /\b(?:join\s+(?:my|our|this|free)?\s*(?:telegram|whatsapp|wa|tg|channel|group|community)|subscribe\s+(?:to\s+)?(?:my|our)\s*(?:channel|youtube)|link\s+in\s+(?:bio|description)|check\s+(?:my\s+)?bio)\b/gi,
  },
  {
    label: 'Paid course / notes promotion',
    regex: /\b(?:buy\s+(?:course|classes|notes|batch|lectures|test\s*series)|paid\s+(?:batch|notes|classes|pdf|group)|enroll\s+now|register\s+now|limited\s+seat|combo\s+offer|hurry\s+up\s+offer|dm\s+for\s+(?:pdf|notes|classes|batch|price)|contact\s+(?:us|me)\s+for\s+(?:notes|classes|batch))\b/gi,
  },
  {
    label: 'Coupon / referral code spam',
    regex: /\b(?:use\s+(?:my\s+)?(?:coupon|promo|referral)\s*(?:code)?|referral\s+code\s*[:\-]?\s*[a-z0-9_-]{3,}|promo\s*code\s*[:\-]?\s*[a-z0-9_-]{3,}|coupon\s*code\s*[:\-]?\s*[a-z0-9_-]{3,}|flat\s+\d{1,2}%\s+off|free\s+giveaway)\b/gi,
  },
];

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function analyzeDiscussionModeration(
  rawText: string,
  minMeaningfulChars = 10,
): ModerationAnalysis {
  const source = typeof rawText === 'string' ? rawText.trim() : '';
  if (!source) {
    return {
      action: 'clean',
      hasPromotion: false,
      cleanText: '',
      removedItems: [],
      reasons: [],
    };
  }

  const removedItems: string[] = [];
  const reasons: string[] = [];
  let working = source;

  const collectAndStrip = (regex: RegExp, reasonLabel: string) => {
    const matches = working.match(regex);
    if (matches && matches.length > 0) {
      reasons.push(reasonLabel);
      matches.forEach((m) => removedItems.push(m));
      working = working.replace(regex, ' ');
    }
  };

  collectAndStrip(URL_PROTOCOL_REGEX, 'External website link');
  collectAndStrip(MESSAGING_INVITE_REGEX, 'Telegram / WhatsApp / Social invite');
  collectAndStrip(BARE_DOMAIN_REGEX, 'Website domain link');
  collectAndStrip(PHONE_CONTACT_REGEX, 'Phone / WhatsApp number');
  collectAndStrip(HANDLE_PROMO_REGEX, 'Social media handle promotion');

  let hasExplicitPromoPhrase = false;
  for (const rule of PROMO_PHRASE_PATTERNS) {
    const matches = working.match(rule.regex);
    if (matches && matches.length > 0) {
      hasExplicitPromoPhrase = true;
      reasons.push(rule.label);
      matches.forEach((m) => removedItems.push(m));
      working = working.replace(rule.regex, ' ');
    }
  }

  const cleanText = normalizeWhitespace(
    working
      .replace(/\b(?:visit|check|open|click|link|website|site|whatsapp|telegram)\s*[:\-–]*\s*(?=$|[.!?\n])/gi, ' ')
      .replace(/^[,.\-:;|\s]+|[,.\-:;|\s]+$/g, ''),
  );

  const dedupedReasons = dedupeStrings(reasons);
  const dedupedRemoved = dedupeStrings(removedItems);

  if (dedupedRemoved.length === 0) {
    return {
      action: 'clean',
      hasPromotion: false,
      cleanText: source,
      removedItems: [],
      reasons: [],
    };
  }

  const alphanumericLeft = cleanText.replace(/[^a-zA-Z0-9\u0900-\u097F]/g, '').length;
  const shouldDeleteEntirely =
    alphanumericLeft < minMeaningfulChars ||
    (hasExplicitPromoPhrase && alphanumericLeft < 24);

  return {
    action: shouldDeleteEntirely ? 'deleted' : 'cleaned',
    hasPromotion: true,
    cleanText: shouldDeleteEntirely ? '' : cleanText,
    removedItems: dedupedRemoved,
    reasons: dedupedReasons,
  };
}

export function containsPromotionalContent(rawText: string): boolean {
  return analyzeDiscussionModeration(rawText, 1).hasPromotion;
}

export function moderateDoubtSubmission(input: {
  authorName: string;
  level: StudyLevel;
  subjectId: string;
  topic: string;
  title: string;
  body: string;
}):
  | {
      status: 'approved';
      autoCleaned: boolean;
      removedCount: number;
      notice: string | null;
      data: {
        authorName: string;
        level: StudyLevel;
        subjectId: string;
        paper: string;
        topic: string;
        title: string;
        body: string;
      };
    }
  | {
      status: 'deleted';
      reason: string;
      removedItems: string[];
    } {
  const authorAnalysis = analyzeDiscussionModeration(input.authorName, DOUBT_AUTHOR_MIN_LENGTH);
  if (authorAnalysis.action === 'deleted') {
    return {
      status: 'deleted',
      reason: 'Promotional link or spam detected in display name — post automatically deleted.',
      removedItems: authorAnalysis.removedItems,
    };
  }
  const cleanAuthor = authorAnalysis.cleanText.replace(/\s+/g, ' ').trim();
  if (cleanAuthor.length < DOUBT_AUTHOR_MIN_LENGTH || cleanAuthor.length > DOUBT_AUTHOR_MAX_LENGTH) {
    return {
      status: 'deleted',
      reason: `Please enter a valid student name (${DOUBT_AUTHOR_MIN_LENGTH}-${DOUBT_AUTHOR_MAX_LENGTH} characters).`,
      removedItems: authorAnalysis.removedItems,
    };
  }

  const titleAnalysis = analyzeDiscussionModeration(input.title, DOUBT_TITLE_MIN_LENGTH);
  const bodyAnalysis = analyzeDiscussionModeration(input.body, DOUBT_BODY_MIN_LENGTH);
  const topicAnalysis = analyzeDiscussionModeration(input.topic || 'General', 2);

  const combinedRemoved = dedupeStrings([
    ...authorAnalysis.removedItems,
    ...topicAnalysis.removedItems,
    ...titleAnalysis.removedItems,
    ...bodyAnalysis.removedItems,
  ]);
  const combinedReasons = dedupeStrings([
    ...authorAnalysis.reasons,
    ...topicAnalysis.reasons,
    ...titleAnalysis.reasons,
    ...bodyAnalysis.reasons,
  ]);

  if (
    titleAnalysis.action === 'deleted' ||
    bodyAnalysis.action === 'deleted' ||
    (combinedReasons.some((r) => /course|coupon|referral|invite/i.test(r)) &&
      bodyAnalysis.cleanText.length < 28)
  ) {
    return {
      status: 'deleted',
      reason: `Auto-deleted promotional content (${combinedReasons.join(', ') || 'Spam link'}). Only ICMAI CMA syllabus doubts are allowed in Discussion.`,
      removedItems: combinedRemoved,
    };
  }

  const cleanTitle = titleAnalysis.cleanText.slice(0, DOUBT_TITLE_MAX_LENGTH);
  const cleanBody = bodyAnalysis.cleanText.slice(0, DOUBT_BODY_MAX_LENGTH);
  const cleanTopic = (topicAnalysis.cleanText || 'General Doubt').slice(0, 80);

  if (cleanTitle.length < DOUBT_TITLE_MIN_LENGTH) {
    return {
      status: 'deleted',
      reason:
        combinedRemoved.length > 0
          ? 'Auto-deleted: after removing promotional text, no valid CMA doubt title remained.'
          : `Doubt headline must be at least ${DOUBT_TITLE_MIN_LENGTH} characters long.`,
      removedItems: combinedRemoved,
    };
  }

  if (cleanBody.length < DOUBT_BODY_MIN_LENGTH) {
    return {
      status: 'deleted',
      reason:
        combinedRemoved.length > 0
          ? 'Auto-deleted: after removing links/promotions, no valid CMA doubt explanation remained.'
          : `Please explain your CMA doubt in at least ${DOUBT_BODY_MIN_LENGTH} characters.`,
      removedItems: combinedRemoved,
    };
  }

  const subject = getSubjectById(input.subjectId);
  const resolvedSubject =
    subject && subject.level === input.level
      ? subject
      : SYLLABUS_SUBJECTS.find((s) => s.level === input.level) ?? SYLLABUS_SUBJECTS[0];

  const autoCleaned = combinedRemoved.length > 0;
  return {
    status: 'approved',
    autoCleaned,
    removedCount: combinedRemoved.length,
    notice: autoCleaned
      ? `Promotional item (${combinedReasons.join(', ')}) was automatically deleted — only your clean CMA doubt was posted.`
      : null,
    data: {
      authorName: cleanAuthor,
      level: resolvedSubject.level,
      subjectId: resolvedSubject.id,
      paper: `${resolvedSubject.code}: ${resolvedSubject.title}`,
      topic: cleanTopic,
      title: cleanTitle,
      body: cleanBody,
    },
  };
}

export function moderateReplySubmission(input: {
  authorName: string;
  body: string;
}):
  | {
      status: 'approved';
      autoCleaned: boolean;
      removedCount: number;
      notice: string | null;
      data: {
        authorName: string;
        body: string;
      };
    }
  | {
      status: 'deleted';
      reason: string;
      removedItems: string[];
    } {
  const authorAnalysis = analyzeDiscussionModeration(input.authorName, DOUBT_AUTHOR_MIN_LENGTH);
  if (authorAnalysis.action === 'deleted') {
    return {
      status: 'deleted',
      reason: 'Promotional link or spam detected in display name — reply automatically deleted.',
      removedItems: authorAnalysis.removedItems,
    };
  }

  const cleanAuthor = authorAnalysis.cleanText.replace(/\s+/g, ' ').trim();
  if (cleanAuthor.length < DOUBT_AUTHOR_MIN_LENGTH || cleanAuthor.length > DOUBT_AUTHOR_MAX_LENGTH) {
    return {
      status: 'deleted',
      reason: `Please enter your name (${DOUBT_AUTHOR_MIN_LENGTH}-${DOUBT_AUTHOR_MAX_LENGTH} characters) before replying.`,
      removedItems: authorAnalysis.removedItems,
    };
  }

  const bodyAnalysis = analyzeDiscussionModeration(input.body, DOUBT_REPLY_MIN_LENGTH);
  const removed = dedupeStrings([...authorAnalysis.removedItems, ...bodyAnalysis.removedItems]);
  const reasons = dedupeStrings([...authorAnalysis.reasons, ...bodyAnalysis.reasons]);

  if (
    bodyAnalysis.action === 'deleted' ||
    (reasons.some((r) => /course|coupon|referral|invite/i.test(r)) &&
      bodyAnalysis.cleanText.length < 24)
  ) {
    return {
      status: 'deleted',
      reason: `Auto-deleted promotional reply (${reasons.join(', ') || 'Spam link'}). Share only conceptual CMA explanations.`,
      removedItems: removed,
    };
  }

  const cleanBody = bodyAnalysis.cleanText.slice(0, DOUBT_REPLY_MAX_LENGTH);
  if (cleanBody.length < DOUBT_REPLY_MIN_LENGTH) {
    return {
      status: 'deleted',
      reason:
        removed.length > 0
          ? 'Auto-deleted: after removing promotional link/contact, no helpful reply remained.'
          : `Reply must be at least ${DOUBT_REPLY_MIN_LENGTH} characters long.`,
      removedItems: removed,
    };
  }

  const autoCleaned = removed.length > 0;
  return {
    status: 'approved',
    autoCleaned,
    removedCount: removed.length,
    notice: autoCleaned
      ? `Promotional item (${reasons.join(', ')}) was automatically removed — only your explanation was posted.`
      : null,
    data: {
      authorName: cleanAuthor,
      body: cleanBody,
    },
  };
}

export function purgePromotionalRecords(posts: DoubtPostRecord[]): {
  cleanPosts: DoubtPostRecord[];
  flaggedPostIds: string[];
  flaggedReplyRefs: Array<{ postId: string; replyId: string }>;
  removedTotal: number;
} {
  const cleanPosts: DoubtPostRecord[] = [];
  const flaggedPostIds: string[] = [];
  const flaggedReplyRefs: Array<{ postId: string; replyId: string }> = [];

  for (const post of posts) {
    const postPromo =
      containsPromotionalContent(post.authorName) ||
      containsPromotionalContent(post.topic) ||
      containsPromotionalContent(post.title) ||
      containsPromotionalContent(post.body);

    if (postPromo) {
      flaggedPostIds.push(post.id);
      continue;
    }

    const cleanReplies: DoubtReplyRecord[] = [];
    for (const reply of post.replies ?? []) {
      const replyPromo =
        containsPromotionalContent(reply.authorName) ||
        containsPromotionalContent(reply.body);
      if (replyPromo) {
        flaggedReplyRefs.push({ postId: post.id, replyId: reply.id });
        continue;
      }
      cleanReplies.push(reply);
    }

    cleanPosts.push({
      ...post,
      replies: cleanReplies,
      replyCount: cleanReplies.length,
    });
  }

  return {
    cleanPosts,
    flaggedPostIds,
    flaggedReplyRefs,
    removedTotal: flaggedPostIds.length + flaggedReplyRefs.length,
  };
}

export function filterAndSortDiscussions(
  posts: DoubtPostRecord[],
  options: {
    level: 'All' | StudyLevel;
    subjectId: 'all' | string;
    search: string;
    sort: DiscussionSort;
  },
): DoubtPostRecord[] {
  const needle = options.search.trim().toLowerCase();

  const filtered = posts.filter((post) => {
    if (options.level !== 'All' && post.level !== options.level) {
      return false;
    }
    if (options.subjectId !== 'all' && post.subjectId !== options.subjectId) {
      return false;
    }
    if (options.sort === 'unanswered' && (post.replyCount > 0 || post.resolved)) {
      return false;
    }
    if (!needle) return true;
    const haystack = [
      post.title,
      post.body,
      post.topic,
      post.paper,
      post.authorName,
      ...post.replies.map((r) => r.body),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === 'helpful') {
      if (b.helpfulCount !== a.helpfulCount) return b.helpfulCount - a.helpfulCount;
      return b.createdAtMs - a.createdAtMs;
    }
    if (options.sort === 'unanswered') {
      return b.createdAtMs - a.createdAtMs;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

export const INITIAL_SEED_DOUBTS: DoubtPostRecord[] = [
  {
    id: 'seed_doubt_gst_17_5',
    uid: 'seed_cma_aarav',
    authorName: 'Aarav Mehta',
    level: 'Intermediate',
    subjectId: 'paper-7',
    paper: 'Paper 7: Direct & Indirect Taxation',
    topic: 'GST · Sec 17(5) Blocked Credit',
    title: 'Is ITC allowed on motor vehicles used for transporting goods inside factory?',
    body: 'Under Sec 17(5)(a), credit on motor vehicles for transportation of persons (seating <= 13) is blocked, unless used for further supply, training, or passenger transport. What about goods transport vehicles like a pickup truck bought by a manufacturing unit?',
    resolved: true,
    helpfulCount: 14,
    replyCount: 1,
    createdAtMs: Date.UTC(2026, 10, 26, 9, 15),
    updatedAtMs: Date.UTC(2026, 10, 26, 11, 20),
    replies: [
      {
        id: 'seed_reply_gst_1',
        postId: 'seed_doubt_gst_17_5',
        uid: 'seed_cma_nisha',
        authorName: 'Nisha Bansal',
        body: 'Yes! Sec 17(5)(a) specifically restricts motor vehicles for transportation of PERSONS with approved seating capacity <= 13. Goods transport vehicles (trucks, tempos, delivery vans) are NOT blocked, so full ITC is eligible if used in the course or furtherance of taxable business.',
        helpfulCount: 11,
        createdAtMs: Date.UTC(2026, 10, 26, 11, 20),
      },
    ],
  },
  {
    id: 'seed_doubt_cost_eoq',
    uid: 'seed_cma_diya',
    authorName: 'Diya Nair',
    level: 'Intermediate',
    subjectId: 'paper-8',
    paper: 'Paper 8: Cost Accounting',
    topic: 'Material Cost · EOQ Model',
    title: 'Should fixed warehouse rent be included in carrying cost per unit for EOQ?',
    body: 'In a Paper 8 PYQ, total warehouse rent is given as Rs. 60,000 fixed per annum along with insurance of Rs. 4 per unit and 12% interest on average inventory. Should we divide Rs. 60,000 by annual demand and add it to C?',
    resolved: true,
    helpfulCount: 19,
    replyCount: 1,
    createdAtMs: Date.UTC(2026, 10, 25, 16, 40),
    updatedAtMs: Date.UTC(2026, 10, 25, 18, 5),
    replies: [
      {
        id: 'seed_reply_cost_1',
        postId: 'seed_doubt_cost_eoq',
        uid: 'seed_cma_kabir',
        authorName: 'Kabir Joshi',
        body: 'Do NOT include strictly fixed rent in EOQ carrying cost C. Carrying cost in EOQ must be incremental/variable per unit per annum (like opportunity interest, insurance, obsolescence, or variable storage per pallet). Fixed rent stays same regardless of order size Q.',
        helpfulCount: 15,
        createdAtMs: Date.UTC(2026, 10, 25, 18, 5),
      },
    ],
  },
  {
    id: 'seed_doubt_fnd_contract',
    uid: 'seed_cma_sahil',
    authorName: 'Sahil Kulkarni',
    level: 'Foundation',
    subjectId: 'paper-1',
    paper: 'Paper 1: Laws & Ethics',
    topic: 'Indian Contract Act · Sec 10 & 25',
    title: 'Difference between Void Agreement (Sec 2(g)) and Voidable Contract (Sec 2(i)) in MCQs?',
    body: 'Sometimes MCQs confuse agreements without consideration and agreements caused by coercion. Can someone share a crisp thumb rule for ICMAI Foundation Paper 1?',
    resolved: false,
    helpfulCount: 9,
    replyCount: 0,
    createdAtMs: Date.UTC(2026, 10, 27, 7, 10),
    updatedAtMs: Date.UTC(2026, 10, 27, 7, 10),
    replies: [],
  },
];

export function mergeDoubtsWithSeed(
  livePosts: DoubtPostRecord[],
): DoubtPostRecord[] {
  const seen = new Set<string>();
  const combined: DoubtPostRecord[] = [];
  for (const post of [...livePosts, ...INITIAL_SEED_DOUBTS]) {
    if (!seen.has(post.id)) {
      seen.add(post.id);
      combined.push(post);
    }
  }
  return combined.sort((a, b) => b.createdAtMs - a.createdAtMs);
}
