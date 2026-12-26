import { DesktopCaptureSource } from './studio';

export type DesktopWindowMode = 'compact' | 'expanded' | 'recording-compact' | 'recording-tray';
export type DesktopWindowAction = 'minimize' | 'toggle-maximize' | 'hide-to-tray' | 'close';

export interface ProScreenDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getDesktopSources?: () => Promise<DesktopCaptureSource[]>;
  selectDesktopSource?: (sourceId: string) => Promise<boolean>;
  setWindowMode?: (mode: DesktopWindowMode) => Promise<boolean>;
  windowControl?: (action: DesktopWindowAction) => Promise<boolean>;
  showCountdownOverlay?: (value: number | null, hintText?: string) => Promise<boolean>;
  onGlobalStopRecording?: (callback: () => void) => () => void;
  onRequestViewMode?: (callback: (mode: 'compact' | 'full') => void) => () => void;
}

declare global {
  interface Window {
    proScreenDesktop?: ProScreenDesktopBridge;
  }
}

export {};
