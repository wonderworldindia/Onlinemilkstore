import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--ak-bg)] text-[var(--ak-ink)] p-6">
          <div className="ak-card max-w-md w-full rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--ak-bad-soft)] text-[var(--ak-bad)] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold">
              Kamal Doodh Bhandar — Recovery Screen
            </h1>
            <p className="text-sm text-[var(--ak-ink-muted)] leading-relaxed">
              Something interrupted the screen rendering. Your cart and saved catalog are safe.
            </p>
            <p className="text-xs font-mono-num bg-[var(--ak-surface-alt)] rounded-lg p-2.5 text-[var(--ak-ink-soft)] break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ak-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Reload App
              </button>
              <a
                href="tel:8273591522"
                className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ak-ink)]"
              >
                Call 8273591522
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
