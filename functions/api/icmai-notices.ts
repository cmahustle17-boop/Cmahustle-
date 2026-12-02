import {
  DEFAULT_ICMAI_NOTICES,
  mergeIcmaiNotices,
  parseIcmaiNoticeHtml,
  type IcmaiNoticeTag,
} from '../../src/utils/icmaiNotices.ts';

const ICMAI_SOURCES: Array<{ url: string; tag: IcmaiNoticeTag }> = [
  { url: 'https://icmai.in/ClntStudents/UpdateandAnnouncements', tag: 'Exam' },
  { url: 'https://icmai.in/ClntStudents/Result', tag: 'Result' },
  { url: 'https://icmai.in/ClntStudents/Student_Notifications', tag: 'Notice' },
];

export async function onRequestGet(): Promise<Response> {
  try {
    const fetchedSets = await Promise.all(
      ICMAI_SOURCES.map(async ({ url, tag }) => {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CMAHustle/1.0)' },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return [];
        const html = await res.text();
        return parseIcmaiNoticeHtml(html, url, tag);
      }),
    );

    const combined = fetchedSets.flat();
    const notices =
      combined.length > 0 ? mergeIcmaiNotices(combined, DEFAULT_ICMAI_NOTICES, 14) : DEFAULT_ICMAI_NOTICES;

    return new Response(JSON.stringify({ notices, source: combined.length > 0 ? 'live' : 'fallback' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=900',
      },
    });
  } catch {
    return new Response(JSON.stringify({ notices: DEFAULT_ICMAI_NOTICES, source: 'fallback' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }
}
