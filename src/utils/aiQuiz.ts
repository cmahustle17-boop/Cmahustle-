import { getSubjectById, type StudyLevel } from '../data/syllabus.ts';
import { cleanFormulaLine } from './aiTutor.ts';

export type AiQuizMode = 'mcq' | 'case_study';
export type AiQuizDifficulty = 'standard' | 'exam';

export interface AiQuizValidatedRequest {
  level: StudyLevel;
  paperId: string | null;
  paperLabel: string;
  topic: string;
  mode: AiQuizMode;
  count: 5 | 10;
  difficulty: AiQuizDifficulty;
}

export type AiQuizValidationResult =
  | { ok: true; data: AiQuizValidatedRequest }
  | { ok: false; error: string };

export interface GeneratedQuizQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface GeneratedAiQuiz {
  title: string;
  caseScenario: string;
  questions: GeneratedQuizQuestion[];
}

export interface AiQuizTopicPreset {
  id: string;
  level: StudyLevel;
  paperId: string;
  mode: AiQuizMode;
  label: string;
  topic: string;
}

export const AI_QUIZ_TOPIC_PRESETS: AiQuizTopicPreset[] = [
  {
    id: 'fnd-case-ica',
    level: 'Foundation',
    paperId: 'paper-1',
    mode: 'case_study',
    label: 'Contract Act Breach & Damages',
    topic: 'Offer, Acceptance, Free Consent & Breach Remedies under Indian Contract Act 1872',
  },
  {
    id: 'fnd-mcq-acct',
    level: 'Foundation',
    paperId: 'paper-2',
    mode: 'mcq',
    label: 'Rectification of Errors & BRS',
    topic: 'Rectification of Errors, Suspense Account, and Bank Reconciliation Statement',
  },
  {
    id: 'fnd-mcq-maths',
    level: 'Foundation',
    paperId: 'paper-3',
    mode: 'mcq',
    label: 'Ratio, Annuity & Correlation',
    topic: 'Time Value of Money, Annuities, and Karl Pearson Correlation Coefficient',
  },
  {
    id: 'fnd-mcq-eco',
    level: 'Foundation',
    paperId: 'paper-4',
    mode: 'mcq',
    label: 'Market Structures & Elasticity',
    topic: 'Price Elasticity, Oligopoly Kinked Demand Curve, and Perfect Competition Equilibrium',
  },
  {
    id: 'int-case-gst',
    level: 'Intermediate',
    paperId: 'paper-7',
    mode: 'case_study',
    label: 'GST ITC Sec 17(5) Case Study',
    topic: 'GST Input Tax Credit eligibility, Section 17(5) Blocked Credit, and Reverse Charge',
  },
  {
    id: 'int-case-law',
    level: 'Intermediate',
    paperId: 'paper-5',
    mode: 'case_study',
    label: 'Companies Act Board & AGM Case',
    topic: 'Board Meetings, Quorum, Related Party Transactions & AGM Provisions under Companies Act 2013',
  },
  {
    id: 'int-mcq-cost',
    level: 'Intermediate',
    paperId: 'paper-8',
    mode: 'mcq',
    label: 'Standard Costing Variances',
    topic: 'Material Price/Usage Variance, Labour Rate/Efficiency Variance & Overhead Variances',
  },
  {
    id: 'int-mcq-fm',
    level: 'Intermediate',
    paperId: 'paper-11',
    mode: 'mcq',
    label: 'Capital Budgeting & WACC',
    topic: 'NPV, IRR, Profitability Index, WACC & Operating/Financial Leverage',
  },
];

export function validateAiQuizRequest(raw: unknown): AiQuizValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid quiz request payload.' };
  }

  const record = raw as Record<string, unknown>;
  const rawTopic = typeof record.topic === 'string' ? record.topic : '';
  const topic = rawTopic.replace(/\s+/g, ' ').trim();

  if (topic.length < 3) {
    return { ok: false, error: 'Please enter a topic or chapter name (at least 3 characters).' };
  }
  if (topic.length > 200) {
    return { ok: false, error: 'Please keep the topic prompt under 200 characters.' };
  }

  const level: StudyLevel = record.level === 'Intermediate' ? 'Intermediate' : 'Foundation';
  const rawPaperId = typeof record.paperId === 'string' ? record.paperId.trim() : '';
  const matchedPaper = rawPaperId ? getSubjectById(rawPaperId) : undefined;
  const paperId = matchedPaper ? matchedPaper.id : null;
  const paperLabel = matchedPaper
    ? `${matchedPaper.level} · ${matchedPaper.code}: ${matchedPaper.title}`
    : `${level} (All Papers)`;

  const mode: AiQuizMode = record.mode === 'case_study' ? 'case_study' : 'mcq';
  const difficulty: AiQuizDifficulty = record.difficulty === 'exam' ? 'exam' : 'standard';
  const rawCount = Number(record.count);
  const count: 5 | 10 = rawCount === 10 ? 10 : 5;

  return {
    ok: true,
    data: {
      level,
      paperId,
      paperLabel,
      topic,
      mode,
      count,
      difficulty,
    },
  };
}

