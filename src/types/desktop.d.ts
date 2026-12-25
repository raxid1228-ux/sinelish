import { DesktopCaptureSource } from './studio';

export interface ProScreenDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getDesktopSources?: () => Promise<DesktopCaptureSource[]>;
  selectDesktopSource?: (sourceId: string) => Promise<boolean>;
}

declare global {
  interface Window {
    proScreenDesktop?: ProScreenDesktopBridge;
  }
}

export {};
