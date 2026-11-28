import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { StudyLevel } from './src/data/syllabus.ts';
import {
  DEFAULT_ICMAI_NOTICES,
  mergeIcmaiNotices,
  parseIcmaiNoticeHtml,
  type IcmaiNoticeItem,
  type IcmaiNoticeTag,
} from './src/utils/icmaiNotices.ts';
import { validateReviewInput } from './src/utils/reviews.ts';
import { isValidStatEventType } from './src/utils/stats.ts';
import { ReviewsDatabase } from './server/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new ReviewsDatabase();

const ICMAI_SOURCES: Array<{ url: string; tag: IcmaiNoticeTag }> = [
  { url: 'https://icmai.in/ClntStudents/UpdateandAnnouncements', tag: 'Exam' },
  { url: 'https://icmai.in/ClntStudents/Result', tag: 'Result' },
  { url: 'https://icmai.in/ClntStudents/Student_Notifications', tag: 'Notice' },
];

const NOTICE_CACHE_TTL_MS = 30 * 60 * 1000;
let cachedNotices: { items: IcmaiNoticeItem[]; fetchedAt: number } | null = null;

async function fetchLiveIcmaiNotices(): Promise<{
  notices: IcmaiNoticeItem[];
  source: 'live' | 'cached' | 'fallback';
}> {
  const now = Date.now();
  if (cachedNotices && now - cachedNotices.fetchedAt < NOTICE_CACHE_TTL_MS) {
    return { notices: cachedNotices.items, source: 'cached' };
  }

  try {
    const fetchedSets = await Promise.all(
      ICMAI_SOURCES.map(async ({ url, tag }) => {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CMAHustle/1.0)' },
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
          return [];
        }
        const html = await res.text();
        return parseIcmaiNoticeHtml(html, url, tag);
      }),
    );

    const combinedLive = fetchedSets.flat();
    if (combinedLive.length > 0) {
      const merged = mergeIcmaiNotices(combinedLive, DEFAULT_ICMAI_NOTICES, 14);
      cachedNotices = { items: merged, fetchedAt: now };
      return { notices: merged, source: 'live' };
    }
  } catch {
    // Fall back gracefully when offline or upstream is unreachable
  }

  if (cachedNotices) {
    return { notices: cachedNotices.items, source: 'cached' };
  }
  return { notices: DEFAULT_ICMAI_NOTICES, source: 'fallback' };
}

function parseStudyLevel(value: unknown, fallback: StudyLevel = 'Foundation'): StudyLevel {
  return value === 'Intermediate' ? 'Intermediate' : fallback;
}

function parseRequestBody(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));
  app.use(express.text({ type: 'text/plain', limit: '4kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/icmai-notices', async (_req, res) => {
    const result = await fetchLiveIcmaiNotices();
    res.json({
      notices: result.notices,
      source: result.source,
    });
  });

  app.get('/api/stats', (_req, res) => {
    res.json({ stats: db.getSiteStats() });
  });

  app.post('/api/stats/visit', (req, res) => {
    const body = parseRequestBody(req.body);
    const visitorId = typeof body.visitorId === 'string' ? body.visitorId : '';
    const stats = db.recordSiteVisit(visitorId);
    res.json({ stats });
  });

  app.post('/api/stats/event', (req, res) => {
    const body = parseRequestBody(req.body);
    if (!isValidStatEventType(body.type)) {
      res.status(400).json({ error: 'Invalid stat event type.' });
      return;
    }
    const stats = db.recordStatEvent(body.type);
    res.json({ stats });
  });

  app.get('/api/reviews', (_req, res) => {
    res.json({ reviews: db.listReviews() });
  });

  app.post('/api/reviews', (req, res) => {
    const body = parseRequestBody(req.body);
    const authorName = typeof body.authorName === 'string' ? body.authorName : '';
    const message = typeof body.message === 'string' ? body.message : '';
    const rating = Number(body.rating);
    const level = parseStudyLevel(body.level);

    const check = validateReviewInput(authorName, message, rating);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const created = db.createReview({
      authorName: check.authorName,
      level,
      rating: check.rating,
      message: check.message,
    });

    res.status(201).json({ review: created });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CMA Hustle server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
