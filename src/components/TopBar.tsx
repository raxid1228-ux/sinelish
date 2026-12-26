import React from 'react';
import { Globe, Info, Minimize2, Minus, Moon, Square, Sun, X } from 'lucide-react';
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
  onCompactMode: () => void;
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
  onCompactMode,
  onToggleLanguage,
  onToggleTheme,
  onOpenAbout,
}) => {
  const isRecording = status === 'recording';
  const isPaused = status === 'paused';
  const isDesktop = Boolean(window.proScreenDesktop?.isDesktop);

  return (
    <header className="desktop-drag sticky top-0 z-30 h-14 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 bg-white/85 dark:bg-[#0E1422]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
      {/* Zone 1: Brand Wordmark with custom UyghurAI app icon */}
      <div className="flex items-center gap-2 shrink-0 min-w-0">
        <img
          src="./app-icon.png"
          alt={t.appName}
          className="w-7 h-7 rounded-lg object-cover shadow-xs shrink-0"
        />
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

      {/* Zone 3: Compact Mode, Language, Theme, About & Frameless Desktop Window Controls */}
      <div className="desktop-no-drag flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          data-testid="compact-mode-btn"
          onClick={onCompactMode}
          aria-label={t.compactModeBtn}
          title={t.compactModeBtn}
          className="inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          <Minimize2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-600 dark:text-sky-400" />
          <span className="hidden md:inline">{t.compactModeBtn}</span>
        </button>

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

        {isDesktop && (
          <div className="flex items-center gap-1 ps-2 ms-1 border-s border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => window.proScreenDesktop?.windowControl?.('minimize')}
              aria-label="Minimize"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.proScreenDesktop?.windowControl?.('toggle-maximize')}
              aria-label="Maximize"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => window.proScreenDesktop?.windowControl?.('close')}
              aria-label="Close"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
