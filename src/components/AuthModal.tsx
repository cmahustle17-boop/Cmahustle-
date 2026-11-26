import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, UserPlus, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { StudyLevel } from '../data/syllabus';

interface AuthModalProps {
  open: boolean;
  defaultLevel: StudyLevel;
  authBusy: boolean;
  authError: string | null;
  authSuggestNewTab: boolean;
  onDismissError: () => void;
  onSignUp: (input: {
    fullName: string;
    identifier: string;
    password: string;
    level: StudyLevel;
  }) => Promise<User | null>;
  onSignIn: (input: { identifier: string; password: string }) => Promise<User | null>;
  onGoogleSignIn: () => Promise<User | null>;
  onClose: () => void;
}

type AuthMode = 'signup' | 'signin';

export function AuthModal({
  open,
  defaultLevel,
  authBusy,
  authError,
  authSuggestNewTab,
  onDismissError,
  onSignUp,
  onSignIn,
  onGoogleSignIn,
  onClose,
}: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [mode, setMode] = useState<AuthMode>('signup');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [level, setLevel] = useState<StudyLevel>(defaultLevel);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setLevel(defaultLevel);
  }, [defaultLevel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    onDismissError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let signedUser: User | null = null;
    if (mode === 'signup') {
      signedUser = await onSignUp({
        fullName,
        identifier,
        password,
        level,
      });
    } else {
      signedUser = await onSignIn({
        identifier,
        password,
      });
    }
    if (signedUser) {
      setPassword('');
      onClose();
    }
  };

  const handleGoogleClick = () => {
    onDismissError();
    void onGoogleSignIn().then((signedUser) => {
      if (signedUser) {
        onClose();
      }
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100vw-1.5rem)] max-w-md p-0 rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-bg)] text-[var(--ledger-ink)] shadow-xl backdrop:bg-black/60"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--ledger-rule)]">
            <div>
              <h2
                id="auth-modal-title"
                className="font-heading text-xl font-bold text-[var(--ledger-ink)]"
              >
                Student Account
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--ledger-muted)]">
                Create an ID with Name &amp; Password (no Gmail required) or continue with Google.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close student sign-in dialog"
              className="ledger-focus inline-flex items-center justify-center w-9 h-9 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-[var(--ledger-ink)] shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Sign-in mode"
            className="mt-4 grid grid-cols-2 gap-1.5 p-1 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => handleSwitchMode('signup')}
              className={`ledger-focus inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                  : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create New ID</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => handleSwitchMode('signin')}
              className={`ledger-focus inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)]'
                  : 'text-[var(--ledger-ink)] hover:bg-[var(--ledger-surface-hover)]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 px-3.5 py-2.5 rounded-md border border-[var(--ledger-margin-red)] bg-[var(--ledger-surface)] text-xs sm:text-sm text-[var(--ledger-ink)] flex flex-col gap-2"
            >
              <p>{authError}</p>
              {authSuggestNewTab && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ledger-focus self-start inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--ledger-marigold)] text-[#12263A] text-xs font-semibold"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-full-name"
                  className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1"
                >
                  Your Name
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-identifier"
                className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1"
              >
                {mode === 'signup' ? 'Create Username (Gmail optional)' : 'Username or Email'}
              </label>
              <input
                id="auth-identifier"
                type="text"
                required
                autoComplete="username"
                maxLength={160}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. rahul_cma22"
                className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
              />
              {mode === 'signup' && (
                <p className="mt-1 text-[11px] text-[var(--ledger-muted)]">
                  No Gmail needed — pick any simple username like{' '}
                  <span className="font-mono">rahul_cma22</span> (letters, numbers, _, -, .).
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="ledger-focus w-full min-h-[42px] pl-3 pr-10 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="ledger-focus absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-8 h-8 rounded text-[var(--ledger-muted)] hover:text-[var(--ledger-ink)]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <span className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1">
                  CMA Level
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Foundation', 'Intermediate'] as StudyLevel[]).map((lvl) => {
                    const selected = level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setLevel(lvl)}
                        className={`ledger-focus min-h-[38px] px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-[var(--ledger-ink)] text-[var(--ledger-bg)] border-[var(--ledger-ink)]'
                            : 'bg-[var(--ledger-surface)] text-[var(--ledger-ink)] border-[var(--ledger-rule)] hover:bg-[var(--ledger-surface-hover)]'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="ledger-focus w-full min-h-[44px] px-4 py-2.5 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {authBusy
                ? 'Please wait...'
                : mode === 'signup'
                  ? 'Create Student ID'
                  : 'Sign In with Password'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-[var(--ledger-muted)]">
            <span className="h-px flex-1 bg-[var(--ledger-rule)]" />
            <span>OR</span>
            <span className="h-px flex-1 bg-[var(--ledger-rule)]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={authBusy}
            className="ledger-focus w-full min-h-[42px] px-4 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] hover:bg-[var(--ledger-surface-hover)] text-sm font-semibold text-[var(--ledger-ink)] transition-colors disabled:opacity-60"
          >
            Continue with Google
          </button>
        </div>
      )}
    </dialog>
  );
}
