import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Food Basket ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('Quota exceeded')) {
        friendly =
          'Cloud Firestore daily free-tier read quota was reached. Quota resets daily; please try again later or upgrade the Firebase plan.';
      } else if (friendly.startsWith('{')) {
        try {
          const parsed = JSON.parse(friendly) as { error?: string; operationType?: string; path?: string };
          friendly = `Database access error during ${parsed.operationType || 'operation'} on ${parsed.path || 'record'}: ${parsed.error || 'Permission denied'}`;
        } catch {
          // keep original message
        }
      }

      return (
        <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DCE7F3] rounded-2xl p-8 space-y-4 shadow-sm">
            <p className="text-xs font-semibold text-[#0284C7]">Food Basket · Puttur</p>
            <h1 className="font-display text-2xl font-bold text-[#0C1E35]">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#425466] leading-relaxed">{friendly}</p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Reload storefront
              </button>
              <a
                href="tel:+919676936362"
                className="px-4 py-2.5 text-sm font-medium text-[#0C1E35] border border-[#DCE7F3] hover:bg-[#F4F8FC] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Call +91 96769 36362
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
