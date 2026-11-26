import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { StudyLevel } from './src/data/syllabus.ts';
import {
  normalizeFullName,
  normalizeSignInIdentifier,
  normalizeUsername,
  suggestUsernameFromName,
  validatePasswordInput,
} from './src/utils/authCredentials.ts';
import { validateFeedbackInput, type ParsedQuizResult } from './src/utils/community.ts';
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  verifyTimingSafeSecret,
  type SignedTokenPayload,
} from './server/authCrypto.ts';
import { CommunityDatabase } from './server/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const db = new CommunityDatabase();

interface AuthenticatedRequest extends Request {
  auth?: SignedTokenPayload;
}

function readBearerToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header) {
    return null;
  }
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function requireAuth(allowedRoles: Array<'student' | 'owner'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = readBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return;
    }
    const payload = verifyAuthToken(token, SESSION_SECRET);
    if (!payload || !allowedRoles.includes(payload.role)) {
      res.status(401).json({ error: 'Your session expired. Please sign in again.' });
      return;
    }
    req.auth = payload;
    next();
  };
}

function parseStudyLevel(value: unknown, fallback: StudyLevel = 'Foundation'): StudyLevel {
  return value === 'Intermediate' ? 'Intermediate' : fallback;
}

function parseValidatedAttempt(body: unknown): {
  ok: true;
  data: {
    quizTitle: string;
    quizFile: string;
    paper: string;
    subjectId: string;
    subSubject: string;
    level: StudyLevel;
    result: ParsedQuizResult;
  };
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid quiz attempt payload.' };
  }
  const raw = body as Record<string, unknown>;
  const quizTitle = typeof raw.quizTitle === 'string' ? raw.quizTitle.trim() : '';
  const quizFile = typeof raw.quizFile === 'string' ? raw.quizFile.trim() : '';
  const paper = typeof raw.paper === 'string' ? raw.paper.trim() : '';
  const subjectId = typeof raw.subjectId === 'string' ? raw.subjectId.trim() : '';
  const subSubject = typeof raw.subSubject === 'string' ? raw.subSubject.trim() : '';
  const level = parseStudyLevel(raw.level);

  const correct = Number(raw.correct);
  const wrong = Number(raw.wrong);
  const skipped = Number(raw.skipped);
  const totalQuestions = Number(raw.totalQuestions);
  const score = Number(raw.score);
  const percentage = Number(raw.percentage);

  if (
    !quizTitle ||
    !quizFile ||
    !paper ||
    !subjectId ||
    !subSubject ||
    !Number.isInteger(totalQuestions) ||
    totalQuestions < 1 ||
    totalQuestions > 2000 ||
    !Number.isInteger(correct) ||
    !Number.isInteger(wrong) ||
    !Number.isInteger(skipped) ||
    correct < 0 ||
    wrong < 0 ||
    skipped < 0 ||
    correct + wrong + skipped !== totalQuestions ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > totalQuestions ||
    !Number.isFinite(percentage) ||
    percentage < 0 ||
    percentage > 100
  ) {
    return { ok: false, error: 'Quiz result fields failed validation.' };
  }

  return {
    ok: true,
    data: {
      quizTitle,
      quizFile,
      paper,
      subjectId,
      subSubject,
      level,
      result: {
        correct,
        wrong,
        skipped,
        totalQuestions,
        score: Math.round(score * 100) / 100,
        percentage: Math.round(percentage * 10) / 10,
      },
    },
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/community', (_req, res) => {
    res.json(db.getCommunitySnapshot());
  });

  app.post('/api/auth/register', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const nameCheck = normalizeFullName(typeof body.fullName === 'string' ? body.fullName : '');
    if (!nameCheck.ok) {
      res.status(400).json({ error: nameCheck.error });
      return;
    }

    const rawUsername =
      typeof body.username === 'string' && body.username.trim()
        ? body.username
        : suggestUsernameFromName(nameCheck.value);
    const usernameCheck = normalizeUsername(rawUsername);
    if (!usernameCheck.ok) {
      res.status(400).json({ error: usernameCheck.error });
      return;
    }

    const passwordCheck = validatePasswordInput(
      typeof body.password === 'string' ? body.password : '',
    );
    if (!passwordCheck.ok) {
      res.status(400).json({ error: passwordCheck.error });
      return;
    }

    const level = parseStudyLevel(body.level);
    const passwordHash = hashPassword(passwordCheck.password);

    const created = db.registerStudent({
      displayName: nameCheck.value,
      username: usernameCheck.username,
      passwordHash,
      level,
    });

    if (!created.ok) {
      res.status(409).json({
        error: `Username "${usernameCheck.username}" is already taken. Try signing in or pick a slightly different username (like ${usernameCheck.username}22).`,
      });
      return;
    }

    const token = signAuthToken({ uid: created.profile.uid, role: 'student' }, SESSION_SECRET);
    res.status(201).json({
      token,
      profile: created.profile,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const idCheck = normalizeSignInIdentifier(
      typeof body.identifier === 'string' ? body.identifier : '',
    );
    if (!idCheck.ok) {
      res.status(400).json({ error: idCheck.error });
      return;
    }

    const passwordCheck = validatePasswordInput(
      typeof body.password === 'string' ? body.password : '',
    );
    if (!passwordCheck.ok) {
      res.status(400).json({ error: passwordCheck.error });
      return;
    }

    const authResult = db.authenticateStudent({
      identifier: idCheck.value,
      password: passwordCheck.password,
      verifyPasswordFn: verifyPassword,
    });

    if (!authResult.ok) {
      if (authResult.code === 'AMBIGUOUS_NAME') {
        res.status(409).json({
          error: 'Multiple students use that name. Enter your unique username to sign in.',
        });
        return;
      }
      res.status(401).json({
        error: 'Incorrect name/username or password. Check your details or create a new ID.',
      });
      return;
    }

    const token = signAuthToken({ uid: authResult.profile.uid, role: 'student' }, SESSION_SECRET);
    res.json({
      token,
      profile: authResult.profile,
    });
  });

  app.get('/api/me', requireAuth(['student']), (req: AuthenticatedRequest, res) => {
    const uid = req.auth!.uid;
    const profile = db.getStudentProfile(uid);
    if (!profile) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    res.json({ profile });
  });

  app.patch('/api/me/level', requireAuth(['student']), (req: AuthenticatedRequest, res) => {
    const uid = req.auth!.uid;
    const levelRaw = (req.body as Record<string, unknown> | undefined)?.level;
    if (levelRaw !== 'Foundation' && levelRaw !== 'Intermediate') {
      res.status(400).json({ error: 'Invalid CMA level.' });
      return;
    }
    const updated = db.updateStudentLevel(uid, levelRaw);
    if (!updated) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    res.json({ profile: updated });
  });

  app.post('/api/attempts', requireAuth(['student']), (req: AuthenticatedRequest, res) => {
    const parsed = parseValidatedAttempt(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const saved = db.recordQuizAttempt(req.auth!.uid, parsed.data);
    if (!saved) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    res.status(201).json({ ok: true });
  });

  app.post('/api/feedback', requireAuth(['student']), (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message : '';
    const rating = Number(body.rating);
    const level = parseStudyLevel(body.level);

    const check = validateFeedbackInput(message, rating);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const created = db.createFeedback(req.auth!.uid, {
      message: check.message,
      rating: check.rating,
      level,
    });
    if (!created) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    res.status(201).json({ feedback: created });
  });

  app.delete('/api/feedback/:id', requireAuth(['student', 'owner']), (req: AuthenticatedRequest, res) => {
    const feedbackId = String(req.params.id ?? '').trim();
    if (!feedbackId) {
      res.status(400).json({ error: 'Missing feedback id.' });
      return;
    }

    const actor = req.auth!;
    const result = db.deleteFeedback(feedbackId, actor.uid, actor.role === 'owner');
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Feedback not found.' });
      return;
    }
    if (result.status === 'forbidden') {
      res.status(403).json({ error: 'You can only delete your own feedback.' });
      return;
    }
    res.json({ ok: true });
  });

  // Owner View passcode configuration & session endpoints
  app.get('/api/admin/status', (_req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const claimedHash = db.getClaimedOwnerHash();
    res.json({
      configured: Boolean(envPasscode),
      claimed: Boolean(envPasscode || claimedHash),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({ error: 'Owner passcode is already configured on the server.' });
      return;
    }

    const passcode = typeof (req.body as Record<string, unknown> | undefined)?.passcode === 'string'
      ? String((req.body as Record<string, unknown>).passcode).trim()
      : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Owner passcode must be between 8 and 128 characters.' });
      return;
    }

    const claimed = db.claimOwnerPasscode(hashPassword(passcode));
    if (!claimed) {
      res.status(409).json({ error: 'Owner passcode has already been claimed. Enter it to unlock.' });
      return;
    }

    const ownerToken = signAuthToken({ uid: 'owner', role: 'owner' }, SESSION_SECRET);
    res.status(201).json({ ownerToken });
  });

  app.post('/api/admin/unlock', (req, res) => {
    const passcode = typeof (req.body as Record<string, unknown> | undefined)?.passcode === 'string'
      ? String((req.body as Record<string, unknown>).passcode).trim()
      : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the owner passcode.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPasscode) {
      valid = verifyTimingSafeSecret(passcode, envPasscode);
    } else {
      const claimedHash = db.getClaimedOwnerHash();
      if (!claimedHash) {
        res.status(409).json({ error: 'Owner passcode has not been set up yet.' });
        return;
      }
      valid = verifyPassword(passcode, claimedHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect owner passcode.' });
      return;
    }

    const ownerToken = signAuthToken({ uid: 'owner', role: 'owner' }, SESSION_SECRET);
    res.json({ ownerToken });
  });

  app.get('/api/admin/students', requireAuth(['owner']), (_req, res) => {
    res.json({ students: db.listAllStudentsForOwner() });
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
