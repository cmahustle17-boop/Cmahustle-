export interface AuthErrorContext {
  hostname?: string;
  inIframe?: boolean;
}

export interface ParsedAuthFeedback {
  silent: boolean;
  code: string | null;
  message: string;
  suggestNewTab: boolean;
  allowRedirectFallback: boolean;
}

export function extractFirebaseAuthCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.trim()) {
      return code.trim();
    }
  }
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const match = raw.match(/\((auth\/[a-z0-9-]+)\)/i) ?? raw.match(/(auth\/[a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

export function parseAuthError(
  error: unknown,
  context: AuthErrorContext = {},
): ParsedAuthFeedback {
  const code = extractFirebaseAuthCode(error);
  const inIframe = Boolean(context.inIframe);
  const hostname = context.hostname?.trim();

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      silent: true,
      code,
      message: '',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/popup-blocked') {
    return {
      silent: false,
      code,
      message: inIframe
        ? 'Your browser blocked the Google Sign-In popup inside this embedded preview. Allow popups or open the app in a new tab to sign in.'
        : 'Your browser blocked the Google Sign-In popup. Redirecting to Google Sign-In...',
      suggestNewTab: inIframe,
      allowRedirectFallback: !inIframe,
    };
  }

  if (code === 'auth/unauthorized-domain') {
    const domainLabel = hostname ? `"${hostname}"` : 'this domain';
    return {
      silent: false,
      code,
      message: `Google Sign-In is not enabled for ${domainLabel} yet. Add ${domainLabel} under Firebase Console → Authentication → Settings → Authorized domains, or open the hosted app URL.`,
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return {
      silent: false,
      code,
      message: inIframe
        ? 'Browser storage or third-party cookies are restricted in this embedded frame. Open the app in a new tab to complete Google Sign-In.'
        : 'Browser storage is restricted in this tab. Enable cookies/storage or open in a regular browser window to sign in.',
      suggestNewTab: inIframe,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/operation-not-allowed') {
    return {
      silent: false,
      code,
      message: 'Google Sign-In provider is not enabled in Firebase Authentication settings.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      silent: false,
      code,
      message: 'Network error while contacting Google Sign-In. Check your internet connection and try again.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  const fallbackText =
    error instanceof Error && error.message.trim()
      ? error.message.trim()
      : 'Unable to complete Google Sign-In right now. Please try again.';

  return {
    silent: false,
    code,
    message: code ? `${fallbackText} (${code})` : fallbackText,
    suggestNewTab: inIframe,
    allowRedirectFallback: false,
  };
}
