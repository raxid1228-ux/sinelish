import React from 'react';
import {
  Camera,
  ChevronDown,
  Circle,
  Crop,
  Film,
  Flag,
  Globe,
  GripHorizontal,
  Info,
  Maximize2,
  Mic,
  MicOff,
  Minus,
  Monitor,
  MonitorOff,
  Moon,
  Pause,
  Play,
  Square,
  Sun,
  Timer,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import {
  CaptureMode,
  CountdownOption,
  Language,
  RecordingStatus,
  ThemeMode,
} from '../types/studio';
import { formatTimecode } from '../utils/studioMath';

interface CompactStudioBarProps {
  t: TranslationDictionary;
  language: Language;
  theme: ThemeMode;
  status: RecordingStatus;
  captureMode: CaptureMode;
  hasLiveScreen: boolean;
  hasLiveWebcam: boolean;
  hasLiveMic: boolean;
  hasActiveSource: boolean;
  regionEnabled: boolean;
  elapsedSec: number;
  autoStopRemainingSec: number | null;
  vuLevel: number;
  countdown: CountdownOption;
  canvasSize: { width: number; height: number };
  fps: number;
  clipsCount: number;
  markersCount: number;
  onSelectScreen: () => void;
  onSelectRegionFlow: () => void;
  onStartWebcamOnly: () => void;
  onStopAllSources: () => void;
  onToggleMic: () => void;
  onToggleWebcam: () => void;
  onChangeCountdown: (c: CountdownOption) => void;
  onStartRecording: () => void;
  onPauseOrResume: () => void;
  onStopRecording: () => void;
  onDiscardRecording: () => void;
  onAddMarker: () => void;
  onExpandToFull: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenAbout: () => void;
}

/**
 * Handcrafted offline inline SVG Hotan Adlas (ئەتلەس) woven silk border strip.
 */
const UyghurAdlasRibbon: React.FC<{ heightClass?: string }> = ({ heightClass = 'h-1.5' }) => (
  <div className={`w-full ${heightClass} overflow-hidden relative shrink-0`} aria-hidden="true">
    <svg className="w-full h-full block" preserveAspectRatio="none" viewBox="0 0 800 12">
      <defs>
        <pattern id="uyghur-adlas-weave" width="40" height="12" patternUnits="userSpaceOnUse">
          <rect width="40" height="12" fill="#0B3B8C" />
          <polygon points="0,6 10,0 20,6 10,12" fill="#C81E3A" />
          <polygon points="20,6 30,0 40,6 30,12" fill="#0E5AA7" />
          <polygon points="10,2 15,6 10,10 5,6" fill="#F3C95B" />
          <polygon points="30,2 35,6 30,10 25,6" fill="#F3C95B" />
          <polygon points="10,4.2 12.2,6 10,7.8 7.8,6" fill="#FFF8E7" />
          <polygon points="30,4.2 32.2,6 30,7.8 27.8,6" fill="#FFF8E7" />
          <polygon points="20,3 22.5,6 20,9 17.5,6" fill="#38BDF8" />
          <polygon points="0,3 2.5,6 0,9" fill="#38BDF8" />
          <polygon points="40,3 40,9 37.5,6" fill="#38BDF8" />
        </pattern>
      </defs>
      <rect width="800" height="12" fill="url(#uyghur-adlas-weave)" />
      <rect y="10.8" width="800" height="1.2" fill="#E5B94C" fillOpacity="0.85" />
    </svg>
  </div>
);

/**
 * Subtle Kashgar 8-pointed star & octagonal Girih geometric lattice backdrop (web preview only).
 */
const UyghurGirihBackdrop: React.FC = () => (
  <svg
    className="pointer-events-none fixed inset-0 w-full h-full opacity-[0.06] dark:opacity-[0.075]"
    aria-hidden="true"
  >
    <defs>
      <pattern id="uyghur-girih-lattice" width="96" height="96" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <polygon points="48,4 78,18 92,48 78,78 48,92 18,78 4,48 18,18" />
          <polygon points="48,14 58,38 82,48 58,58 48,82 38,58 14,48 38,38" />
          <polygon points="48,32 60,48 48,64 36,48" />
          <path d="M0,0 L18,18 M96,0 L78,18 M0,96 L18,78 M96,96 L78,78" />
        </g>
      </pattern>
    </defs>
    <rect
      width="100%"
      height="100%"
      className="text-[#8E6518] dark:text-[#E5B94C]"
      fill="url(#uyghur-girih-lattice)"
    />
  </svg>
);

/**
 * Fine burnished gold corner brackets echoing the app icon viewfinder & Kashgar woodwork.
 */
const GoldCornerOrnament: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const posClasses = {
    tl: 'top-2 left-2',
    tr: 'top-2 right-2 scale-x-[-1]',
    bl: 'bottom-2 left-2 scale-y-[-1]',
    br: 'bottom-2 right-2 scale-[-1]',
  }[position];

  return (
    <svg
      className={`pointer-events-none absolute ${posClasses} w-3.5 h-3.5 text-[#C8962E]/70 dark:text-[#F0C860]/65`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 14V4C2 2.89543 2.89543 2 4 2H14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.2" fill="currentColor" />
    </svg>
  );
};

export const CompactStudioBar: React.FC<CompactStudioBarProps> = ({
  t,
  language,
  theme,
  status,
  captureMode,
  hasLiveScreen,
  hasLiveWebcam,
  hasLiveMic,
  hasActiveSource,
  regionEnabled,
  elapsedSec,
  autoStopRemainingSec,
  vuLevel,
  countdown,
  canvasSize,
  fps,
  clipsCount,
  markersCount,
  onSelectScreen,
  onSelectRegionFlow,
  onStartWebcamOnly,
  onStopAllSources,
  onToggleMic,
  onToggleWebcam,
  onChangeCountdown,
  onStartRecording,
  onPauseOrResume,
  onStopRecording,
  onDiscardRecording,
  onAddMarker,
  onExpandToFull,
  onToggleLanguage,
  onToggleTheme,
  onOpenAbout,
}) => {
  const isRecording = status === 'recording';
  const isPaused = status === 'paused';
  const isActive = isRecording || isPaused;
  const isDesktop = Boolean(window.proScreenDesktop?.isDesktop);

  // Ultra-sleek floating mini recording capsule (stays off Windows Taskbar; supports 1-click hide to System Tray)
  if (isActive) {
    return (
      <div
        data-testid="compact-recording-bar"
        className={`min-h-screen w-full flex items-center justify-center relative overflow-hidden ${
          isDesktop ? 'p-1.5 bg-transparent' : 'p-3 bg-[#F6F1E5] dark:bg-[#050C1D]'
        }`}
      >
        {!isDesktop && <UyghurGirihBackdrop />}
        <div className="desktop-drag relative z-10 w-full max-w-[560px] rounded-full bg-[#FFFDF8]/95 dark:bg-[#091735]/95 backdrop-blur-xl border border-[#C8962E]/55 dark:border-[#E5B94C]/50 shadow-[0_14px_38px_rgba(4,12,32,0.45)] overflow-hidden">
          <UyghurAdlasRibbon heightClass="h-1" />
          <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
            {/* Live Status + Timecode + Mini VU */}
            <div className="flex items-center gap-2.5">
              <div className="p-[1.5px] rounded-full bg-gradient-to-br from-[#F3D377] via-[#D9A73B] to-[#9E7018] shrink-0">
                <img
                  src="./app-icon.png"
                  alt={t.compactTitle}
                  className="w-7 h-7 rounded-full object-cover block"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    isRecording ? 'bg-rose-600 animate-pulse' : 'bg-amber-500'
                  }`}
                  aria-hidden="true"
                />
                <span
                  dir="ltr"
                  className="font-mono-tabular text-sm font-bold text-[#0B1D42] dark:text-[#FFF8E7]"
                >
                  {formatTimecode(elapsedSec)}
                </span>
              </div>

              {autoStopRemainingSec !== null && (
                <span
                  dir="ltr"
                  className="font-mono-tabular text-[11px] font-semibold text-amber-700 dark:text-amber-300"
                >
                  -{formatTimecode(Math.ceil(autoStopRemainingSec))}
                </span>
              )}

              {/* Compact Live VU Bar */}
              <div
                className="hidden sm:block w-12 h-1.5 rounded-full bg-[#E8DFC8] dark:bg-[#132957] overflow-hidden"
                title={t.liveMeterLabel}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    width: `${vuLevel}%`,
                    background: vuLevel > 80 ? '#DC263F' : vuLevel > 50 ? '#E5B94C' : '#10B981',
                  }}
                />
              </div>
            </div>

            {/* Recording Controls */}
            <div className="desktop-no-drag flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPauseOrResume}
                title={isPaused ? t.resumeRecording : t.pauseRecording}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 border border-[#D9A73B]/45 cursor-pointer whitespace-nowrap"
              >
                {isPaused ? (
                  <Play className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={onAddMarker}
                title={`${t.addMarkerBtn} (Alt+K)`}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full text-xs font-semibold bg-[#0E4DA4]/12 hover:bg-[#0E4DA4]/22 text-[#0B3B8C] dark:text-sky-300 border border-[#0E4DA4]/30 dark:border-sky-400/35 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {markersCount > 0 && (
                  <span dir="ltr" className="font-mono-tabular">
                    {markersCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onStopRecording}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-b from-[#DC263F] to-[#B5122A] hover:from-[#EA324B] hover:to-[#C81833] text-white border border-[#F3C95B]/55 shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{t.stopRecording}</span>
                <kbd
                  dir="ltr"
                  className="px-1.5 py-0.5 rounded-full bg-black/25 text-[10px] font-mono-tabular text-[#FFF3CF]"
                >
                  F10
                </kbd>
              </button>

              <button
                type="button"
                onClick={onDiscardRecording}
                aria-label={t.discardRecording}
                title={t.discardRecording}
                className="p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[#F3EBD8] dark:hover:bg-[#132957] border border-[#D9C79E]/70 dark:border-[#233E75] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {isDesktop && (
                <button
                  type="button"
                  onClick={() => window.proScreenDesktop?.windowControl?.('hide-to-tray')}
                  aria-label={t.hideToTrayBtn}
                  title={t.hideToTrayBtn}
                  className="p-1.5 rounded-full text-[#0B3B8C] dark:text-[#F0C860] hover:bg-[#F3EBD8] dark:hover:bg-[#132957] border border-[#D9C79E]/70 dark:border-[#233E75] cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onExpandToFull}
                aria-label={t.expandStudioBtn}
                title={t.expandStudioBtn}
                className="p-1.5 rounded-full text-[#0B3B8C] dark:text-[#F0C860] hover:bg-[#F3EBD8] dark:hover:bg-[#132957] border border-[#D9C79E]/70 dark:border-[#233E75] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Modern Frameless Floating Mini HUD — Uyghur National Craftsmanship
  const activeSourceStatus = hasLiveScreen
    ? regionEnabled
      ? `${t.screenActive} · ${t.regionActiveLabel}`
      : t.screenActive
    : captureMode === 'webcam-only' && hasLiveWebcam
      ? t.webcamOnlyActive
      : null;

  return (
    <div
      data-testid="compact-studio-bar"
      className={`min-h-screen w-full flex flex-col items-center justify-center text-[#0D1E40] dark:text-[#F8F4EA] relative overflow-hidden ${
        isDesktop ? 'p-2 bg-transparent' : 'p-4 sm:p-6 bg-[#F6F1E5] dark:bg-[#050C1D]'
      }`}
    >
      {/* Subtle traditional Uyghur Girih lattice backdrop in browser preview; transparent floating over OS desktop in Electron */}
      {!isDesktop && (
        <>
          <UyghurGirihBackdrop />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_46%,rgba(14,77,164,0.13),transparent_70%)] dark:bg-[radial-gradient(ellipse_55%_45%_at_50%_46%,rgba(24,96,196,0.24),transparent_70%)]"
          />
        </>
      )}

      {/* Sleek Floating Mini Dock Frame */}
      <div className="relative z-10 w-full max-w-[740px] rounded-[24px] bg-gradient-to-b from-[#FFFDF8]/96 to-[#FAF4E6]/96 dark:from-[#0B1B3E]/96 dark:to-[#07122B]/96 backdrop-blur-xl border border-[#C8962E]/55 dark:border-[#E5B94C]/45 shadow-[0_22px_54px_rgba(6,16,42,0.22)] dark:shadow-[0_26px_64px_rgba(2,7,20,0.78)] overflow-hidden">
        {/* Top Woven Hotan Adlas Silk Ribbon (also serves as drag edge) */}
        <div className="desktop-drag">
          <UyghurAdlasRibbon heightClass="h-1.5" />
        </div>

        <div className="relative">
          <GoldCornerOrnament position="tl" />
          <GoldCornerOrnament position="tr" />
          <GoldCornerOrnament position="bl" />
          <GoldCornerOrnament position="br" />

          {/* Floating Draggable Mini Header Bar */}
          <div className="desktop-drag px-6 pt-3.5 pb-3 border-b border-[#D8C394]/55 dark:border-[#E5B94C]/20 flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-[#0E4DA4]/[0.04] via-transparent to-[#C8962E]/[0.06] dark:from-[#163A7A]/35 dark:via-transparent dark:to-[#E5B94C]/[0.05]">
            {/* Drag Handle + Brand Emblem + Crisp Title */}
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <GripHorizontal
                className="w-4 h-4 text-[#B68A2E]/60 dark:text-[#E5B94C]/50 shrink-0 hidden sm:block"
                aria-hidden="true"
              />
              <div className="p-[2px] rounded-xl bg-gradient-to-br from-[#F7DE8C] via-[#D9A73B] to-[#996B14] shadow-[0_4px_12px_rgba(200,150,46,0.28)] shrink-0">
                <img
                  src="./app-icon.png"
                  alt={t.compactTitle}
                  className="w-9 h-9 rounded-[10px] object-cover block"
                />
              </div>

              <div className="flex flex-col gap-0.5 min-w-0">
                <h1 className="text-[15px] sm:text-base font-bold tracking-normal leading-snug text-[#0B1D42] dark:text-[#FFF9EC]">
                  {t.compactTitle}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#5B6882] dark:text-[#A9BCD8]">
                  <span dir="ltr" className="font-mono-tabular font-medium">
                    {canvasSize.width}×{canvasSize.height} · {fps}fps
                  </span>
                  {activeSourceStatus && (
                    <>
                      <span aria-hidden="true" className="text-[#C8962E] dark:text-[#E5B94C]">
                        ✦
                      </span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        {activeSourceStatus}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Controls (no-drag) */}
            <div className="desktop-no-drag flex items-center gap-1.5 shrink-0">
              {clipsCount > 0 && (
                <button
                  type="button"
                  onClick={onExpandToFull}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-600/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>
                    {clipsCount} {t.clipsCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleLanguage}
                aria-label={language === 'ug' ? 'Switch to English' : 'ئۇيغۇرچىغا ئالماشتۇرۇش'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#163060] dark:text-[#E8EEF8] bg-[#F3EBD8]/85 hover:bg-[#EAE0C8] dark:bg-[#112652]/90 dark:hover:bg-[#18346D] border border-[#D4BC88]/70 dark:border-[#2A4A8A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-[#0E5AA7] dark:text-[#60B6FF]" />
                <span>{t.langSwitch}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
                title={theme === 'dark' ? t.themeLight : t.themeDark}
                className="p-1.5 rounded-full text-[#8A6112] dark:text-[#F0C860] bg-[#F3EBD8]/85 hover:bg-[#EAE0C8] dark:bg-[#112652]/90 dark:hover:bg-[#18346D] border border-[#D4BC88]/70 dark:border-[#2A4A8A] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={onOpenAbout}
                aria-label={t.aboutBtn}
                title={t.aboutBtn}
                className="p-1.5 rounded-full text-[#163060] dark:text-[#CBD9F0] bg-[#F3EBD8]/85 hover:bg-[#EAE0C8] dark:bg-[#112652]/90 dark:hover:bg-[#18346D] border border-[#D4BC88]/70 dark:border-[#2A4A8A] transition-colors cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                data-testid="expand-studio-btn"
                onClick={onExpandToFull}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-b from-[#1662C4] to-[#0B4394] hover:from-[#1D70DA] hover:to-[#0F52B0] text-white border border-[#F3C95B]/45 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{t.expandStudioBtn}</span>
              </button>

              {/* Frameless Electron Window Controls (only rendered inside desktop app) */}
              {isDesktop && (
                <div className="flex items-center gap-1 ps-1 ms-0.5 border-s border-[#D8C394]/60 dark:border-[#E5B94C]/25">
                  <button
                    type="button"
                    onClick={() => window.proScreenDesktop?.windowControl?.('hide-to-tray')}
                    aria-label={t.hideToTrayBtn}
                    title={t.hideToTrayBtn}
                    className="p-1.5 rounded-full text-[#4B5A78] dark:text-[#9CB3D4] hover:bg-[#EAE0C8] dark:hover:bg-[#18346D] transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.proScreenDesktop?.windowControl?.('close')}
                    aria-label="Close"
                    title="Close"
                    className="p-1.5 rounded-full text-[#4B5A78] dark:text-[#9CB3D4] hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sleek Floating Mini Body */}
          <div className="desktop-no-drag px-5 sm:px-6 py-3.5 space-y-3">
            {/* Row 1: 3 Compact Jewel Capture Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                data-testid="compact-screen-btn"
                onClick={onSelectScreen}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-start transition-all duration-150 cursor-pointer ${
                  hasLiveScreen && !regionEnabled
                    ? 'bg-[#0E5AA7]/14 dark:bg-[#143A78]/85 border-[#0E5AA7] dark:border-[#60B6FF] shadow-sm'
                    : 'bg-[#FBF6EB]/90 hover:bg-[#F4EBD6] dark:bg-[#0E214A]/75 dark:hover:bg-[#132C60]/95 border-[#DECBA1]/80 dark:border-[#244178] hover:border-[#C8962E] dark:hover:border-[#E5B94C]/70'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0EA5E9]/20 to-[#0B4DA2]/25 border border-[#38BDF8]/40 flex items-center justify-center text-[#0369A1] dark:text-[#56C2FF] shrink-0 group-hover:scale-[1.03] transition-transform">
                  <Monitor className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0B1D42] dark:text-[#FFF9EC] leading-snug">
                    {t.captureFullScreenTitle}
                  </div>
                  <div className="text-[11px] text-[#5B6882] dark:text-[#9CB3D4] mt-0.5">
                    {hasLiveScreen && !regionEnabled ? t.screenActive : t.selectScreen}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="compact-region-btn"
                onClick={onSelectRegionFlow}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-start transition-all duration-150 cursor-pointer ${
                  hasLiveScreen && regionEnabled
                    ? 'bg-emerald-600/14 dark:bg-emerald-900/40 border-emerald-600 dark:border-emerald-400 shadow-sm'
                    : 'bg-[#FBF6EB]/90 hover:bg-[#F4EBD6] dark:bg-[#0E214A]/75 dark:hover:bg-[#132C60]/95 border-[#DECBA1]/80 dark:border-[#244178] hover:border-[#C8962E] dark:hover:border-[#E5B94C]/70'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-700/25 border border-emerald-400/40 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0 group-hover:scale-[1.03] transition-transform">
                  <Crop className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0B1D42] dark:text-[#FFF9EC] leading-snug">
                    {t.captureRegionTitle}
                  </div>
                  <div className="text-[11px] text-[#5B6882] dark:text-[#9CB3D4] mt-0.5">
                    {hasLiveScreen && regionEnabled ? t.regionActiveLabel : t.regionEditBtn}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="compact-webcam-btn"
                onClick={onStartWebcamOnly}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-start transition-all duration-150 cursor-pointer ${
                  captureMode === 'webcam-only' && hasLiveWebcam
                    ? 'bg-amber-500/15 dark:bg-amber-500/20 border-[#C8962E] dark:border-[#F0C860] shadow-sm'
                    : 'bg-[#FBF6EB]/90 hover:bg-[#F4EBD6] dark:bg-[#0E214A]/75 dark:hover:bg-[#132C60]/95 border-[#DECBA1]/80 dark:border-[#244178] hover:border-[#C8962E] dark:hover:border-[#E5B94C]/70'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F3C95B]/25 to-[#B87E14]/25 border border-[#E5B94C]/45 flex items-center justify-center text-[#9E6E10] dark:text-[#F5CF6B] shrink-0 group-hover:scale-[1.03] transition-transform">
                  <Video className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0B1D42] dark:text-[#FFF9EC] leading-snug">
                    {t.captureWebcamOnlyTitle}
                  </div>
                  <div className="text-[11px] text-[#5B6882] dark:text-[#9CB3D4] mt-0.5">
                    {captureMode === 'webcam-only' && hasLiveWebcam
                      ? t.webcamOnlyActive
                      : t.enableWebcam}
                  </div>
                </div>
              </button>
            </div>

            {/* Row 2: Quick Toggles + Primary Pomegranate-Crimson & Gold Start CTA */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-pressed={hasLiveMic}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    hasLiveMic
                      ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/50'
                      : 'bg-[#F5ECD9]/85 hover:bg-[#ECE0C6] dark:bg-[#102450] dark:hover:bg-[#163066] text-[#17305F] dark:text-[#DDE7F7] border-[#D6C191]/80 dark:border-[#274682]'
                  }`}
                >
                  {hasLiveMic ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  <span>{t.micLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleWebcam}
                  aria-pressed={hasLiveWebcam}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    hasLiveWebcam
                      ? 'bg-[#0E5AA7]/15 text-[#0B4394] dark:text-sky-200 border-[#38BDF8]/55'
                      : 'bg-[#F5ECD9]/85 hover:bg-[#ECE0C6] dark:bg-[#102450] dark:hover:bg-[#163066] text-[#17305F] dark:text-[#DDE7F7] border-[#D6C191]/80 dark:border-[#274682]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>PiP</span>
                </button>

                {hasActiveSource && (
                  <button
                    type="button"
                    onClick={onStopAllSources}
                    title={t.stopScreen}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#F5ECD9]/85 hover:bg-[#ECE0C6] dark:bg-[#102450] dark:hover:bg-[#163066] text-[#17305F] dark:text-[#DDE7F7] border border-[#D6C191]/80 dark:border-[#274682] cursor-pointer whitespace-nowrap"
                  >
                    <MonitorOff className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    <span className="hidden sm:inline">{t.stopScreen}</span>
                  </button>
                )}

                {/* Countdown Segmented Control */}
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#F2E8D3]/90 dark:bg-[#0A1838] border border-[#D6C191]/80 dark:border-[#244178]">
                  <Timer className="w-3.5 h-3.5 text-[#8A6112] dark:text-[#E5B94C] ms-1" aria-hidden="true" />
                  {([0, 3, 5] as CountdownOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChangeCountdown(opt)}
                      aria-pressed={countdown === opt}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        countdown === opt
                          ? 'bg-[#0E4DA4] text-white dark:bg-[#E5B94C] dark:text-[#081533] shadow-xs'
                          : 'text-[#4B5A78] dark:text-[#9CB3D4] hover:text-[#0B1D42] dark:hover:text-white'
                      }`}
                    >
                      {opt === 0 ? t.countdownOff : `${opt}s`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary Pomegranate-Crimson & Burnished Gold Record Button */}
              <button
                type="button"
                data-testid="compact-start-rec-btn"
                onClick={onStartRecording}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-sm font-bold text-white border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  hasActiveSource
                    ? 'bg-gradient-to-b from-[#E11D3F] to-[#B00E29] hover:from-[#F02A4C] hover:to-[#C51533] border-[#F6D372]/70 shadow-[0_8px_22px_rgba(200,22,52,0.4)] active:scale-[0.99]'
                    : 'bg-gradient-to-b from-[#C91D3B] to-[#9E1028] hover:from-[#DC2645] hover:to-[#B31430] border-[#E5B94C]/50 shadow-[0_5px_16px_rgba(180,18,45,0.28)]'
                }`}
              >
                <Circle className="w-3.5 h-3.5 fill-current text-[#FFF5D6]" />
                <span>{t.startRecording}</span>
              </button>
            </div>
          </div>

          {/* Clean F10 & Offline Footnote */}
          <div className="px-7 py-2 border-t border-[#D8C394]/55 dark:border-[#E5B94C]/20 bg-[#F4ECDA]/75 dark:bg-[#071128]/90 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57647E] dark:text-[#94ABC9]">
            <span className="font-medium text-[#183468] dark:text-[#E8C56B]">
              {t.compactHintF10}
            </span>
            <span>{t.footerOfflineNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
