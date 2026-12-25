import { DesktopCaptureSource } from './studio';

export type DesktopWindowMode = 'compact' | 'expanded' | 'recording-compact';

export interface ProScreenDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getDesktopSources?: () => Promise<DesktopCaptureSource[]>;
  selectDesktopSource?: (sourceId: string) => Promise<boolean>;
  setWindowMode?: (mode: DesktopWindowMode) => Promise<boolean>;
  showCountdownOverlay?: (value: number | null, hintText?: string) => Promise<boolean>;
  onGlobalStopRecording?: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    proScreenDesktop?: ProScreenDesktopBridge;
  }
}

export {};
