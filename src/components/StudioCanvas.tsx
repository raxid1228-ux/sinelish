import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Circle,
  Crop,
  Flag,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  Video,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import {
  AnnotationTool,
  AspectRatioPreset,
  CaptureMode,
  CaptureRegion,
  CountdownOption,
  RecordingStatus,
} from '../types/studio';
import {
  clamp,
  computeRegionCropRect,
  createAspectRegionPreset,
  normalizeRegionRect,
} from '../utils/studioMath';

interface StudioCanvasProps {
  t: TranslationDictionary;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  canvasSize: { width: number; height: number };
  sourceNativeDims: { width: number; height: number };
  aspectRatio: AspectRatioPreset;
  status: RecordingStatus;
  captureMode: CaptureMode;
  hasLiveScreen: boolean;
  hasActiveSource: boolean;
  region: CaptureRegion;
  isSelectingRegion: boolean;
  markersCount: number;
  countdown: CountdownOption;
  activeTool: AnnotationTool;
  zoomActive: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerLeave: () => void;
  onSelectScreen: () => void;
  onSelectRegionFlow: () => void;
  onStartWebcamOnly: () => void;
  onStopAllSources: () => void;
  onUpdateRegion: (next: CaptureRegion) => void;
  onToggleRegionSelection: (open: boolean) => void;
  onApplyRegion: () => void;
  onResetRegion: () => void;
  onChangeCountdown: (c: CountdownOption) => void;
  onStartRecording: () => void;
  onPauseOrResume: () => void;
  onStopRecording: () => void;
  onDiscardRecording: () => void;
  onAddMarker: () => void;
  onTakeSnapshot: () => void;
}

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  t,
  canvasRef,
  canvasSize,
  sourceNativeDims,
  aspectRatio,
  status,
  captureMode,
  hasLiveScreen,
  hasActiveSource,
  region,
  isSelectingRegion,
  markersCount,
  countdown,
  activeTool,
  zoomActive,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  onSelectScreen,
  onSelectRegionFlow,
  onStartWebcamOnly,
  onStopAllSources,
  onUpdateRegion,
  onToggleRegionSelection,
  onApplyRegion,
  onResetRegion,
  onChangeCountdown,
  onStartRecording,
  onPauseOrResume,
  onStopRecording,
  onDiscardRecording,
  onAddMarker,
  onTakeSnapshot,
}) => {
  const isIdle = status === 'idle';
  const isActive = status === 'recording' || status === 'paused';

  // Pointer drag state for Region Selection overlay
  const dragModeRef = useRef<'none' | 'draw' | 'move'>('none');
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });
  const [isDraggingRegion, setIsDraggingRegion] = useState(false);

  const cursorClass =
    activeTool === 'pen' || activeTool === 'arrow' || activeTool === 'rect'
      ? 'cursor-crosshair'
      : activeTool === 'laser'
        ? 'cursor-none'
        : zoomActive
          ? 'cursor-zoom-in'
          : 'cursor-default';

  const aspectContainerClass =
    aspectRatio === '9:16'
      ? 'aspect-[9/16] max-h-[68vh] w-auto mx-auto'
      : aspectRatio === '1:1'
        ? 'aspect-square max-h-[68vh] w-auto mx-auto'
        : aspectRatio === '4:3'
          ? 'aspect-[4/3] max-h-[68vh] w-full max-w-4xl mx-auto'
          : 'aspect-video w-full';

  const cropPixels = computeRegionCropRect(
    sourceNativeDims.width,
    sourceNativeDims.height,
    { ...region, enabled: true }
  );

  const handleRegionPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const ny = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingRegion(true);

    const insideExisting =
      nx >= region.x &&
      nx <= region.x + region.width &&
      ny >= region.y &&
      ny <= region.y + region.height;

    if (insideExisting) {
      dragModeRef.current = 'move';
      dragStartRef.current = { x: nx, y: ny, origX: region.x, origY: region.y };
    } else {
      dragModeRef.current = 'draw';
      dragStartRef.current = { x: nx, y: ny, origX: nx, origY: ny };
      const next = normalizeRegionRect(nx, ny, nx + 0.08, ny + 0.08, 0.08);
      onUpdateRegion({ enabled: true, ...next });
    }
  };

  const handleRegionPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragModeRef.current === 'none') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const ny = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);

    if (dragModeRef.current === 'move') {
      const dx = nx - dragStartRef.current.x;
      const dy = ny - dragStartRef.current.y;
      const clampedX = clamp(dragStartRef.current.origX + dx, 0, 1 - region.width);
      const clampedY = clamp(dragStartRef.current.origY + dy, 0, 1 - region.height);
      onUpdateRegion({
        ...region,
        enabled: true,
        x: Number(clampedX.toFixed(4)),
        y: Number(clampedY.toFixed(4)),
      });
    } else {
      const next = normalizeRegionRect(
        dragStartRef.current.x,
        dragStartRef.current.y,
        nx,
        ny,
        0.08
      );
      onUpdateRegion({ enabled: true, ...next });
    }
  };

  const handleRegionPointerUp = () => {
    dragModeRef.current = 'none';
    setIsDraggingRegion(false);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Live Composited Canvas Viewport Container */}
      <div className="w-full rounded-2xl bg-[#060911] border border-slate-200 dark:border-slate-800/90 shadow-lg overflow-hidden">
        <div
          className={`relative ${
            hasActiveSource ? aspectContainerClass : 'w-full sm:aspect-video'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            data-testid="studio-canvas"
            data-status={status}
            data-mode={captureMode}
            data-source={hasActiveSource ? 'active' : 'empty'}
            data-zoom={zoomActive ? 'active' : 'off'}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerLeave}
            className={`${
              hasActiveSource ? 'w-full h-full block' : 'absolute inset-0 w-full h-full block'
            } touch-none select-none ${cursorClass}`}
          />

          {/* Clean Capture Source Launchpad (replaces startup demo screen completely) */}
          {!hasActiveSource && (
            <div
              data-testid="capture-launchpad"
              className="relative sm:absolute sm:inset-0 flex flex-col items-center justify-center p-5 sm:p-8 bg-slate-950/60 backdrop-blur-[2px]"
            >
              <div className="w-full max-w-2xl flex flex-col items-center text-center gap-5">
                <div className="space-y-1.5">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    {t.launchpadTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                    {t.launchpadSubtitle}
                  </p>
                </div>

                <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Option 1: Full Screen / Window / Tab */}
                  <button
                    type="button"
                    data-testid="launch-screen-btn"
                    onClick={onSelectScreen}
                    className="group flex flex-col items-start text-start gap-2.5 p-4 rounded-xl bg-[#0F172A]/95 hover:bg-[#13203B] border border-slate-700/80 hover:border-sky-400/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 group-hover:bg-sky-500/25 transition-colors">
                      <Monitor className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {t.captureFullScreenTitle}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {t.captureFullScreenDesc}
                      </p>
                    </div>
                  </button>

                  {/* Option 2: Custom Region / Area Capture */}
                  <button
                    type="button"
                    data-testid="launch-region-btn"
                    onClick={onSelectRegionFlow}
                    className="group flex flex-col items-start text-start gap-2.5 p-4 rounded-xl bg-[#0F172A]/95 hover:bg-[#0F2426] border border-slate-700/80 hover:border-emerald-400/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/25 transition-colors">
                      <Crop className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {t.captureRegionTitle}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {t.captureRegionDesc}
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Webcam-Only Mode */}
                  <button
                    type="button"
                    data-testid="launch-webcam-btn"
                    onClick={onStartWebcamOnly}
                    className="group flex flex-col items-start text-start gap-2.5 p-4 rounded-xl bg-[#0F172A]/95 hover:bg-[#1E1930] border border-slate-700/80 hover:border-amber-400/70 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 group-hover:bg-amber-500/25 transition-colors">
                      <Video className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {t.captureWebcamOnlyTitle}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {t.captureWebcamOnlyDesc}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Region Crop Selection Overlay */}
          {hasLiveScreen && isSelectingRegion && (
            <div
              data-testid="region-selection-overlay"
              className="absolute inset-0 z-20 select-none touch-none"
            >
              {/* Drag Surface */}
              <div
                onPointerDown={handleRegionPointerDown}
                onPointerMove={handleRegionPointerMove}
                onPointerUp={handleRegionPointerUp}
                className={`absolute inset-0 ${isDraggingRegion ? 'cursor-grabbing' : 'cursor-crosshair'}`}
              >
                {/* 4 Dimmed Outer Mask Bands */}
                <div
                  className="absolute left-0 right-0 top-0 bg-black/60 pointer-events-none"
                  style={{ height: `${region.y * 100}%` }}
                />
                <div
                  className="absolute left-0 right-0 bottom-0 bg-black/60 pointer-events-none"
                  style={{ height: `${Math.max(0, (1 - (region.y + region.height)) * 100)}%` }}
                />
                <div
                  className="absolute left-0 bg-black/60 pointer-events-none"
                  style={{
                    top: `${region.y * 100}%`,
                    height: `${region.height * 100}%`,
                    width: `${region.x * 100}%`,
                  }}
                />
                <div
                  className="absolute right-0 bg-black/60 pointer-events-none"
                  style={{
                    top: `${region.y * 100}%`,
                    height: `${region.height * 100}%`,
                    width: `${Math.max(0, (1 - (region.x + region.width)) * 100)}%`,
                  }}
                />

                {/* Active Crop Window Frame */}
                <div
                  className="absolute border-2 border-sky-400 border-dashed shadow-[0_0_0_1px_rgba(0,0,0,0.65)] pointer-events-none"
                  style={{
                    left: `${region.x * 100}%`,
                    top: `${region.y * 100}%`,
                    width: `${region.width * 100}%`,
                    height: `${region.height * 100}%`,
                  }}
                >
                  {/* Live Pixel Readout */}
                  <div
                    dir="ltr"
                    className="absolute -top-7 left-0 px-2 py-0.5 rounded bg-sky-600 text-white text-[11px] font-mono-tabular font-bold whitespace-nowrap shadow"
                  >
                    {cropPixels.width} × {cropPixels.height} px
                  </div>
                  {/* Corner Handles */}
                  <span className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500" />
                  <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500" />
                  <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500" />
                  <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500" />
                </div>
              </div>

              {/* Floating Region Action Bar */}
              <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-700/90 backdrop-blur-md shadow-xl">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-300 hidden md:inline me-1">
                    {t.regionGuideHint}
                  </span>
                  {(['free', '16:9', '9:16', '4:3', '1:1'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onUpdateRegion(
                          createAspectRegionPreset(
                            sourceNativeDims.width,
                            sourceNativeDims.height,
                            preset
                          )
                        )
                      }
                      className="px-2 py-1 rounded-md text-[11px] font-semibold font-mono-tabular bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                    >
                      {preset === 'free' ? t.regionPresetFree : preset}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetRegion}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.regionResetBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onApplyRegion}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.regionApplyBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Primary Workflow Control Dock */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/90 dark:bg-[#131A2A]/85 backdrop-blur-md border border-slate-200 dark:border-slate-800/90">
        {/* Capture Source, Region Toggle & Countdown */}
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveSource ? (
            <>
              <button
                type="button"
                onClick={onSelectScreen}
                disabled={!isIdle}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-600/12 hover:bg-sky-600/20 text-sky-700 dark:text-sky-300 border border-sky-500/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{t.changeSource}</span>
              </button>

              {hasLiveScreen && (
                <button
                  type="button"
                  onClick={() => onToggleRegionSelection(!isSelectingRegion)}
                  disabled={!isIdle}
                  aria-pressed={isSelectingRegion || region.enabled}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                    isSelectingRegion || region.enabled
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>{region.enabled && !isSelectingRegion ? t.regionActiveLabel : t.regionEditBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onStopAllSources}
                title={t.stopScreen}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MonitorOff className="w-3.5 h-3.5 text-rose-500" />
                <span className="hidden sm:inline">{t.stopScreen}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSelectScreen}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-600/12 hover:bg-sky-600/20 text-sky-700 dark:text-sky-300 border border-sky-500/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Monitor className="w-4 h-4" />
              <span>{t.selectScreen}</span>
            </button>
          )}

          {/* Countdown Selector */}
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800">
            <Timer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ms-1" aria-hidden="true" />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 me-1 hidden sm:inline">
              {t.countdownLabel}
            </span>
            {([0, 3, 5] as CountdownOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={!isIdle}
                onClick={() => onChangeCountdown(opt)}
                aria-pressed={countdown === opt}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  countdown === opt
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt === 0 ? t.countdownOff : `${opt}s`}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Recording Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {isIdle ? (
            <button
              type="button"
              onClick={onStartRecording}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400 ${
                hasActiveSource
                  ? 'bg-rose-600 hover:bg-rose-500 active:scale-[0.99] shadow-rose-600/25'
                  : 'bg-rose-600/55 hover:bg-rose-600/75 shadow-none'
              }`}
            >
              <Circle className="w-3.5 h-3.5 fill-current" />
              <span>{t.startRecording}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onPauseOrResume}
                disabled={status === 'countdown'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                {status === 'paused' ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t.resumeRecording}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>{t.pauseRecording}</span>
                  </>
                )}
              </button>

              {isActive && (
                <button
                  type="button"
                  onClick={onAddMarker}
                  title={`${t.addMarkerBtn} (Alt+K)`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-600/15 hover:bg-sky-600/25 text-sky-700 dark:text-sky-300 border border-sky-500/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t.addMarkerBtn}</span>
                  {markersCount > 0 && (
                    <span dir="ltr" className="font-mono-tabular text-[11px] opacity-85">
                      ({markersCount})
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onStopRecording}
                disabled={status === 'countdown'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.stopRecording}</span>
                <kbd
                  dir="ltr"
                  className="px-1.5 py-0.5 rounded bg-rose-800/80 text-[10px] font-mono-tabular"
                >
                  F10
                </kbd>
              </button>

              {isActive && (
                <button
                  type="button"
                  onClick={onDiscardRecording}
                  aria-label={t.discardRecording}
                  title={t.discardRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.discardRecording}</span>
                </button>
              )}
            </>
          )}

          {/* Instant PNG Snapshot */}
          <button
            type="button"
            disabled={!hasActiveSource}
            onClick={onTakeSnapshot}
            title={t.snapshotBtn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Camera className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{t.snapshotBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
