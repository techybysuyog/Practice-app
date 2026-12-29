import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught application error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading your bakery ledger.';
      let detail = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          if (parsed.error.toLowerCase().includes('quota exceeded')) {
            friendly = 'Daily database quota has been reached. Quota resets at midnight Pacific.';
          } else if (parsed.error.toLowerCase().includes('permission')) {
            friendly = 'Access was denied for this database operation. Please verify you are signed in with a verified email.';
          }
          detail = `${parsed.operationType || 'operation'} on ${parsed.path || 'database'}: ${parsed.error}`;
        }
      } catch {
        // Plain error string
      }

      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-xl p-6">
            <div className="flex items-center gap-3 text-red-700 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-xl font-semibold text-zinc-900">Unable to load view</h1>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed mb-4">{friendly}</p>
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 mb-5 overflow-x-auto">
              <code className="font-mono text-xs text-zinc-600 break-words">{detail}</code>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
