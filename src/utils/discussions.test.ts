import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeDiscussionModeration,
  containsPromotionalContent,
  filterAndSortDiscussions,
  INITIAL_SEED_DOUBTS,
  moderateDoubtSubmission,
  moderateReplySubmission,
  purgePromotionalRecords,
  type DoubtPostRecord,
} from './discussions';

test('detects and strips URLs, Telegram/WhatsApp invites, phone numbers, and promo spam without false positives on CMA sections', () => {
  assert.equal(
    containsPromotionalContent(
      'Under Sec. 17(5) and Ind AS 115, is Rs. 2.50 lakh threshold applicable for FY 2025-26?',
    ),
    false,
  );

  assert.equal(
    containsPromotionalContent('Join my telegram channel https://t.me/cmaleaks +91 9876543210'),
    true,
  );
  assert.equal(
    containsPromotionalContent('Buy paid notes batch, DM for PDF @cma_seller_99'),
    true,
  );
  assert.equal(
    containsPromotionalContent('Visit cmafreecourse.in for free notes'),
    true,
  );

  const mixed = analyzeDiscussionModeration(
    'In Paper 8 Costing, how to calculate EOQ carrying cost? Check https://spam-site.com',
    10,
  );
  assert.equal(mixed.action, 'cleaned');
  assert.equal(mixed.cleanText, 'In Paper 8 Costing, how to calculate EOQ carrying cost?');

  const pureSpam = analyzeDiscussionModeration(
    'Join telegram https://t.me/cmaspam or call +91 98765-43210 use promo code CMA50',
    10,
  );
  assert.equal(pureSpam.action, 'deleted');
  assert.equal(pureSpam.cleanText, '');
});

test('moderateDoubtSubmission blocks pure promotion posts and auto-cleans incidental links', () => {
  const blocked = moderateDoubtSubmission({
    authorName: 'Spammer',
    level: 'Intermediate',
    subjectId: 'paper-8',
    topic: 'Costing',
    title: 'Join Telegram for Free CMA PDFs',
    body: 'https://t.me/cma_free_batch WhatsApp +91 9876543210 coupon code FREE100',
  });
  assert.equal(blocked.status, 'deleted');

  const mixedApproved = moderateDoubtSubmission({
    authorName: 'Riya Sharma',
    level: 'Intermediate',
    subjectId: 'paper-8',
    topic: 'Standard Costing',
    title: 'Material mix variance formula with standard yield',
    body: 'Why do we use revised standard quantity in Material Mix Variance under Paper 8? Reference bit.ly/badlink',
  });
  assert.equal(mixedApproved.status, 'approved');
  if (mixedApproved.status === 'approved') {
    assert.equal(mixedApproved.autoCleaned, true);
    assert.equal(mixedApproved.data.body.includes('bit.ly'), false);
    assert.match(mixedApproved.data.body, /Material Mix Variance/);
  }
});

test('moderateReplySubmission blocks promotional replies and allows real CMA answers', () => {
  const spamReply = moderateReplySubmission({
    authorName: 'Course Seller',
    body: 'Buy our paid batch at www.mycoaching.in DM on WhatsApp 9876543210',
  });
  assert.equal(spamReply.status, 'deleted');

  const cleanReply = moderateReplySubmission({
    authorName: 'Ananya',
    body: 'Revised Standard Quantity (RSQ) keeps total actual input weight constant so only mix ratio change is measured.',
  });
  assert.equal(cleanReply.status, 'approved');
  if (cleanReply.status === 'approved') {
    assert.equal(cleanReply.autoCleaned, false);
  }
});

test('purgePromotionalRecords removes any stored promo posts and promo replies while preserving clean ones', () => {
  const dirtyFeed: DoubtPostRecord[] = [
    ...INITIAL_SEED_DOUBTS,
    {
      id: 'bad_post_1',
      uid: 'u1',
      authorName: 'Promo Bot',
      level: 'Foundation',
      subjectId: 'paper-1',
      paper: 'Paper 1: Laws & Ethics',
      topic: 'Offer',
      title: 'Check this link https://evil.com',
      body: 'Join whatsapp group wa.me/919876543210 for paid notes',
      resolved: false,
      helpfulCount: 0,
      replyCount: 0,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
      replies: [],
    },
    {
      id: 'good_post_with_bad_reply',
      uid: 'u2',
      authorName: 'Vikram',
      level: 'Foundation',
      subjectId: 'paper-2',
      paper: 'Paper 2: Financial & Cost Accounting',
      topic: 'Depreciation',
      title: 'When do we switch from WDV to SLM under AS 10?',
      body: 'Does change in depreciation method count as change in accounting estimate prospectively?',
      resolved: false,
      helpfulCount: 2,
      replyCount: 2,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
      replies: [
        {
          id: 'bad_reply_1',
          postId: 'good_post_with_bad_reply',
          uid: 'u3',
          authorName: 'Ad Bot',
          body: 'Visit https://coachingpromo.in for full AS 10 course',
          helpfulCount: 0,
          createdAtMs: Date.now(),
        },
        {
          id: 'good_reply_1',
          postId: 'good_post_with_bad_reply',
          uid: 'u4',
          authorName: 'Meera',
          body: 'Under AS 10 (Revised), a change in depreciation method is a change in accounting estimate applied prospectively.',
          helpfulCount: 3,
          createdAtMs: Date.now(),
        },
      ],
    },
  ];

  const purged = purgePromotionalRecords(dirtyFeed);
  assert.deepEqual(purged.flaggedPostIds, ['bad_post_1']);
  assert.deepEqual(purged.flaggedReplyRefs, [
    { postId: 'good_post_with_bad_reply', replyId: 'bad_reply_1' },
  ]);
  assert.equal(purged.removedTotal, 2);
  const survivingGood = purged.cleanPosts.find((p) => p.id === 'good_post_with_bad_reply');
  assert.ok(survivingGood);
  assert.equal(survivingGood.replies.length, 1);
  assert.equal(survivingGood.replies[0].id, 'good_reply_1');
});

test('filterAndSortDiscussions filters by level, paper, unanswered status, and sorts accurately', () => {
  const unanswered = filterAndSortDiscussions(INITIAL_SEED_DOUBTS, {
    level: 'All',
    subjectId: 'all',
    search: '',
    sort: 'unanswered',
  });
  assert.equal(unanswered.length, 1);
  assert.equal(unanswered[0].id, 'seed_doubt_fnd_contract');

  const topHelpful = filterAndSortDiscussions(INITIAL_SEED_DOUBTS, {
    level: 'Intermediate',
    subjectId: 'all',
    search: 'EOQ',
    sort: 'helpful',
  });
  assert.equal(topHelpful.length, 1);
  assert.equal(topHelpful[0].id, 'seed_doubt_cost_eoq');
});
