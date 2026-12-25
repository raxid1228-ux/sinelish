import React, { useEffect, useRef, useState } from 'react';
import { Download, Flag, Play, Scissors, X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { RecordedClip } from '../types/studio';
import {
  formatShortTime,
  generateTimestampFilename,
  normalizeTrimRange,
  selectBestCodec,
} from '../utils/studioMath';
import { appendLocalLog } from '../utils/localLogger';

interface TrimmerModalProps {
  t: TranslationDictionary;
  clip: RecordedClip;
  onClose: () => void;
  onDownloadFull: (clip: RecordedClip) => void;
  onNotify: (type: 'info' | 'success' | 'warning' | 'error', text: string) => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.25, 1.5, 2];

export const TrimmerModal: React.FC<TrimmerModalProps> = ({
  t,
  clip,
  onClose,
  onDownloadFull,
  onNotify,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [duration, setDuration] = useState(Math.max(1, clip.durationSec));
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(Math.max(1, clip.durationSec));
  const [speed, setSpeed] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExporting, onClose]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (vid && Number.isFinite(vid.duration) && vid.duration > 0.2) {
      setDuration(vid.duration);
      setEndSec(Number(vid.duration.toFixed(2)));
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.currentTime >= endSec) {
      vid.pause();
      vid.currentTime = startSec;
    }
  };

  const handleStartChange = (nextStart: number) => {
    const normalized = normalizeTrimRange(nextStart, endSec, duration, 0.5);
    setStartSec(normalized.startSec);
    setEndSec(normalized.endSec);
    if (videoRef.current) {
      videoRef.current.currentTime = normalized.startSec;
    }
  };

  const handleEndChange = (nextEnd: number) => {
    const normalized = normalizeTrimRange(startSec, nextEnd, duration, 0.5);
    setStartSec(normalized.startSec);
    setEndSec(normalized.endSec);
  };

  const handlePreviewTrim = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = startSec;
    vid.playbackRate = speed;
    vid.play().catch(() => {});
  };

  /**
   * Browser-native trimmed export via hidden video playback -> canvas -> MediaRecorder.
   * 100% offline with zero external dependencies.
   */
  const handleExportTrim = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const hiddenVideo = document.createElement('video');
      hiddenVideo.src = clip.url;
      hiddenVideo.muted = true;
      hiddenVideo.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        hiddenVideo.onloadedmetadata = () => resolve();
        hiddenVideo.onerror = () => reject(new Error('Failed to load clip for trimming'));
      });

      const w = hiddenVideo.videoWidth || 1280;
      const h = hiddenVideo.videoHeight || 720;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = w;
      offCanvas.height = h;
      const ctx = offCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      const codec = selectBestCodec();
      const canvasStream = offCanvas.captureStream(30);
      const recorder = new MediaRecorder(
        canvasStream,
        MediaRecorder.isTypeSupported(codec.mimeType)
          ? { mimeType: codec.mimeType, videoBitsPerSecond: 6_000_000 }
          : undefined
      );

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stopPromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: codec.mimeType || 'video/webm' }));
        };
      });

      hiddenVideo.currentTime = startSec;
      await new Promise<void>((resolve) => {
        hiddenVideo.onseeked = () => resolve();
      });

      recorder.start(250);
      await hiddenVideo.play();

      let rafId = 0;
      const pumpFrame = () => {
        if (hiddenVideo.paused || hiddenVideo.ended || hiddenVideo.currentTime >= endSec) {
          hiddenVideo.pause();
          if (recorder.state === 'recording') recorder.stop();
          cancelAnimationFrame(rafId);
          return;
        }
        ctx.drawImage(hiddenVideo, 0, 0, w, h);
        rafId = requestAnimationFrame(pumpFrame);
      };
      rafId = requestAnimationFrame(pumpFrame);

      const trimmedBlob = await stopPromise;
      canvasStream.getTracks().forEach((tr) => tr.stop());

      const dlUrl = URL.createObjectURL(trimmedBlob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = generateTimestampFilename(`${clip.title}_trim`, codec.extension);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);

      onNotify('success', t.toastTrimExported);
      appendLocalLog('INFO', 'trimmer', `Exported trimmed clip (${startSec}s - ${endSec}s)`);
    } catch (err) {
      appendLocalLog('ERROR', 'trimmer', `Trim export failed: ${String(err)}`);
      onNotify('error', t.toastTrimError);
    } finally {
      setIsExporting(false);
    }
  };

  const selectedLen = Math.max(0.1, endSec - startSec);
  const startPct = (startSec / Math.max(0.1, duration)) * 100;
  const endPct = (endSec / Math.max(0.1, duration)) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trimmer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#131A2A] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="w-4 h-4 text-sky-500 shrink-0" />
            <h2
              id="trimmer-modal-title"
              className="text-sm font-bold text-slate-900 dark:text-white truncate"
            >
              {t.trimmerTitle} — {clip.title}
            </h2>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto studio-scroll">
          {/* HTML5 Video Player */}
          <div className="rounded-xl overflow-hidden bg-black aspect-video border border-slate-800">
            <video
              ref={videoRef}
              src={clip.url}
              controls
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Playback Speed Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.playbackSpeed}
            </span>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-lg">
              {SPEED_OPTIONS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeed(sp)}
                  aria-pressed={speed === sp}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold font-mono-tabular transition-colors cursor-pointer ${
                    speed === sp
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          {/* Visual Start / End Trim Range Controls */}
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
            {/* Highlighted timeline track with marker pins */}
            <div className="relative h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-sky-500/75"
                style={{
                  left: `${startPct}%`,
                  width: `${Math.max(2, endPct - startPct)}%`,
                }}
              />
              {clip.markers?.map((mk) => {
                const pct = Math.min(100, Math.max(0, (mk.timeSec / Math.max(0.1, duration)) * 100));
                return (
                  <span
                    key={mk.id}
                    title={`${mk.label} (${formatShortTime(mk.timeSec)})`}
                    className="absolute top-0 bottom-0 w-1 bg-amber-400"
                    style={{ left: `${pct}%` }}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <label htmlFor="trim-start-slider">{t.trimStart}</label>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {formatShortTime(startSec)}
                  </span>
                </div>
                <input
                  id="trim-start-slider"
                  type="range"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <label htmlFor="trim-end-slider">{t.trimEnd}</label>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {formatShortTime(endSec)}
                  </span>
                </div>
                <input
                  id="trim-end-slider"
                  type="range"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => handleEndChange(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {t.trimDuration}:{' '}
                <strong className="font-mono-tabular text-slate-900 dark:text-white">
                  {formatShortTime(selectedLen)}
                </strong>
              </span>
              <button
                type="button"
                onClick={handlePreviewTrim}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.previewTrimBtn}</span>
              </button>
            </div>
          </div>

          {/* Recorded Chapter Markers */}
          {clip.markers && clip.markers.length > 0 && (
            <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Flag className="w-3.5 h-3.5 text-amber-500" />
                <span>{t.markersTitle}</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto studio-scroll">
                {clip.markers.map((mk) => (
                  <div
                    key={mk.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (videoRef.current) {
                          videoRef.current.currentTime = mk.timeSec;
                        }
                      }}
                      className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 hover:text-sky-500 cursor-pointer"
                    >
                      <span className="text-amber-500">{mk.label}</span>
                      <span dir="ltr" className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {formatShortTime(mk.timeSec)}
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartChange(mk.timeSec)}
                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {t.markerSetStart}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEndChange(mk.timeSec)}
                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {t.markerSetEnd}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5 bg-slate-50/70 dark:bg-[#0E1422]">
          <button
            type="button"
            onClick={() => onDownloadFull(clip)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.downloadFullBtn}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportTrim}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{isExporting ? t.exportingTrim : t.exportTrimBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
