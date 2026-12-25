export type Language = 'ug' | 'en';
export type ThemeMode = 'dark' | 'light';

export type ResolutionPreset = '720p' | '1080p' | 'native';
export type AspectRatioPreset = '16:9' | '9:16' | '1:1' | '4:3';
export type CaptureMode = 'screen' | 'region' | 'webcam-only';
export type FrameRatePreset = 30 | 60;
export type BitrateMbps = 4 | 8 | 15;
export type CountdownOption = 0 | 3 | 5;
export type AutoStopMinutes = 0 | 1 | 5 | 15 | 30;
export type CornerPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type PipShape = 'circle' | 'rounded-rect';
export type ZoomLevel = 1.5 | 2.0 | 2.5;
export type AnnotationTool = 'pointer' | 'pen' | 'arrow' | 'rect' | 'laser';
export type RecordingStatus = 'idle' | 'countdown' | 'recording' | 'paused';

export interface StudioGradientPreset {
  id: string;
  labelUg: string;
  labelEn: string;
  stops: [string, string, string];
  angleDeg: number;
}

export interface Point2D {
  x: number; // normalized 0..1 relative to canvas width
  y: number; // normalized 0..1 relative to canvas height
}

/** Normalized crop region (0..1) inside the captured screen/window source */
export interface CaptureRegion {
  enabled: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DesktopCaptureSource {
  id: string;
  name: string;
  thumbnailDataUrl: string;
  kind: 'screen' | 'window';
}

export interface KeystrokeItem {
  id: string;
  label: string;
  timestamp: number;
}

export interface ClipMarker {
  id: string;
  timeSec: number;
  label: string;
}

export interface AnnotationItem {
  id: string;
  tool: 'pen' | 'arrow' | 'rect';
  color: string;
  strokeWidth: number;
  points: Point2D[];
}

export interface LaserPoint extends Point2D {
  timestamp: number;
}

export interface ClickRipple {
  id: string;
  x: number;
  y: number;
  startTime: number;
  color: string;
}

export interface ZoomState {
  active: boolean;
  targetScale: number;
  currentScale: number;
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
}

export interface PipSettings {
  enabled: boolean;
  shape: PipShape;
  corner: CornerPosition;
  sizePercent: number; // 12..32% of canvas width
  mirror: boolean;
  glowBorder: boolean;
}

export interface AudioSettings {
  micEnabled: boolean;
  micMuted: boolean;
  micGain: number; // 0..150
  systemMuted: boolean;
  systemGain: number; // 0..150
}

export interface FrameSettings {
  enabled: boolean;
  paddingPx: number; // 16..96
  borderRadiusPx: number; // 0..36
  gradientId: string;
  customBgDataUrl: string | null;
}

export interface WatermarkSettings {
  enabled: boolean;
  mode: 'text' | 'image';
  text: string;
  imageDataUrl: string | null;
  corner: CornerPosition;
  scale: number; // 0.5..2.0
  opacity: number; // 10..100
}

export interface LowerThirdSettings {
  visible: boolean;
  title: string;
  subtitle: string;
  accentColor: string;
}

export interface CursorEffectSettings {
  rippleEnabled: boolean;
  spotlightEnabled: boolean;
  spotlightColor: string;
  keystrokeHudEnabled: boolean;
}

export interface StudioSettings {
  language: Language;
  theme: ThemeMode;
  resolution: ResolutionPreset;
  aspectRatio: AspectRatioPreset;
  fps: FrameRatePreset;
  bitrateMbps: BitrateMbps;
  countdown: CountdownOption;
  autoStopMinutes: AutoStopMinutes;
  zoomLevel: ZoomLevel;
  selectedMicDeviceId: string;
  selectedCamDeviceId: string;
  pip: PipSettings;
  audio: AudioSettings;
  frame: FrameSettings;
  watermark: WatermarkSettings;
  lowerThird: LowerThirdSettings;
  cursor: CursorEffectSettings;
  customFontName: string | null;
}

export interface RecordedClip {
  id: string;
  title: string;
  blob: Blob;
  url: string;
  thumbnailUrl: string;
  durationSec: number;
  sizeBytes: number;
  mimeType: string;
  extension: 'mp4' | 'webm';
  resolutionLabel: string;
  fps: number;
  markers: ClipMarker[];
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  text: string;
}

export const DEFAULT_CAPTURE_REGION: CaptureRegion = {
  enabled: false,
  x: 0.1,
  y: 0.1,
  width: 0.8,
  height: 0.8,
};

export const STUDIO_GRADIENTS: StudioGradientPreset[] = [
  {
    id: 'kok-aq',
    labelUg: 'كۆك ئاسمان (ئۇيغۇر)',
    labelEn: 'Sky Azure (Uyghur)',
    stops: ['#082F49', '#0369A1', '#38BDF8'],
    angleDeg: 135,
  },
  {
    id: 'atlas-silk',
    labelUg: 'ئەتلەس يىپەك',
    labelEn: 'Atlas Silk',
    stops: ['#1E1B4B', '#9D174D', '#D97706'],
    angleDeg: 130,
  },
  {
    id: 'midnight-obsidian',
    labelUg: 'تۈن قاراڭغۇسى',
    labelEn: 'Midnight Obsidian',
    stops: ['#020617', '#0F172A', '#1E293B'],
    angleDeg: 145,
  },
  {
    id: 'tengri-alpine',
    labelUg: 'تەڭرىتاغ قارىغىيى',
    labelEn: 'Alpine Emerald',
    stops: ['#022C22', '#065F46', '#0D9488'],
    angleDeg: 135,
  },
  {
    id: 'taklimakan-dusk',
    labelUg: 'تەكلىماكان شەپىقى',
    labelEn: 'Desert Amber',
    stops: ['#27160C', '#7C2D12', '#B45309'],
    angleDeg: 135,
  },
  {
    id: 'studio-graphite',
    labelUg: 'ستۇدىيە گرانىت',
    labelEn: 'Studio Graphite',
    stops: ['#111827', '#1F2937', '#374151'],
    angleDeg: 120,
  },
];

export const ANNOTATION_COLORS = [
  '#EF4444', // Crimson Red
  '#38BDF8', // Sky Blue
  '#F59E0B', // Warm Amber
  '#10B981', // Emerald Green
  '#F8FAFC', // Crisp White
];

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  language: 'ug',
  theme: 'dark',
  resolution: '1080p',
  aspectRatio: '16:9',
  fps: 60,
  bitrateMbps: 8,
  countdown: 3,
  autoStopMinutes: 0,
  zoomLevel: 2.0,
  selectedMicDeviceId: '',
  selectedCamDeviceId: '',
  pip: {
    enabled: false,
    shape: 'circle',
    corner: 'bottom-left',
    sizePercent: 18,
    mirror: true,
    glowBorder: true,
  },
  audio: {
    micEnabled: false,
    micMuted: false,
    micGain: 100,
    systemMuted: false,
    systemGain: 100,
  },
  frame: {
    enabled: true,
    paddingPx: 48,
    borderRadiusPx: 18,
    gradientId: 'kok-aq',
    customBgDataUrl: null,
  },
  watermark: {
    enabled: true,
    mode: 'text',
    text: 'UyghurAI · ProScreen',
    imageDataUrl: null,
    corner: 'top-right',
    scale: 1.0,
    opacity: 75,
  },
  lowerThird: {
    visible: false,
    title: 'زامانىۋى پروگرامما تۈزۈش دەرسلىكى',
    subtitle: 'ئۇيغۇرچە تېخنىكا ستۇدىيىسى · UyghurAI',
    accentColor: '#38BDF8',
  },
  cursor: {
    rippleEnabled: true,
    spotlightEnabled: false,
    spotlightColor: '#38BDF8',
    keystrokeHudEnabled: true,
  },
  customFontName: null,
};
