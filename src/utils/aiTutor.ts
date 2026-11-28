import { getSubjectById, SYLLABUS_SUBJECTS, type StudyLevel } from '../data/syllabus.ts';

export type AiTutorMode = 'doubt' | 'formula_help' | 'mcq_explain';

export interface AiTutorTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AiTutorValidatedRequest {
  question: string;
  level: StudyLevel;
  paperId: string | null;
  paperLabel: string;
  mode: AiTutorMode;
  history: AiTutorTurn[];
}

export type AiTutorValidationResult =
  | { ok: true; data: AiTutorValidatedRequest }
  | { ok: false; error: string };

export interface AiQuickPrompt {
  id: string;
  level: StudyLevel;
  paperId: string;
  mode: AiTutorMode;
  label: string;
  question: string;
}

export const AI_QUICK_PROMPTS: AiQuickPrompt[] = [
  {
    id: 'fnd-law-offer',
    level: 'Foundation',
    paperId: 'paper-1',
    mode: 'doubt',
    label: 'Offer vs Invitation to Offer',
    question:
      'Explain the difference between Offer and Invitation to Offer under Indian Contract Act 1872 with 2 classic exam examples.',
  },
  {
    id: 'fnd-cost-bep',
    level: 'Foundation',
    paperId: 'paper-2',
    mode: 'formula_help',
    label: 'Accounting Trial Balance & Errors',
    question:
      'Explain types of accounting errors that affect vs do not affect the Trial Balance with quick rectification examples.',
  },
  {
    id: 'fnd-math-annuity',
    level: 'Foundation',
    paperId: 'paper-3',
    mode: 'formula_help',
    label: 'Compound Interest & Annuity Formula',
    question:
      'Give the formulas for Present Value of Ordinary Annuity and Annuity Due with one short numerical example.',
  },
  {
    id: 'fnd-eco-elasticity',
    level: 'Foundation',
    paperId: 'paper-4',
    mode: 'mcq_explain',
    label: 'Price Elasticity of Demand Traps',
    question:
      'How do total expenditure method and point elasticity decide whether demand is elastic or inelastic in MCQs?',
  },
  {
    id: 'int-tax-res',
    level: 'Intermediate',
    paperId: 'paper-7',
    mode: 'doubt',
    label: 'Income Tax Sec 6 Residential Status',
    question:
      'Summarize Section 6 basic and additional conditions for Resident & Ordinarily Resident (ROR) vs RNOR for an individual.',
  },
  {
    id: 'int-cost-eoq',
    level: 'Intermediate',
    paperId: 'paper-8',
    mode: 'formula_help',
    label: 'EOQ & Re-order Level Formulas',
    question:
      'Write all inventory control formulas (EOQ, Re-order Level, Minimum Level, Maximum Level) and solve a quick example.',
  },
  {
    id: 'int-gst-itc',
    level: 'Intermediate',
    paperId: 'paper-7',
    mode: 'mcq_explain',
    label: 'GST Section 17(5) Blocked Credit',
    question:
      'List the top Section 17(5) Blocked ITC items frequently tested in CMA Intermediate MCQs and exceptions.',
  },
  {
    id: 'int-fm-wacc',
    level: 'Intermediate',
    paperId: 'paper-11',
    mode: 'formula_help',
    label: 'WACC & Leverages Formulas',
    question:
      'Give formulas for Ke (CAPM & Dividend Growth), Kd after tax, DOL, DFL, and WACC with a quick tip.',
  },
];

const VALID_MODES = new Set<AiTutorMode>(['doubt', 'formula_help', 'mcq_explain']);

export function validateAiTutorInput(raw: unknown): AiTutorValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid request payload.' };
  }

  const record = raw as Record<string, unknown>;
  const rawQuestion = typeof record.question === 'string' ? record.question : '';
  const question = rawQuestion.replace(/\s+/g, ' ').trim();

  if (question.length < 3) {
    return { ok: false, error: 'Please enter a question of at least 3 characters.' };
  }

  if (question.length > 800) {
    return { ok: false, error: 'Please keep your question under 800 characters.' };
  }

  const level: StudyLevel = record.level === 'Intermediate' ? 'Intermediate' : 'Foundation';

  const rawPaperId = typeof record.paperId === 'string' ? record.paperId.trim() : '';
  const matchedPaper = rawPaperId ? getSubjectById(rawPaperId) : undefined;
  const paperId = matchedPaper ? matchedPaper.id : null;
  const paperLabel = matchedPaper
    ? `${matchedPaper.level} · ${matchedPaper.code}: ${matchedPaper.title}`
    : `${level} (All Papers)`;

  const rawMode = typeof record.mode === 'string' ? record.mode : 'doubt';
  const mode: AiTutorMode = VALID_MODES.has(rawMode as AiTutorMode)
    ? (rawMode as AiTutorMode)
    : 'doubt';

  const history: AiTutorTurn[] = [];
  if (Array.isArray(record.history)) {
    const recent = record.history.slice(-6);
    for (const item of recent) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const role = entry.role === 'model' ? 'model' : entry.role === 'user' ? 'user' : null;
      const text = typeof entry.text === 'string' ? entry.text.trim() : '';
      if (role && text.length > 0) {
        history.push({
          role,
          text: text.slice(0, 1500),
        });
      }
    }
  }

  return {
    ok: true,
    data: {
      question,
      level,
      paperId,
      paperLabel,
      mode,
      history,
    },
  };
}

