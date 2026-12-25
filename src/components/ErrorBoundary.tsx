import React from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import { appendLocalLog } from '../utils/localLogger';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    appendLocalLog('ERROR', 'ErrorBoundary', error.message || 'Unhandled UI error');
  }

  render() {
    if (this.state.hasError) {
      const lang = document.documentElement.lang === 'en' ? 'en' : 'ug';
      const t = TRANSLATIONS[lang];
      return (
        <div
          dir={lang === 'ug' ? 'rtl' : 'ltr'}
          className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 p-6"
        >
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#131A2A]/90 border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xl">
            <h1 className="text-xl font-bold mb-3">{t.errorBoundaryTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
              {t.errorBoundaryDesc}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.errorBoundaryReload}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
