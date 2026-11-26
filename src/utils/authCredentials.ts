import { DISPLAY_NAME_MAX_LENGTH } from './community';

export const STUDENT_AUTH_DOMAIN = 'student.cmahustle.app';
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeFullName(rawName: string): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  return { ok: true, value: cleaned.slice(0, DISPLAY_NAME_MAX_LENGTH) };
}

export function resolveStudentAuthEmail(
  rawIdentifier: string,
): { ok: true; email: string; isGeneratedUsername: boolean; displayIdentifier: string } | { ok: false; error: string } {
  const trimmed = rawIdentifier.trim().toLowerCase();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a username (e.g. rahul_cma) or email.' };
  }

  if (trimmed.includes('@')) {
    if (!EMAIL_PATTERN.test(trimmed) || trimmed.length > 160) {
      return { ok: false, error: 'Please enter a valid email address or a simple username without @.' };
    }
    return {
      ok: true,
      email: trimmed,
      isGeneratedUsername: trimmed.endsWith(`@${STUDENT_AUTH_DOMAIN}`),
      displayIdentifier: trimmed.endsWith(`@${STUDENT_AUTH_DOMAIN}`)
        ? trimmed.slice(0, -(STUDENT_AUTH_DOMAIN.length + 1))
        : trimmed,
    };
  }

  const normalizedUsername = trimmed.replace(/\s+/g, '_');
  if (normalizedUsername.length < USERNAME_MIN_LENGTH || normalizedUsername.length > USERNAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Username must be between ${USERNAME_MIN_LENGTH} and ${USERNAME_MAX_LENGTH} characters.`,
    };
  }

  if (!USERNAME_PATTERN.test(normalizedUsername) || normalizedUsername.startsWith('.') || normalizedUsername.endsWith('.')) {
    return {
      ok: false,
      error: 'Username can only use letters, numbers, underscore (_), hyphen (-), or dot (.).',
    };
  }

  return {
    ok: true,
    email: `${normalizedUsername}@${STUDENT_AUTH_DOMAIN}`,
    isGeneratedUsername: true,
    displayIdentifier: normalizedUsername,
  };
}

export function validatePasswordInput(rawPassword: string): { ok: true; password: string } | { ok: false; error: string } {
  if (!rawPassword || rawPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (rawPassword.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`,
    };
  }
  return { ok: true, password: rawPassword };
}
