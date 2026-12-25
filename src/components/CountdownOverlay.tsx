import React from 'react';
import { TranslationDictionary } from '../i18n/translations';

interface CountdownOverlayProps {
  t: TranslationDictionary;
  countdownValue: number | null;
}

export const CountdownOverlay: React.FC<CountdownOverlayProps> = ({ t, countdownValue }) => {
  if (countdownValue === null || countdownValue <= 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="assertive"
      data-testid="countdown-overlay"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 p-6 bg-slate-950/80 backdrop-blur-md select-none"
    >
      <div className="relative flex items-center justify-center">
        {/* Animated outer pulse ring */}
        <div
          className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full border-4 border-rose-500/40 animate-ping"
          style={{ animationDuration: '1s' }}
          aria-hidden="true"
        />
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-rose-600/20 border-4 border-rose-500 shadow-2xl shadow-rose-600/40 flex items-center justify-center">
          <span
            dir="ltr"
            className="text-7xl sm:text-8xl font-extrabold font-mono-tabular text-white tracking-tight"
          >
            {countdownValue}
          </span>
        </div>
      </div>

      <p className="text-sm sm:text-base font-semibold text-slate-200 text-center max-w-md leading-relaxed">
        {t.countdownHintF10}
      </p>
    </div>
  );
};
