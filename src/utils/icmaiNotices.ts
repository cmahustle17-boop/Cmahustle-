export type IcmaiNoticeTag = 'Exam' | 'Result' | 'Notice' | 'Portal';

export interface IcmaiNoticeItem {
  id: string;
  title: string;
  url: string;
  tag: IcmaiNoticeTag;
}

const ALLOWED_ICMAI_HOSTS = new Set([
  'icmai.in',
  'www.icmai.in',
  'cdn.icmai.in',
  'eicmai.in',
  'www.eicmai.in',
  'examicmai.in',
  'www.examicmai.in',
  'dwpivt501gtb6.cloudfront.net',
]);

export const ICMAI_UPDATES_PORTAL_URL = 'https://icmai.in/ClntStudents/UpdateandAnnouncements';

export const DEFAULT_ICMAI_NOTICES: IcmaiNoticeItem[] = [
  {
    id: 'dec-2026-inter-final-timetable',
    tag: 'Exam',
    title: 'Intermediate & Final Examination Time Table and Programme — December 2026',
    url: 'https://cdn.icmai.in/upload/students/December_2026_Inter_Final_20260813143653.pdf',
  },
  {
    id: 'dec-2026-foundation-timetable',
    tag: 'Exam',
    title: 'Foundation Course Examination Time Table and Programme — December 2026',
    url: 'https://cdn.icmai.in/upload/students/DECEMBER_2026_FOUNDATION_20260813143427.pdf',
  },
  {
    id: 'june-2026-foundation-result',
    tag: 'Result',
    title: 'Result for June 2026 CMA Foundation Examination',
    url: 'https://eicmai.in/FND-Result/FND_08_Jul_5hgw8mh3/',
  },
  {
    id: 'june-2026-inter-final-result',
    tag: 'Result',
    title: 'Result for June 2026 CMA Intermediate & Final Examination',
    url: 'https://eicmai.in/Inter_Final_Result_J26_5jdf7-ytf/index.htm',
  },
  {
    id: 'june-2026-cutoff-extension',
    tag: 'Notice',
    title: 'Cut-off date extension notice for June 2026 Term Examination (Syllabus 2022)',
    url: 'https://cdn.icmai.in/upload/students/Cut_off_June_2026_3001_2026.pdf',
  },
  {
    id: 'answer-script-retention-policy',
    tag: 'Notice',
    title: 'Evaluated Answer Script Retention Policy from December 2024 term onwards',
    url: 'https://dwpivt501gtb6.cloudfront.net/upload/students/pdf/Announcement_EASRP_0403_2025.pdf',
  },
  {
    id: 'revised-scholarship-schemes-2025',
    tag: 'Notice',
    title: 'Revised Scholarship Schemes for CMA Foundation & Intermediate Students',
    url: 'https://cdn.icmai.in/upload/students/RSS_0204_2025.pdf',
  },
  {
    id: 'skills-training-scheme-faqs',
    tag: 'Notice',
    title: 'Skills Training Program Scheme 2024 — Guidelines & Student FAQs',
    url: 'https://cdn.icmai.in/upload/students/FAQs_CMA_New_Skills_Training_Program_Scheme_2024_Feb_24.pdf',
  },
  {
    id: 'new-exam-centers-list',
    tag: 'Exam',
    title: 'ICMAI Examination Centers List & New Exam Centers Notification',
    url: 'https://dwpivt501gtb6.cloudfront.net/upload/students/pdf/New%20Center.pdf',
  },
  {
    id: 'online-exam-application',
    tag: 'Portal',
    title: 'ICMAI Online Examination Application & Student Portal',
    url: 'https://examicmai.in/emsweb/examappl/e_mainexam.aspx',
  },
  {
    id: 'icmai-updates-announcements',
    tag: 'Portal',
    title: 'View All Official ICMAI Updates & Announcements on icmai.in',
    url: 'https://icmai.in/ClntStudents/UpdateandAnnouncements',
  },
  {
    id: 'icmai-student-notifications',
    tag: 'Portal',
    title: 'ICMAI Student Notifications & Circulars Archive',
    url: 'https://icmai.in/ClntStudents/Student_Notifications',
  },
];

export function isSafeIcmaiUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return false;
    }
    return ALLOWED_ICMAI_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#x2013;|&#8211;|&ndash;/gi, '–')
    .replace(/&#x2014;|&#8212;|&mdash;/gi, '—')
    .replace(/&#x2019;|&#8217;|&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function inferTag(title: string, fallbackTag: IcmaiNoticeTag): IcmaiNoticeTag {
  if (/result/i.test(title)) return 'Result';
  if (/time table|exam|center|centre|admit/i.test(title)) return 'Exam';
  if (/portal|login|application/i.test(title)) return 'Portal';
  return fallbackTag;
}

export function parseIcmaiNoticeHtml(
  html: string,
  baseUrl: string,
  defaultTag: IcmaiNoticeTag = 'Notice',
): IcmaiNoticeItem[] {
  if (typeof html !== 'string' || !html) {
    return [];
  }

  const sectionIdx = html.indexOf('cstm-sec');
  const slice = sectionIdx > -1 ? html.slice(sectionIdx, sectionIdx + 45000) : html;
  const results: IcmaiNoticeItem[] = [];
  const seenUrls = new Set<string>();

  const anchorRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of slice.matchAll(anchorRegex)) {
    const rawHref = (match[1] ?? '').trim();
    const text = decodeHtmlEntities(match[2] ?? '');

    if (!rawHref || rawHref.startsWith('#') || text.length < 14) {
      continue;
    }
    if (/screen reader|skip to/i.test(text)) {
      continue;
    }

    let resolvedUrl = '';
    try {
      resolvedUrl = rawHref.startsWith('http') ? rawHref : new URL(rawHref, baseUrl).toString();
    } catch {
      continue;
    }

    if (!isSafeIcmaiUrl(resolvedUrl)) {
      continue;
    }

    const isRelevantTarget =
      resolvedUrl.toLowerCase().includes('.pdf') ||
      resolvedUrl.includes('cdn.icmai.in') ||
      resolvedUrl.includes('cloudfront.net') ||
      resolvedUrl.includes('FND-Result') ||
      resolvedUrl.includes('Result') ||
      resolvedUrl.includes('exam');

    if (!isRelevantTarget) {
      continue;
    }

    if (seenUrls.has(resolvedUrl)) {
      continue;
    }
    seenUrls.add(resolvedUrl);

    const slug = resolvedUrl
      .replace(/^https?:\/\//, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(-48)
      .toLowerCase();

    results.push({
      id: `live-${slug || results.length}`,
      title: text.length > 165 ? `${text.slice(0, 162)}...` : text,
      url: resolvedUrl,
      tag: inferTag(text, defaultTag),
    });
  }

  return results;
}

export function mergeIcmaiNotices(
  liveNotices: IcmaiNoticeItem[],
  fallbackNotices: IcmaiNoticeItem[] = DEFAULT_ICMAI_NOTICES,
  maxItems = 14,
): IcmaiNoticeItem[] {
  const merged: IcmaiNoticeItem[] = [];
  const seenUrls = new Set<string>();

  for (const item of [...liveNotices, ...fallbackNotices]) {
    if (!item || !item.title || !isSafeIcmaiUrl(item.url)) {
      continue;
    }
    const key = item.url.trim();
    if (seenUrls.has(key)) {
      continue;
    }
    seenUrls.add(key);
    merged.push(item);
    if (merged.length >= maxItems) {
      break;
    }
  }

  return merged;
}
