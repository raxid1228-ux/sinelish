import {
  AspectRatioPreset,
  BitrateMbps,
  CaptureRegion,
  ClipMarker,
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

function makeEven(n: number): number {
  const r = Math.round(n);
  return r % 2 === 0 ? r : r + 1;
}

export function resolveCanvasDimensions(
  preset: ResolutionPreset,
  nativeWidth = 1920,
  nativeHeight = 1080,
  aspectRatio: AspectRatioPreset = '16:9'
): Dimensions {
  if (preset === 'native') {
    const safeW = clamp(nativeWidth || 1920, 640, 3840);
    const safeH = clamp(nativeHeight || 1080, 360, 2160);
    if (aspectRatio === '16:9') {
      return { width: makeEven(safeW), height: makeEven(safeH) };
    }
  }

  const baseShort = preset === '720p' ? 720 : 1080;

  switch (aspectRatio) {
    case '9:16':
      return { width: baseShort, height: makeEven((baseShort * 16) / 9) };
    case '1:1':
      return { width: baseShort, height: baseShort };
    case '4:3':
      return { width: makeEven((baseShort * 4) / 3), height: baseShort };
    case '16:9':
    default:
      return preset === '720p'
        ? { width: 1280, height: 720 }
        : { width: 1920, height: 1080 };
  }
}

/**
 * Normalizes a drag-drawn region rectangle strictly into [0..1] with a minimum size.
 */
export function normalizeRegionRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  minSize = 0.08
): Omit<CaptureRegion, 'enabled'> {
  const left = clamp(Math.min(x1, x2), 0, 1 - minSize);
  const top = clamp(Math.min(y1, y2), 0, 1 - minSize);
  const right = clamp(Math.max(x1, x2), left + minSize, 1);
  const bottom = clamp(Math.max(y1, y2), top + minSize, 1);
  return {
    x: Number(left.toFixed(4)),
    y: Number(top.toFixed(4)),
    width: Number((right - left).toFixed(4)),
    height: Number((bottom - top).toFixed(4)),
  };
}

/**
 * Converts a normalized CaptureRegion into exact integer pixel crop coordinates
 * inside a source video stream (videoWidth x videoHeight).
 */
export function computeRegionCropRect(
  sourceWidth: number,
  sourceHeight: number,
  region: CaptureRegion
): Rect {
  const safeW = Math.max(2, Math.round(sourceWidth));
  const safeH = Math.max(2, Math.round(sourceHeight));

  if (!region.enabled) {
    return { x: 0, y: 0, width: safeW, height: safeH };
  }

  const norm = normalizeRegionRect(
    region.x,
    region.y,
    region.x + region.width,
    region.y + region.height,
    0.05
  );

  const sx = Math.round(norm.x * safeW);
  const sy = Math.round(norm.y * safeH);
  const sw = Math.max(16, Math.min(safeW - sx, Math.round(norm.width * safeW)));
  const sh = Math.max(16, Math.min(safeH - sy, Math.round(norm.height * safeH)));

  return { x: sx, y: sy, width: sw, height: sh };
}

/**
 * Fits a centered normalized crop box matching a requested aspect ratio inside a source frame.
 */
export function createAspectRegionPreset(
  sourceWidth: number,
  sourceHeight: number,
  targetRatio: 'free' | AspectRatioPreset
): CaptureRegion {
  if (targetRatio === 'free') {
    return { enabled: true, x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
  }
  const srcAspect = Math.max(0.2, (sourceWidth || 16) / Math.max(1, sourceHeight || 9));
  const desiredAspect =
    targetRatio === '16:9'
      ? 16 / 9
      : targetRatio === '9:16'
        ? 9 / 16
        : targetRatio === '4:3'
          ? 4 / 3
          : 1;

  let normW = 0.8;
  let normH = 0.8;

  if (desiredAspect > srcAspect) {
    normW = 0.86;
    normH = clamp((normW * srcAspect) / desiredAspect, 0.12, 0.9);
  } else {
    normH = 0.86;
    normW = clamp((normH * desiredAspect) / srcAspect, 0.12, 0.9);
  }

  return {
    enabled: true,
    x: Number(((1 - normW) / 2).toFixed(4)),
    y: Number(((1 - normH) / 2).toFixed(4)),
    width: Number(normW.toFixed(4)),
    height: Number(normH.toFixed(4)),
  };
}

/**
 * Formats a keyboard event into a clean, readable HUD badge (e.g. "Ctrl + Shift + S").
 * Returns null for lone modifier presses.
 */
export function formatKeystrokeLabel(input: {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}): string | null {
  const rawKey = input.key;
  if (!rawKey) return null;

  const ignoredLone = new Set(['Control', 'Shift', 'Alt', 'Meta', 'OS', 'Dead', 'Unidentified']);
  if (ignoredLone.has(rawKey)) return null;

  const parts: string[] = [];
  if (input.ctrlKey) parts.push('Ctrl');
  if (input.metaKey) parts.push('Cmd');
  if (input.altKey) parts.push('Alt');
  if (input.shiftKey && rawKey.length > 1) parts.push('Shift');

  const keyNames: Record<string, string> = {
    ' ': 'Space',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Escape: 'Esc',
    Backspace: '⌫',
    Delete: 'Del',
    Enter: '↵ Enter',
    Tab: 'Tab',
  };

  const displayKey = keyNames[rawKey] ?? (rawKey.length === 1 ? rawKey.toUpperCase() : rawKey);
  parts.push(displayKey);
  return parts.join(' + ');
}

export function sortClipMarkers(markers: ClipMarker[]): ClipMarker[] {
  return [...markers].sort((a, b) => a.timeSec - b.timeSec);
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

export function stepZoomState(state: ZoomState, dtSec: number): ZoomState {
  const safeDt = clamp(dtSec, 0.001, 0.1);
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
  if (
    obj.aspectRatio === '16:9' ||
    obj.aspectRatio === '9:16' ||
    obj.aspectRatio === '1:1' ||
    obj.aspectRatio === '4:3'
  ) {
    merged.aspectRatio = obj.aspectRatio;
  }
  if (obj.fps === 30 || obj.fps === 60) merged.fps = obj.fps;
  if (obj.bitrateMbps === 4 || obj.bitrateMbps === 8 || obj.bitrateMbps === 15) {
    merged.bitrateMbps = obj.bitrateMbps;
  }
  if (obj.countdown === 0 || obj.countdown === 3 || obj.countdown === 5) {
    merged.countdown = obj.countdown;
  }
  if (
    obj.autoStopMinutes === 0 ||
    obj.autoStopMinutes === 1 ||
    obj.autoStopMinutes === 5 ||
    obj.autoStopMinutes === 15 ||
    obj.autoStopMinutes === 30
  ) {
    merged.autoStopMinutes = obj.autoStopMinutes;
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
    if (typeof c.keystrokeHudEnabled === 'boolean') {
      merged.cursor.keystrokeHudEnabled = c.keystrokeHudEnabled;
    }
    if (typeof c.spotlightColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.spotlightColor)) {
      merged.cursor.spotlightColor = c.spotlightColor;
    }
  }

  return merged;
}
