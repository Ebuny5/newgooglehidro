import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, RotateCcw, Home, Sparkles, CloudOff } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="relative min-h-screen overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-indigo-50 via-sky-50 to-teal-50">
          {/* Soft decorative background glows */}
          <div aria-hidden="true" className="pointer-events-none fixed -top-24 -left-24 w-72 h-72 rounded-full bg-indigo-300/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none fixed -bottom-24 -right-24 w-80 h-80 rounded-full bg-teal-300/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none fixed top-1/3 right-1/4 w-56 h-56 rounded-full bg-violet-200/30 blur-3xl" />

          <div className="relative w-full max-w-md rounded-3xl overflow-hidden bg-white/90 backdrop-blur-md border border-white shadow-[0_24px_60px_-18px_rgba(79,70,229,0.28)]">
            {/* Colorful top accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-teal-400" />

            <div className="p-6 sm:p-8 text-center space-y-5">
              {/* Brand pill */}
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-3 py-1 rounded-full">
                  <Sparkles className="h-3 w-3 text-teal-600" /> HidroAlly Care
                </span>
              </div>

              {/* Luminous icon badge */}
              <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                <div aria-hidden="true" className="absolute inset-0 rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-teal-400 opacity-15 rotate-6" />
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-teal-500 shadow-lg shadow-indigo-500/30 flex items-center justify-center">
                  <CloudOff className="h-7 w-7 text-white" />
                </div>
              </div>

              {/* Friendly copy */}
              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  Something went wrong
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
                  We hit a temporary bump while loading this screen. Your saved data is safe — try again or refresh to get right back in.
                </p>
              </div>

              {/* Subtle error detail chip */}
              {this.state.error?.message && (
                <div className="rounded-2xl bg-gradient-to-r from-slate-50 via-indigo-50/60 to-slate-50 border border-indigo-100/90 px-4 py-3 text-left">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 mb-1">
                    Details
                  </p>
                  <p className="text-xs font-mono text-slate-700 break-words leading-relaxed">
                    {this.state.error.message}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 hover:from-indigo-500 hover:via-violet-500 hover:to-teal-400 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={this.handleReload}
                    className="py-3 px-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/70 text-indigo-900 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reload Page
                  </button>
                  <button
                    type="button"
                    onClick={this.handleGoHome}
                    className="py-3 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/70 text-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Go Home
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;