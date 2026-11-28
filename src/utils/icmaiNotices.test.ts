import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ICMAI_NOTICES,
  isSafeIcmaiUrl,
  mergeIcmaiNotices,
  parseIcmaiNoticeHtml,
} from './icmaiNotices';

test('DEFAULT_ICMAI_NOTICES contains valid HTTPS official ICMAI links', () => {
  assert.ok(DEFAULT_ICMAI_NOTICES.length >= 10);
  for (const item of DEFAULT_ICMAI_NOTICES) {
    assert.ok(item.title.length > 10);
    assert.equal(isSafeIcmaiUrl(item.url), true, `Unsafe or non-ICMAI URL: ${item.url}`);
  }
});

test('isSafeIcmaiUrl permits official ICMAI hosts and rejects untrusted URLs', () => {
  assert.equal(
    isSafeIcmaiUrl('https://cdn.icmai.in/upload/students/December_2026_Inter_Final_20260813143653.pdf'),
    true,
  );
  assert.equal(isSafeIcmaiUrl('https://icmai.in/ClntStudents/UpdateandAnnouncements'), true);
  assert.equal(isSafeIcmaiUrl('http://icmai.in/ClntStudents/UpdateandAnnouncements'), false);
  assert.equal(isSafeIcmaiUrl('https://evil.example.com/notice.pdf'), false);
  assert.equal(isSafeIcmaiUrl('javascript:alert(1)'), false);
});

test('parseIcmaiNoticeHtml extracts and sanitizes official announcements from cstm-sec', () => {
  const sampleHtml = `
    <header><a href="/home">Home</a></header>
    <section class="cstm-sec">
      <ul>
        <li>
          <a href="https://cdn.icmai.in/upload/students/DECEMBER_2026_FOUNDATION_20260813143427.pdf">
            Foundation Course Examination Time Table &amp; Programme &#x2013; December 2026 &nbsp;
          </a>
        </li>
        <li>
          <a href="https://evil.example.com/phish.pdf">Bad Phishing Link Should Be Dropped</a>
        </li>
        <li>
          <a href="/ClntStudents/Result#">Screen Reader</a>
        </li>
      </ul>
    </section>
  `;

  const parsed = parseIcmaiNoticeHtml(
    sampleHtml,
    'https://icmai.in/ClntStudents/UpdateandAnnouncements',
    'Exam',
  );

  assert.equal(parsed.length, 1);
  assert.equal(
    parsed[0].title,
    'Foundation Course Examination Time Table & Programme – December 2026',
  );
  assert.equal(parsed[0].tag, 'Exam');
  assert.equal(
    parsed[0].url,
    'https://cdn.icmai.in/upload/students/DECEMBER_2026_FOUNDATION_20260813143427.pdf',
  );
});

test('mergeIcmaiNotices deduplicates URLs while keeping live notices first', () => {
  const live = [
    {
      id: 'live-1',
      tag: 'Exam' as const,
      title: 'Live Foundation Time Table',
      url: DEFAULT_ICMAI_NOTICES[1].url,
    },
  ];
  const merged = mergeIcmaiNotices(live, DEFAULT_ICMAI_NOTICES, 12);
  assert.equal(merged.length, 12);
  assert.equal(merged[0].title, 'Live Foundation Time Table');
  const dupCount = merged.filter((x) => x.url === DEFAULT_ICMAI_NOTICES[1].url).length;
  assert.equal(dupCount, 1);
});
