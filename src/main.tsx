import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps Platform quota event listener
(window as any).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

// Global error handlers to prevent unhandled rejections from bubbling as uncaught crashes
window.addEventListener('unhandledrejection', (event) => {
  console.warn('[Global Unhandled Rejection Caught]:', event.reason);
  event.preventDefault();
});

window.addEventListener('error', (event) => {
  console.warn('[Global Error Caught]:', event.error || event.message);
});

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('[ErrorBoundary caught error]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fffaf0] flex items-center justify-center p-6 text-center font-['Be_Vietnam_Pro']">
          <div className="max-w-md bg-white p-8 rounded-3xl shadow-xl border border-[#dec0b9]/40 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-3xl">soup_kitchen</span>
            </div>
            <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-xl text-[#001f29]">
              Dada Kitchen
            </h2>
            <p className="text-sm text-[#57423d]">
              Une légère interruption est survenue lors du chargement. Cliquez ci-dessous pour recharger l'application en toute sécurité.
            </p>
            <button
              onClick={this.handleReset}
              className="px-6 py-3 bg-[#e65100] text-white font-['Plus_Jakarta_Sans'] font-bold rounded-xl shadow-md hover:bg-[#d44800] transition-colors cursor-pointer"
            >
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