export function buildAiQuizSystemInstruction(req: AiQuizValidatedRequest): string {
  const modeRule =
    req.mode === 'case_study'
      ? `Generate ONE concise, realistic ICMAI exam case study scenario (100–170 words in "caseScenario" with realistic Indian company/taxpayer/contract facts and ₹ amounts) followed by ${req.count} linked MCQs testing provisions, computations, and exceptions from that scenario.`
      : `Set "caseScenario" to "" and generate ${req.count} standalone ICMAI exam-pattern MCQs strictly on the requested topic.`;

  const difficultyRule =
    req.difficulty === 'exam'
      ? 'Use ICMAI PYQ/MQP exam-level depth with plausible close distractors, practical figures, and section/CAS references.'
      : 'Use clear conceptual and computational ICMAI practice questions suitable for quick mastery.';

  return [
    'Identity: You are CMA Hustle AI Quiz Builder for ICMAI CMA Foundation and Intermediate students in India.',
    'Never identify as Gemini, OpenAI, ChatGPT, or any external AI provider.',
    `Syllabus context: ${req.paperLabel}. Topic focus: ${req.topic}.`,
    modeRule,
    difficultyRule,
    'Strict JSON output rules:',
    `- Return valid JSON with keys: "title" (string), "caseScenario" (string), and "questions" (array of exactly ${req.count} objects).`,
    '- Each question object MUST have: "question" (string), "options" (array of exactly 4 concise distinct strings), "correctIndex" (integer 0, 1, 2, or 3), and "explanation" (1–3 crisp sentences citing why the option is right).',
    '- Double-check every numerical computation before setting "correctIndex", and ensure "options[correctIndex]" matches the exact result stated in "explanation".',
    '- Format math/currency cleanly with Unicode symbols (₹, ×, ÷, √, ², ≈) instead of raw LaTeX ($...$, \\frac).',
    '- Never include option prefixes like "A)" or "1." inside the option strings.',
  ].join('\n');
}

export function buildAiQuizUserPrompt(req: AiQuizValidatedRequest): string {
  return `Create a ${req.count}-question ${req.mode === 'case_study' ? 'Case-Study MCQ set' : 'MCQ Practice set'} (${req.difficulty} difficulty) for ${req.paperLabel} on: ${req.topic}.`;
}

export function parseGeneratedAiQuizPayload(
  rawText: string,
  expectedCount: number = 5,
): { ok: true; quiz: GeneratedAiQuiz } | { ok: false; error: string } {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Quiz generator returned an empty response. Please try again.' };
  }

  let candidateJson = trimmed;
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    candidateJson = fencedMatch[1].trim();
  } else {
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      candidateJson = trimmed.slice(firstBrace, lastBrace + 1);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidateJson);
  } catch {
    return { ok: false, error: 'Could not read generated quiz format. Please try generating again.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid generated quiz structure.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];

  const questions: GeneratedQuizQuestion[] = [];
  for (let i = 0; i < rawQuestions.length && questions.length < expectedCount; i += 1) {
    const entry = rawQuestions[i];
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const qText = typeof rec.question === 'string' ? cleanFormulaLine(rec.question.trim()) : '';
    const rawOpts = Array.isArray(rec.options)
      ? rec.options
          .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
          .map((o) => cleanFormulaLine(o.trim().replace(/^[A-Da-d][).:\-]\s+/, '')))
      : [];
    const idx =
      typeof rec.correctIndex === 'number' && Number.isInteger(rec.correctIndex)
        ? rec.correctIndex
        : -1;
    const explanation =
      typeof rec.explanation === 'string' && rec.explanation.trim()
        ? cleanFormulaLine(rec.explanation.trim())
        : 'Review the relevant ICMAI provision and computation above.';

    if (!qText || rawOpts.length < 4 || idx < 0 || idx > 3) {
      continue;
    }

    questions.push({
      id: questions.length + 1,
      question: qText,
      options: [rawOpts[0]!, rawOpts[1]!, rawOpts[2]!, rawOpts[3]!],
      correctIndex: idx,
      explanation,
    });
  }

  if (questions.length === 0) {
    return { ok: false, error: 'No valid questions were returned. Please try a slightly broader topic.' };
  }

  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? cleanFormulaLine(obj.title.trim().slice(0, 140))
      : 'AI Practice Quiz';
  const caseScenario =
    typeof obj.caseScenario === 'string' ? cleanFormulaLine(obj.caseScenario.trim()) : '';

  return {
    ok: true,
    quiz: {
      title,
      caseScenario,
      questions,
    },
  };
}
