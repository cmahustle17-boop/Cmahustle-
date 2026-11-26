export interface AuthErrorContext {
  hostname?: string;
  inIframe?: boolean;
  method?: 'google' | 'password';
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
  const method = context.method ?? 'google';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      silent: true,
      code,
      message: '',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/email-already-in-use') {
    return {
      silent: false,
      code,
      message: 'This username or email is already registered. Switch to Sign In and enter your password.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      silent: false,
      code,
      message: 'Incorrect username/email or password. Check your details or create a new ID.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/weak-password') {
    return {
      silent: false,
      code,
      message: 'Password is too weak. Please use at least 6 characters.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/invalid-email') {
    return {
      silent: false,
      code,
      message: 'Enter a valid username (letters/numbers without spaces) or email address.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/too-many-requests') {
    return {
      silent: false,
      code,
      message: 'Too many sign-in attempts. Wait a moment and try again.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/popup-blocked') {
    return {
      silent: false,
      code,
      message: inIframe
        ? 'Your browser blocked the Google Sign-In popup inside this embedded preview. Use Username & Password below, or open in a new tab.'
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
      message: `Google Sign-In is not enabled for ${domainLabel} yet. Use Name & Password below (no Gmail needed), or add ${domainLabel} in Firebase Console → Authentication → Settings → Authorized domains.`,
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
        ? 'Browser storage or third-party cookies are restricted in this embedded frame. Use Username & Password or open the app in a new tab.'
        : 'Browser storage is restricted in this tab. Enable cookies/storage or open in a regular browser window to sign in.',
      suggestNewTab: inIframe,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/operation-not-allowed') {
    return {
      silent: false,
      code,
      message:
        method === 'password'
          ? 'Name & Password sign-in needs to be enabled once in Firebase Console → Authentication → Sign-in method → Email/Password.'
          : 'Google Sign-In provider is not enabled in Firebase Authentication settings.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      silent: false,
      code,
      message: 'Network error while contacting authentication service. Check your internet connection and try again.',
      suggestNewTab: false,
      allowRedirectFallback: false,
    };
  }

  const fallbackText =
    error instanceof Error && error.message.trim()
      ? error.message.trim()
      : 'Unable to complete sign-in right now. Please try again.';

  return {
    silent: false,
    code,
    message: code ? `${fallbackText} (${code})` : fallbackText,
    suggestNewTab: method === 'google' && inIframe,
    allowRedirectFallback: false,
  };
}
