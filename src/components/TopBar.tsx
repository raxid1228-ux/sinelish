import React from 'react';
import { Globe, Info, Moon, Sun } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { Language, RecordingStatus, ThemeMode } from '../types/studio';
import { formatFileSize, formatTimecode } from '../utils/studioMath';

interface TopBarProps {
  t: TranslationDictionary;
  language: Language;
  theme: ThemeMode;
  status: RecordingStatus;
  elapsedSec: number;
  autoStopRemainingSec: number | null;
  estimatedBytes: number;
  canvasSize: { width: number; height: number };
  fps: number;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenAbout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  t,
  language,
  theme,
  status,
  elapsedSec,
  autoStopRemainingSec,
  estimatedBytes,
  canvasSize,
  fps,
  onToggleLanguage,
  onToggleTheme,
  onOpenAbout,
}) => {
  const isRecording = status === 'recording';
  const isPaused = status === 'paused';

  return (
    <header className="sticky top-0 z-30 h-14 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 bg-white/85 dark:bg-[#0E1422]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
      {/* Zone 1: Brand Wordmark with subtle Uyghur geometric aperture emblem */}
      <div className="flex items-center gap-2 shrink-0 min-w-0">
        <svg
          width="24"
          height="24"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="2"
            y="2"
            width="28"
            height="28"
            rx="8"
            className="fill-sky-600/15 stroke-sky-500"
            strokeWidth="1.5"
          />
          <polygon
            points="16,6 19.5,12.5 26,16 19.5,19.5 16,26 12.5,19.5 6,16 12.5,12.5"
            className="fill-sky-500/25 stroke-sky-400"
            strokeWidth="1.2"
          />
          <circle cx="16" cy="16" r="3.2" className="fill-rose-500" />
        </svg>
        <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          {t.appName}
        </span>
      </div>

      {/* Zone 2: Live Studio Status Bar (Clean unboxed metadata with tabular figures) */}
      <div
        className="hidden md:flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          {isRecording && (
            <span
              className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse shrink-0"
              aria-hidden="true"
            />
          )}
          <span
            className={`font-semibold ${
              isRecording
                ? 'text-rose-600 dark:text-rose-400'
                : isPaused
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {isRecording
              ? t.recLive
              : isPaused
                ? t.recPaused
                : status === 'countdown'
                  ? t.countdownStatus
                  : t.readyStatus}
          </span>
        </div>

        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          ·
        </span>

        <span dir="ltr" className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
          {formatTimecode(elapsedSec)}
        </span>

        {autoStopRemainingSec !== null && (
          <>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
              ·
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              {t.autoStopRemaining}:{' '}
              <span dir="ltr" className="font-mono-tabular">
                {formatTimecode(Math.ceil(autoStopRemainingSec))}
              </span>
            </span>
          </>
        )}

        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          ·
        </span>

        <span dir="ltr" className="font-mono-tabular text-slate-600 dark:text-slate-400">
          {canvasSize.width}×{canvasSize.height} / {fps}fps
        </span>

        {(isRecording || isPaused) && (
          <>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
              ·
            </span>
            <span dir="ltr" className="font-mono-tabular text-slate-600 dark:text-slate-400">
              ~{formatFileSize(estimatedBytes)}
            </span>
          </>
        )}
      </div>

      {/* Zone 3: Language, Theme, and About Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={language === 'ug' ? 'Switch to English' : 'ئۇيغۇرچىغا ئالماشتۇرۇش'}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span>{t.langSwitch}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
          title={theme === 'dark' ? t.themeLight : t.themeDark}
          className="p-1.5 sm:p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenAbout}
          aria-label={t.aboutBtn}
          title={t.aboutBtn}
          className="inline-flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          <Info className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span className="hidden sm:inline">{t.aboutBtn}</span>
        </button>
      </div>
    </header>
  );
};
