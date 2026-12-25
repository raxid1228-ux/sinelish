import React from 'react';
import {
  Camera,
  Circle,
  Monitor,
  MonitorOff,
  Pause,
  Play,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { AnnotationTool, CountdownOption, RecordingStatus } from '../types/studio';

interface StudioCanvasProps {
  t: TranslationDictionary;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  canvasSize: { width: number; height: number };
  status: RecordingStatus;
  hasLiveScreen: boolean;
  countdown: CountdownOption;
  activeTool: AnnotationTool;
  zoomActive: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerLeave: () => void;
  onSelectScreen: () => void;
  onStopScreen: () => void;
  onChangeCountdown: (c: CountdownOption) => void;
  onStartRecording: () => void;
  onPauseOrResume: () => void;
  onStopRecording: () => void;
  onDiscardRecording: () => void;
  onTakeSnapshot: () => void;
}

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  t,
  canvasRef,
  canvasSize,
  status,
  hasLiveScreen,
  countdown,
  activeTool,
  zoomActive,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  onSelectScreen,
  onStopScreen,
  onChangeCountdown,
  onStartRecording,
  onPauseOrResume,
  onStopRecording,
  onDiscardRecording,
  onTakeSnapshot,
}) => {
  const isIdle = status === 'idle';
  const isActive = status === 'recording' || status === 'paused';

  const cursorClass =
    activeTool === 'pen' || activeTool === 'arrow' || activeTool === 'rect'
      ? 'cursor-crosshair'
      : activeTool === 'laser'
        ? 'cursor-none'
        : zoomActive
          ? 'cursor-zoom-in'
          : 'cursor-default';

  return (
    <div className="flex flex-col gap-3">
      {/* Live Composited Canvas Viewport */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#060911] border border-slate-200 dark:border-slate-800/90 shadow-lg">
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          data-testid="studio-canvas"
          data-status={status}
          data-zoom={zoomActive ? 'active' : 'off'}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerLeave}
          className={`w-full h-full block touch-none select-none ${cursorClass}`}
        />
      </div>

      {/* Primary Workflow Control Dock */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/90 dark:bg-[#131A2A]/85 backdrop-blur-md border border-slate-200 dark:border-slate-800/90">
        {/* Capture Source & Countdown */}
        <div className="flex flex-wrap items-center gap-2">
          {hasLiveScreen ? (
            <button
              type="button"
              onClick={onStopScreen}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MonitorOff className="w-4 h-4 text-rose-500" />
              <span>{t.stopScreen}</span>
            </button>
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

        {/* Center/Primary Recording Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {isIdle ? (
            <button
              type="button"
              onClick={onStartRecording}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white shadow-md shadow-rose-600/25 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400"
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

              <button
                type="button"
                onClick={onStopRecording}
                disabled={status === 'countdown'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.stopRecording}</span>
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
            onClick={onTakeSnapshot}
            title={t.snapshotBtn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{t.snapshotBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
