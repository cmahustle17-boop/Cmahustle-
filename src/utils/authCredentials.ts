import { DISPLAY_NAME_MAX_LENGTH } from './community';

export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

export function normalizeFullName(
  rawName: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  return { ok: true, value: cleaned.slice(0, DISPLAY_NAME_MAX_LENGTH) };
}

export function suggestUsernameFromName(rawName: string): string {
  const slug = rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, USERNAME_MAX_LENGTH);
  return slug;
}

export function normalizeUsername(
  rawUsername: string,
): { ok: true; username: string } | { ok: false; error: string } {
  const normalized = rawUsername.trim().toLowerCase().replace(/\s+/g, '_');
  if (!normalized) {
    return { ok: false, error: 'Please enter a username (e.g. sidd.12).' };
  }
  if (normalized.length < USERNAME_MIN_LENGTH || normalized.length > USERNAME_MAX_LENGTH) {
    return {
      ok: false,
      error: `Username must be between ${USERNAME_MIN_LENGTH} and ${USERNAME_MAX_LENGTH} characters.`,
    };
  }
  if (
    !USERNAME_PATTERN.test(normalized) ||
    normalized.startsWith('.') ||
    normalized.endsWith('.')
  ) {
    return {
      ok: false,
      error: 'Username can only use letters, numbers, underscore (_), hyphen (-), or dot (.).',
    };
  }
  return { ok: true, username: normalized };
}

export function normalizeSignInIdentifier(
  rawIdentifier: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = rawIdentifier.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { ok: false, error: 'Please enter your name or username.' };
  }
  return { ok: true, value: cleaned.slice(0, 80) };
}

export function validatePasswordInput(
  rawPassword: string,
): { ok: true; password: string } | { ok: false; error: string } {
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
