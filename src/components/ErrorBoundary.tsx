import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    let friendly = 'Something went wrong while loading this section. Please reload the page.';
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) {
        friendly = 'Unable to complete this request right now. Please try again shortly.';
      }
    } catch {
      if (raw && !/firestore|firebase|database|authInfo|operationType/i.test(raw)) {
        friendly = raw;
      }
    }
    return { hasError: true, message: friendly };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--studio-bg)] text-[var(--studio-ink)] px-4">
          <div className="max-w-md w-full rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-6 shadow-sm">
            <h1 className="font-heading text-xl font-bold">CMA Hustle</h1>
            <p className="mt-2 text-sm text-[var(--studio-muted)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="studio-focus mt-5 min-h-[44px] px-5 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] font-semibold text-sm transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