export function buildCmaTutorSystemInstruction(req: AiTutorValidatedRequest): string {
  const modeGuidance =
    req.mode === 'formula_help'
      ? 'Focus on exact formulas, variable definitions, units, and 1 clean step-by-step numerical illustration.'
      : req.mode === 'mcq_explain'
        ? 'Identify the correct answer logic clearly, point out common exam traps/distractors, and end with a 1-line memory cue.'
        : 'Give a crisp exam-ready explanation with key provisions/principles, section numbers or accounting standards where relevant, and a brief practical example.';

  return [
    'You are the CMA Hustle Study Assistant for ICMAI (Cost & Management Accounting) Foundation and Intermediate students in India.',
    `Active student context: ${req.paperLabel}.`,
    `Tutor mode: ${req.mode}. ${modeGuidance}`,
    'Rules:',
    '- Base legal/tax/accounting answers on Indian syllabus standards (Indian Contract Act 1872, Sale of Goods Act 1930, Companies Act 2013, Income Tax Act 1961, CGST Act 2017, AS/Ind AS, CAS).',
    '- Keep formatting clean, crisp, and fast-to-read (around 90–160 words) using short paragraphs, numbered steps, or bullet points with **bold** key terms.',
    '- Write mathematical formulas in clean readable text with Unicode symbols (e.g., `EOQ = √((2 × A × O) / C)`, `²`, `÷`, `≈`) instead of raw LaTeX (`$...$`, `\\frac`, `\\text`).',
    '- Reply in clear English unless the student writes in Hinglish/Hindi, in which case reply in natural, easy-to-follow Hinglish with exact English exam terminology.',
    '- Do not invent official ICMAI notification dates, exam timetables, or unverified statutory amendment limits. Tell students to cross-check latest ICMAI amendments/RTPs when numeric limits depend on the latest Finance Act.',
  ].join('\n');
}

export function cleanFormulaLine(input: string): string {
  return input
    .replace(/\$\$([^$]+)\$\$/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1) / ($2)')
    .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠');
}

export function buildCmaConversationContents(
  req: AiTutorValidatedRequest,
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const turns = req.history.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  turns.push({
    role: 'user',
    parts: [{ text: req.question }],
  });

  return turns;
}

export function extractErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const status = (err as { status?: unknown }).status;
    if (typeof status === 'number' && Number.isFinite(status)) {
      return status;
    }
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'number' && Number.isFinite(code)) {
      return code;
    }
  }
  return 0;
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return '';
}

export function isRetryableGeminiModelError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  const msg = extractErrorMessage(err);
  if (status === 429 || status === 404 || status >= 500) {
    return true;
  }
  return /RESOURCE_EXHAUSTED|UNAVAILABLE|INTERNAL|NOT_FOUND|fetch failed|ECONNRESET|ETIMEDOUT|\brate[-_ ]?limit/i.test(
    msg,
  );
}

export function classifyAiTutorError(err: unknown): { status: number; message: string } {
  const status = extractErrorStatus(err);
  const rawMessage = extractErrorMessage(err);

  if (
    status === 429 ||
    /RESOURCE_EXHAUSTED|\bquota\b|\brate[-_ ]?limit/i.test(rawMessage)
  ) {
    return {
      status: 429,
      message: 'AI Tutor rate limit reached. Please wait a few seconds and try again.',
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|\bunauthorized\b|api key not valid/i.test(rawMessage)
  ) {
    return {
      status: 403,
      message:
        'The configured GEMINI_API_KEY was rejected by Gemini. Verify the secret in Settings > Secrets.',
    };
  }

  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 502,
      message: 'The configured AI Tutor model is temporarily unavailable. Please try again.',
    };
  }

  if (status === 400) {
    return {
      status: 400,
      message: 'Could not process that prompt format. Please try rephrasing your question.',
    };
  }

  return {
    status: 502,
    message: 'Unable to get an AI response right now. Please try again in a moment.',
  };
}

export function getSyllabusPaperOptions(level?: StudyLevel) {
  if (!level) return SYLLABUS_SUBJECTS;
  return SYLLABUS_SUBJECTS.filter((subject) => subject.level === level);
}
