import { COMBINED_SUB_SUBJECT_LABEL, type MaterialItem } from './materials';

export type MockTestPresetId = 'sprint' | 'half' | 'full';

export interface MockTestPreset {
  id: MockTestPresetId;
  label: string;
  questionCount: number;
  durationMin: number;
  description: string;
}

export const MOCK_TEST_PRESETS: MockTestPreset[] = [
  {
    id: 'sprint',
    label: '25 MCQs · 45 Min',
    questionCount: 25,
    durationMin: 45,
    description: 'Quick timed practice sprint across paper chapters',
  },
  {
    id: 'half',
    label: '50 MCQs · 90 Min',
    questionCount: 50,
    durationMin: 90,
    description: 'Balanced mid-length mock simulation with review palette',
  },
  {
    id: 'full',
    label: '100 MCQs · 180 Min',
    questionCount: 100,
    durationMin: 180,
    description: 'Full 3-hour ICMAI exam-length stamina test',
  },
];

export interface ParsedMarkupTable {
  headers: string[];
  rows: Array<Array<{ text: string; numeric: boolean }>>;
}

export interface ParsedQuizMarkup {
  beforeText: string;
  table: ParsedMarkupTable | null;
  afterText: string;
  plainText: string;
}

export interface MockQuestionItem {
  uid: string;
  questionHtml: string;
  optionsHtml: string[];
  answer: number;
  explanationHtml: string;
  subSubject: string;
  topic: string;
  sourceTitle: string;
  category: string;
}

export interface MockSubSubjectBreakdown {
  subSubject: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPct: number;
}

