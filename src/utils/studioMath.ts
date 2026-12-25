import {
  BitrateMbps,
  CornerPosition,
  DEFAULT_STUDIO_SETTINGS,
  ResolutionPreset,
  StudioSettings,
  ZoomState,
} from '../types/studio';

export interface Dimensions {
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CodecSelection {
  mimeType: string;
  extension: 'mp4' | 'webm';
  label: string;
}

export const CANDIDATE_CODECS: CodecSelection[] = [
  { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4', label: 'MP4 (H.264/AAC)' },
  { mimeType: 'video/mp4', extension: 'mp4', label: 'MP4' },
  { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm', label: 'WebM (VP9/Opus)' },
  { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm', label: 'WebM (VP8/Opus)' },
  { mimeType: 'video/webm', extension: 'webm', label: 'WebM' },
];

export function selectBestCodec(
  isTypeSupported?: (mime: string) => boolean
): CodecSelection {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : () => false);

  for (const candidate of CANDIDATE_CODECS) {
    try {
      if (checker(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // ignore unsupported query error
    }
  }
  return { mimeType: 'video/webm', extension: 'webm', label: 'WebM' };
}

export function resolveCanvasDimensions(
  preset: ResolutionPreset,
  nativeWidth = 1920,
  nativeHeight = 1080
): Dimensions {
  if (preset === '720p') {
    return { width: 1280, height: 720 };
  }
  if (preset === '1080p') {
    return { width: 1920, height: 1080 };
  }
  const safeW = Math.max(640, Math.min(3840, Math.round(nativeWidth || 1920)));
  const safeH = Math.max(360, Math.min(2160, Math.round(nativeHeight || 1080)));
  // Ensure even dimensions for video encoders
  return {
    width: safeW % 2 === 0 ? safeW : safeW + 1,
    height: safeH % 2 === 0 ? safeH : safeH + 1,
  };
}

export function formatTimecode(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatShortTime(seconds: number): string {
  const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatFileSize(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) return `${Math.round(safe)} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  if (safe < 1024 * 1024 * 1024) return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function estimateRecordingSizeBytes(
  elapsedSeconds: number,
  bitrateMbps: BitrateMbps,
  audioBitrateKbps = 128
): number {
  const safeSec = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  const totalBitsPerSecond = bitrateMbps * 1_000_000 + audioBitrateKbps * 1_000;
  return Math.round((totalBitsPerSecond / 8) * safeSec);
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Exponentially damped spring-like cubic-bezier easing step for Smooth Zoom & Pan.
 * Frame-rate independent using dtSec.
 */
export function stepZoomState(state: ZoomState, dtSec: number): ZoomState {
  const safeDt = clamp(dtSec, 0.001, 0.1);
  // Smooth critically-damped feel (~120ms time constant)
  const factor = 1 - Math.exp(-10.5 * safeDt);

  const desiredScale = state.active ? clamp(state.targetScale, 1, 3) : 1;
  const desiredX = state.active ? clamp(state.targetX, 0, 1) : 0.5;
  const desiredY = state.active ? clamp(state.targetY, 0, 1) : 0.5;

  let nextScale = state.currentScale + (desiredScale - state.currentScale) * factor;
  let nextX = state.currentX + (desiredX - state.currentX) * factor;
  let nextY = state.currentY + (desiredY - state.currentY) * factor;

  if (Math.abs(desiredScale - nextScale) < 0.0015) nextScale = desiredScale;
  if (Math.abs(desiredX - nextX) < 0.0005) nextX = desiredX;
  if (Math.abs(desiredY - nextY) < 0.0005) nextY = desiredY;

  return {
    ...state,
    currentScale: nextScale,
    currentX: nextX,
    currentY: nextY,
  };
}

/**
 * Computes source viewport crop rectangle when zoomed into (focalX, focalY) at `scale`.
 * Guarantees crop stays strictly inside [0..contentW] x [0..contentH].
 */
export function computeZoomViewport(
  contentWidth: number,
  contentHeight: number,
  scale: number,
  focalXNorm: number,
  focalYNorm: number
): Rect {
  const safeScale = clamp(scale, 1, 4);
  const viewW = contentWidth / safeScale;
  const viewH = contentHeight / safeScale;

  const centerX = clamp(focalXNorm, 0, 1) * contentWidth;
  const centerY = clamp(focalYNorm, 0, 1) * contentHeight;

  const rawX = centerX - viewW / 2;
  const rawY = centerY - viewH / 2;

  return {
    x: clamp(rawX, 0, Math.max(0, contentWidth - viewW)),
    y: clamp(rawY, 0, Math.max(0, contentHeight - viewH)),
    width: viewW,
    height: viewH,
  };
}

export function computeCornerRect(
  canvasWidth: number,
  canvasHeight: number,
  itemWidth: number,
  itemHeight: number,
  corner: CornerPosition,
  margin: number
): Rect {
  const x = corner.endsWith('left')
    ? margin
    : Math.max(margin, canvasWidth - itemWidth - margin);
  const y = corner.startsWith('top')
    ? margin
    : Math.max(margin, canvasHeight - itemHeight - margin);
  return { x, y, width: itemWidth, height: itemHeight };
}

export function normalizeTrimRange(
  startSec: number,
  endSec: number,
  durationSec: number,
  minGapSec = 0.5
): { startSec: number; endSec: number } {
  const safeDuration = Math.max(0.1, Number.isFinite(durationSec) ? durationSec : 0.1);
  const gap = Math.min(minGapSec, safeDuration * 0.5);
  let s = clamp(startSec, 0, Math.max(0, safeDuration - gap));
  let e = clamp(endSec, gap, safeDuration);
  if (e - s < gap) {
    e = Math.min(safeDuration, s + gap);
    s = Math.max(0, e - gap);
  }
  return { startSec: Number(s.toFixed(2)), endSec: Number(e.toFixed(2)) };
}

export function generateTimestampFilename(prefix: string, extension: string, date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '_',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_').slice(0, 48) || 'ProScreen';
  const safeExt = extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'webm';
  return `${safePrefix}_${stamp}.${safeExt}`;
}

export function sanitizeAudioGain(percent: number): number {
  return clamp(percent, 0, 150) / 100;
}

export function validateImportedSettings(raw: unknown): StudioSettings | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const merged: StudioSettings = structuredClone(DEFAULT_STUDIO_SETTINGS);

  if (obj.language === 'ug' || obj.language === 'en') merged.language = obj.language;
  if (obj.theme === 'dark' || obj.theme === 'light') merged.theme = obj.theme;
  if (obj.resolution === '720p' || obj.resolution === '1080p' || obj.resolution === 'native') {
    merged.resolution = obj.resolution;
  }
  if (obj.fps === 30 || obj.fps === 60) merged.fps = obj.fps;
  if (obj.bitrateMbps === 4 || obj.bitrateMbps === 8 || obj.bitrateMbps === 15) {
    merged.bitrateMbps = obj.bitrateMbps;
  }
  if (obj.countdown === 0 || obj.countdown === 3 || obj.countdown === 5) {
    merged.countdown = obj.countdown;
  }
  if (obj.zoomLevel === 1.5 || obj.zoomLevel === 2.0 || obj.zoomLevel === 2.5) {
    merged.zoomLevel = obj.zoomLevel;
  }

  const validCorner = (c: unknown): c is CornerPosition =>
    c === 'top-left' || c === 'top-right' || c === 'bottom-left' || c === 'bottom-right';

  if (obj.pip && typeof obj.pip === 'object') {
    const p = obj.pip as Record<string, unknown>;
    if (typeof p.enabled === 'boolean') merged.pip.enabled = p.enabled;
    if (p.shape === 'circle' || p.shape === 'rounded-rect') merged.pip.shape = p.shape;
    if (validCorner(p.corner)) merged.pip.corner = p.corner;
    if (typeof p.sizePercent === 'number') merged.pip.sizePercent = clamp(p.sizePercent, 12, 32);
    if (typeof p.mirror === 'boolean') merged.pip.mirror = p.mirror;
    if (typeof p.glowBorder === 'boolean') merged.pip.glowBorder = p.glowBorder;
  }

  if (obj.audio && typeof obj.audio === 'object') {
    const a = obj.audio as Record<string, unknown>;
    if (typeof a.micMuted === 'boolean') merged.audio.micMuted = a.micMuted;
    if (typeof a.micGain === 'number') merged.audio.micGain = clamp(a.micGain, 0, 150);
    if (typeof a.systemMuted === 'boolean') merged.audio.systemMuted = a.systemMuted;
    if (typeof a.systemGain === 'number') merged.audio.systemGain = clamp(a.systemGain, 0, 150);
  }

  if (obj.frame && typeof obj.frame === 'object') {
    const f = obj.frame as Record<string, unknown>;
    if (typeof f.enabled === 'boolean') merged.frame.enabled = f.enabled;
    if (typeof f.paddingPx === 'number') merged.frame.paddingPx = clamp(f.paddingPx, 16, 96);
    if (typeof f.borderRadiusPx === 'number') merged.frame.borderRadiusPx = clamp(f.borderRadiusPx, 0, 36);
    if (typeof f.gradientId === 'string' && f.gradientId.length <= 40) merged.frame.gradientId = f.gradientId;
  }

  if (obj.watermark && typeof obj.watermark === 'object') {
    const w = obj.watermark as Record<string, unknown>;
    if (typeof w.enabled === 'boolean') merged.watermark.enabled = w.enabled;
    if (w.mode === 'text' || w.mode === 'image') merged.watermark.mode = w.mode;
    if (typeof w.text === 'string') merged.watermark.text = w.text.slice(0, 80);
    if (validCorner(w.corner)) merged.watermark.corner = w.corner;
    if (typeof w.scale === 'number') merged.watermark.scale = clamp(w.scale, 0.5, 2.0);
    if (typeof w.opacity === 'number') merged.watermark.opacity = clamp(w.opacity, 10, 100);
  }

  if (obj.lowerThird && typeof obj.lowerThird === 'object') {
    const l = obj.lowerThird as Record<string, unknown>;
    if (typeof l.visible === 'boolean') merged.lowerThird.visible = l.visible;
    if (typeof l.title === 'string') merged.lowerThird.title = l.title.slice(0, 100);
    if (typeof l.subtitle === 'string') merged.lowerThird.subtitle = l.subtitle.slice(0, 120);
    if (typeof l.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(l.accentColor)) {
      merged.lowerThird.accentColor = l.accentColor;
    }
  }

  if (obj.cursor && typeof obj.cursor === 'object') {
    const c = obj.cursor as Record<string, unknown>;
    if (typeof c.rippleEnabled === 'boolean') merged.cursor.rippleEnabled = c.rippleEnabled;
    if (typeof c.spotlightEnabled === 'boolean') merged.cursor.spotlightEnabled = c.spotlightEnabled;
    if (typeof c.spotlightColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.spotlightColor)) {
      merged.cursor.spotlightColor = c.spotlightColor;
    }
  }

  return merged;
}
