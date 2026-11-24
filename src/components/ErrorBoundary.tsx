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
    let friendly = 'Something went wrong while syncing student records.';
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
      if (parsed?.error) {
        friendly = `Unable to complete database ${parsed.operationType ?? 'operation'}: ${parsed.error}`;
      }
    } catch {
      if (raw) {
        friendly = raw;
      }
    }
    return { hasError: true, message: friendly };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--ledger-bg)] text-[var(--ledger-ink)] px-4">
          <div className="max-w-md w-full rounded-lg border border-[var(--ledger-rule)] bg-[var(--ledger-surface)] p-6">
            <h1 className="font-heading text-xl font-bold">CMA Hustle</h1>
            <p className="mt-2 text-sm text-[var(--ledger-muted)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ledger-focus mt-5 min-h-[44px] px-5 py-2 rounded-md bg-[var(--ledger-marigold)] hover:bg-[var(--ledger-marigold-hover)] text-[#12263A] font-semibold text-sm transition-colors"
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