export interface GradedMockTestResult {
  totalQuestions: number;
  correct: number;
  wrong: number;
  skipped: number;
  attempted: number;
  markedCount: number;
  negativeMarking: boolean;
  netScore: number;
  percentage: number;
  accuracyPct: number;
  elapsedSec: number;
  subSubjectBreakdown: MockSubSubjectBreakdown[];
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&rsquo;/gi, '’')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rdquo;/gi, '”')
    .replace(/&ldquo;/gi, '“')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function stripTagsAndDecode(raw: string): string {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseQuizMarkup(rawHtml: string): ParsedQuizMarkup {
  const input = String(rawHtml || '').trim();
  if (!input) {
    return { beforeText: '', table: null, afterText: '', plainText: '' };
  }

  const tableWrapperMatch = input.match(
    /(?:<div[^>]*class=["'][^"']*q-table-wrap[^"']*["'][^>]*>)?\s*<table[^>]*>([\s\S]*?)<\/table>\s*(?:<\/div>)?/i,
  );

  if (!tableWrapperMatch || tableWrapperMatch.index === undefined) {
    const clean = stripTagsAndDecode(input);
    return {
      beforeText: clean,
      table: null,
      afterText: '',
      plainText: clean,
    };
  }

  const beforeText = stripTagsAndDecode(input.slice(0, tableWrapperMatch.index));
  const afterText = stripTagsAndDecode(
    input.slice(tableWrapperMatch.index + tableWrapperMatch[0].length),
  );
  const tableInner = tableWrapperMatch[1];

  const headers: string[] = [];
  const theadMatch = tableInner.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i);
  if (theadMatch) {
    for (const thMatch of theadMatch[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)) {
      headers.push(stripTagsAndDecode(thMatch[1]));
    }
  }

  const rows: Array<Array<{ text: string; numeric: boolean }>> = [];
  const tbodyMatch = tableInner.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  const bodyContent = tbodyMatch ? tbodyMatch[1] : tableInner;

  for (const trMatch of bodyContent.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const trHtml = trMatch[1];
    if (theadMatch && /<th[\s>]/i.test(trHtml) && !/<td[\s>]/i.test(trHtml)) {
      continue;
    }
    const cells: Array<{ text: string; numeric: boolean }> = [];
    for (const tdMatch of trHtml.matchAll(/<t([dh])([^>]*)>([\s\S]*?)<\/t\1>/gi)) {
      const attrs = tdMatch[2] || '';
      const text = stripTagsAndDecode(tdMatch[3]);
      const numeric =
        /num-cell|num-col|text-right/i.test(attrs) || /^[\d,.\-₹%()]+$/.test(text);
      cells.push({ text, numeric });
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }

  const table: ParsedMarkupTable | null =
    headers.length > 0 || rows.length > 0 ? { headers, rows } : null;

  const rowSummary = rows.map((r) => r.map((c) => c.text).join(' ')).join(' ');
  const plainText = [beforeText, headers.join(' '), rowSummary, afterText]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { beforeText, table, afterText, plainText };
}

export function extractQuestionsFromQuizHtml(
  html: string,
  meta?: Partial<Pick<MaterialItem, 'title' | 'subSubject' | 'category' | 'file'>>,
): MockQuestionItem[] {
  const scriptMatch = html.match(
    /<script[^>]*id=["']quiz-data["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!scriptMatch) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(scriptMatch[1]);
  } catch {
    return [];
  }

  if (!parsed || typeof parsed !== 'object') {
    return [];
  }

  const record = parsed as {
    title?: unknown;
    category?: unknown;
    questions?: unknown;
  };

  if (!Array.isArray(record.questions)) {
    return [];
  }

  const fallbackTitle =
    meta?.title || (typeof record.title === 'string' ? record.title.trim() : 'Practice Quiz');
  const fallbackCategory =
    meta?.category || (typeof record.category === 'string' ? record.category.trim() : 'Practice');
  const fileKey = meta?.file || fallbackTitle;
  const fallbackSubSubject = meta?.subSubject || 'General';

  const extracted: MockQuestionItem[] = [];

  record.questions.forEach((rawQ, idx) => {
    if (!rawQ || typeof rawQ !== 'object') return;
    const q = rawQ as Record<string, unknown>;
    const questionHtml = typeof q.questionHtml === 'string' ? q.questionHtml.trim() : '';
    const optionsHtml = Array.isArray(q.optionsHtml)
      ? q.optionsHtml.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
      : [];
    const answer = typeof q.answer === 'number' ? Math.floor(q.answer) : -1;

    if (!questionHtml || optionsHtml.length < 2 || answer < 0 || answer >= optionsHtml.length) {
      return;
    }

    const topic = typeof q.topic === 'string' ? q.topic.trim() : '';
    const explanationHtml =
      typeof q.explanationHtml === 'string' ? q.explanationHtml.trim() : '';

    const resolvedSubSubject =
      fallbackSubSubject === COMBINED_SUB_SUBJECT_LABEL && topic ? topic : fallbackSubSubject;

    extracted.push({
      uid: `${fileKey}::${q.id ?? idx}`,
      questionHtml,
      optionsHtml,
      answer,
      explanationHtml,
      subSubject: resolvedSubSubject,
      topic: topic || fallbackSubSubject,
      sourceTitle: fallbackTitle,
      category: fallbackCategory,
    });
  });

  return extracted;
}

export function shuffleWithRng<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function buildMockTestQuestions(
  pool: MockQuestionItem[],
  requestedCount: number,
  rng: () => number = Math.random,
): MockQuestionItem[] {
  const target = Math.max(1, Math.min(200, Math.floor(requestedCount)));
  const seenPrompts = new Set<string>();
  const unique: MockQuestionItem[] = [];

  for (const q of shuffleWithRng(pool, rng)) {
    const key = parseQuizMarkup(q.questionHtml)
      .plainText.toLowerCase()
      .replace(/^\[paper\s*\d+[^\]]*\]\s*/i, '')
      .slice(0, 180);

    if (!key || seenPrompts.has(key)) continue;
    seenPrompts.add(key);
    unique.push(q);
    if (unique.length >= target) break;
  }

  return unique;
}

export function gradeMockTest(
  questions: MockQuestionItem[],
  answers: Array<number | null>,
  marked: boolean[],
  negativeMarking: boolean,
  elapsedSec: number,
): GradedMockTestResult {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let markedCount = 0;

  const bySubMap = new Map<string, { total: number; correct: number; wrong: number; skipped: number }>();

  questions.forEach((q, idx) => {
    const subKey = q.subSubject || 'General';
    const entry = bySubMap.get(subKey) ?? { total: 0, correct: 0, wrong: 0, skipped: 0 };
    entry.total += 1;

    if (marked[idx]) {
      markedCount += 1;
    }

    const chosen = answers[idx] ?? null;
    if (chosen === null) {
      skipped += 1;
      entry.skipped += 1;
    } else if (chosen === q.answer) {
      correct += 1;
      entry.correct += 1;
    } else {
      wrong += 1;
      entry.wrong += 1;
    }

    bySubMap.set(subKey, entry);
  });

  const totalQuestions = questions.length;
  const attempted = correct + wrong;
  const rawScore = negativeMarking ? correct - wrong * 0.25 : correct;
  const netScore = Math.max(0, Math.round(rawScore * 100) / 100);
  const percentage =
    totalQuestions > 0 ? Math.max(0, Math.min(100, Math.round((netScore / totalQuestions) * 100))) : 0;
  const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  const subSubjectBreakdown: MockSubSubjectBreakdown[] = Array.from(bySubMap.entries()).map(
    ([subSubject, stats]) => {
      const subAttempted = stats.correct + stats.wrong;
      return {
        subSubject,
        total: stats.total,
        correct: stats.correct,
        wrong: stats.wrong,
        skipped: stats.skipped,
        accuracyPct: subAttempted > 0 ? Math.round((stats.correct / subAttempted) * 100) : 0,
      };
    },
  );

  return {
    totalQuestions,
    correct,
    wrong,
    skipped,
    attempted,
    markedCount,
    negativeMarking,
    netScore,
    percentage,
    accuracyPct,
    elapsedSec: Math.max(1, Math.round(elapsedSec)),
    subSubjectBreakdown,
  };
}

export function formatExamClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}
