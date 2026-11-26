import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, UserPlus, X } from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import { suggestUsernameFromName } from '../utils/authCredentials';
import type { UserProfileRecord } from '../utils/community';

interface AuthModalProps {
  open: boolean;
  defaultLevel: StudyLevel;
  authBusy: boolean;
  authError: string | null;
  onDismissError: () => void;
  onSignUp: (input: {
    fullName: string;
    username: string;
    password: string;
    level: StudyLevel;
  }) => Promise<UserProfileRecord | null>;
  onSignIn: (input: { identifier: string; password: string }) => Promise<UserProfileRecord | null>;
  onClose: () => void;
}

type AuthMode = 'signup' | 'signin';

export function AuthModal({
  open,
  defaultLevel,
  authBusy,
  authError,
  onDismissError,
  onSignUp,
  onSignIn,
  onClose,
}: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [mode, setMode] = useState<AuthMode>('signup');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [signInIdentifier, setSignInIdentifier] = useState('');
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

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (!usernameEdited) {
      setUsername(suggestUsernameFromName(value));
    }
  };

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    onDismissError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let signedUser: UserProfileRecord | null = null;
    if (mode === 'signup') {
      signedUser = await onSignUp({
        fullName,
        username,
        password,
        level,
      });
    } else {
      signedUser = await onSignIn({
        identifier: signInIdentifier,
        password,
      });
    }
    if (signedUser) {
      setPassword('');
      onClose();
    }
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
                Apna Name aur Password daal kar ID banayein ya direct login karein.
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
              className="mt-4 px-3.5 py-2.5 rounded-md border border-[var(--ledger-margin-red)] bg-[var(--ledger-surface)] text-xs sm:text-sm text-[var(--ledger-ink)]"
            >
              <p>{authError}</p>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            {mode === 'signup' ? (
              <>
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
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. SIDDHARTHA"
                    className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1"
                  >
                    Student ID / Username
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    required
                    autoComplete="username"
                    maxLength={30}
                    value={username}
                    onChange={(e) => {
                      setUsernameEdited(true);
                      setUsername(e.target.value);
                    }}
                    placeholder="e.g. sidd.12"
                    className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                  />
                  <p className="mt-1 text-[11px] text-[var(--ledger-muted)]">
                    Letters, numbers, _, -, ya dot (.) use karein — kisi email ki zarurat nahi hai.
                  </p>
                </div>
              </>
            ) : (
              <div>
                <label
                  htmlFor="auth-signin-identifier"
                  className="block text-xs font-semibold text-[var(--ledger-ink)] mb-1"
                >
                  Your Name or Username
                </label>
                <input
                  id="auth-signin-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  maxLength={80}
                  value={signInIdentifier}
                  onChange={(e) => setSignInIdentifier(e.target.value)}
                  placeholder="e.g. SIDDHARTHA ya sidd.12"
                  className="ledger-focus w-full min-h-[42px] px-3 py-2 rounded-md border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] text-sm text-[var(--ledger-ink)] placeholder:text-[var(--ledger-muted)]"
                />
              </div>
            )}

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
                  : 'Sign In'}
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
