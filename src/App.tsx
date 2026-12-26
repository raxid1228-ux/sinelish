import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AnnotationToolbar } from './components/AnnotationToolbar';
import { CompactStudioBar } from './components/CompactStudioBar';
import { CountdownOverlay } from './components/CountdownOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspectorPanel } from './components/InspectorPanel';
import { SessionLibrary } from './components/SessionLibrary';
import { SourcePickerModal } from './components/SourcePickerModal';
import { StudioCanvas } from './components/StudioCanvas';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { TrimmerModal } from './components/TrimmerModal';
import { useAudioMixer } from './hooks/useAudioMixer';
import { useRecorderEngine } from './hooks/useRecorderEngine';
import { TRANSLATIONS } from './i18n/translations';
import {
  ANNOTATION_COLORS,
  AnnotationItem,
  AnnotationTool,
  CaptureRegion,
  ClickRipple,
  DEFAULT_CAPTURE_REGION,
  DEFAULT_STUDIO_SETTINGS,
  DesktopCaptureSource,
  KeystrokeItem,
  LaserPoint,
  Point2D,
  RecordedClip,
  StudioSettings,
  ToastMessage,
  ZoomState,
} from './types/studio';
import { renderStudioFrame } from './utils/canvasRenderer';
import { appendLocalLog, clearLocalLogs, readLocalLogs } from './utils/localLogger';
import {
  clamp,
  formatKeystrokeLabel,
  generateTimestampFilename,
  stepZoomState,
  validateImportedSettings,
} from './utils/studioMath';

const SETTINGS_STORAGE_KEY = 'uyghurai_proscreen_settings_v1';

function loadInitialSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_SETTINGS;
    const validated = validateImportedSettings(JSON.parse(raw));
    return validated ?? DEFAULT_STUDIO_SETTINGS;
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

function StudioWorkspace() {
  const [settings, setSettings] = useState<StudioSettings>(loadInitialSettings);
  // Start in Compact Mini Tool Mode by default; user expands to Full Studio when desired
  const [viewMode, setViewMode] = useState<'compact' | 'full'>('compact');
  const [activeTool, setActiveTool] = useState<AnnotationTool>('pointer');
  const [annotationColor, setAnnotationColor] = useState<string>(ANNOTATION_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(6);
  const [zoomActive, setZoomActive] = useState<boolean>(false);
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [clips, setClips] = useState<RecordedClip[]>([]);
  const [previewClip, setPreviewClip] = useState<RecordedClip | null>(null);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Region capture state
  const [region, setRegion] = useState<CaptureRegion>(DEFAULT_CAPTURE_REGION);
  const [isSelectingRegion, setIsSelectingRegion] = useState<boolean>(false);

  // Electron native desktop source picker state
  const [sourcePickerOpen, setSourcePickerOpen] = useState<boolean>(false);
  const [sourcePickerLoading, setSourcePickerLoading] = useState<boolean>(false);
  const [desktopSources, setDesktopSources] = useState<DesktopCaptureSource[]>([]);
  const pendingRegionFlowRef = useRef<boolean>(false);

  // Master persistent compositing canvas (never unmounts across compact <-> full transitions!)
  const masterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Visible preview canvas mounted inside Full Studio
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const customBgImageRef = useRef<HTMLImageElement | null>(null);
  const watermarkLogoImageRef = useRef<HTMLImageElement | null>(null);

  // Real-time interactive refs for 60fps canvas loop (zero React setState inside rAF)
  const settingsRef = useRef(settings);
  const viewModeRef = useRef(viewMode);
  const regionRef = useRef<CaptureRegion>(region);
  const isSelectingRegionRef = useRef<boolean>(false);
  const annotationsRef = useRef<AnnotationItem[]>([]);
  const activeAnnotationRef = useRef<AnnotationItem | null>(null);
  const laserPointsRef = useRef<LaserPoint[]>([]);
  const ripplesRef = useRef<ClickRipple[]>([]);
  const keystrokesRef = useRef<KeystrokeItem[]>([]);
  const pointerPosRef = useRef<Point2D | null>(null);
  const lowerThirdProgressRef = useRef<number>(settings.lowerThird.visible ? 1 : 0);
  const zoomStateRef = useRef<ZoomState>({
    active: false,
    targetScale: settings.zoomLevel,
    currentScale: 1,
    targetX: 0.5,
    targetY: 0.5,
    currentX: 0.5,
    currentY: 0.5,
  });

  const t = TRANSLATIONS[settings.language];

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  // Sync HTML lang, dir, theme class, and persist settings cleanly
  useEffect(() => {
    settingsRef.current = settings;
    const html = document.documentElement;
    html.lang = settings.language;
    html.dir = settings.language === 'ug' ? 'rtl' : 'ltr';
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }

    const baseStack =
      "'UKIJ Tuz', 'Alkatip Asliye', 'Alkatip Tor', 'Bahij TheSansArabic', 'Microsoft Uighur', 'Segoe UI', system-ui, -apple-system, sans-serif";
    html.style.setProperty(
      '--studio-font-stack',
      settings.customFontName ? `'${settings.customFontName}', ${baseStack}` : baseStack
    );

    try {
      const toSave: StudioSettings = {
        ...settings,
        pip: { ...settings.pip, enabled: false },
        audio: { ...settings.audio, micEnabled: false },
        frame: { ...settings.frame, customBgDataUrl: null },
        watermark: { ...settings.watermark, imageDataUrl: null },
        customFontName: null,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // ignore quota
    }
  }, [settings]);

  useEffect(() => {
    regionRef.current = region;
  }, [region]);

  useEffect(() => {
    isSelectingRegionRef.current = isSelectingRegion;
  }, [isSelectingRegion]);

  useEffect(() => {
    zoomStateRef.current.active = zoomActive;
    zoomStateRef.current.targetScale = settings.zoomLevel;
  }, [zoomActive, settings.zoomLevel]);

  useEffect(() => {
    annotationsRef.current = annotations;
  }, [annotations]);

  // Decode custom frame background image when updated
  useEffect(() => {
    const src = settings.frame.customBgDataUrl;
    if (!src) {
      customBgImageRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      customBgImageRef.current = img;
    };
    img.src = src;
  }, [settings.frame.customBgDataUrl]);

  // Decode custom watermark logo image when updated
  useEffect(() => {
    const src = settings.watermark.imageDataUrl;
    if (!src) {
      watermarkLogoImageRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      watermarkLogoImageRef.current = img;
    };
    img.src = src;
  }, [settings.watermark.imageDataUrl]);

  const audioMixer = useAudioMixer(settings.audio);

  const handleClipCreated = useCallback((clip: RecordedClip) => {
    setClips((prev) => [clip, ...prev]);
  }, []);

  // Automatically collapse to Compact Recording Bar right after countdown ends for peak video quality
  const handleRecordingActuallyStarted = useCallback(() => {
    setIsSelectingRegion(false);
    setViewMode('compact');
  }, []);

  // Automatically expand to Full Studio whenever recording finishes
  const handleRecordingFinished = useCallback((saved: boolean) => {
    if (saved) {
      setViewMode('full');
      window.proScreenDesktop?.setWindowMode?.('expanded');
    }
  }, []);

  const recorder = useRecorderEngine({
    canvasRef: masterCanvasRef,
    settings,
    getMixedAudioStream: audioMixer.getMixedAudioStream,
    attachSystemStream: audioMixer.attachSystemStream,
    attachMicStream: audioMixer.attachMicStream,
    onNotify: notify,
    t,
    onClipCreated: handleClipCreated,
    onRecordingActuallyStarted: handleRecordingActuallyStarted,
    onRecordingFinished: handleRecordingFinished,
  });

  // Sync Electron frameless floating transparency class on <html>
  useEffect(() => {
    const isDesktop = Boolean(window.proScreenDesktop?.isDesktop);
    if (isDesktop && viewMode === 'compact') {
      document.documentElement.classList.add('desktop-floating-transparent');
    } else {
      document.documentElement.classList.remove('desktop-floating-transparent');
    }
    return () => {
      document.documentElement.classList.remove('desktop-floating-transparent');
    };
  }, [viewMode]);

  // Sync Electron desktop window mode: hides to bottom-right System Tray (off Taskbar) when recording starts!
  useEffect(() => {
    const bridge = window.proScreenDesktop;
    if (!bridge?.setWindowMode) return;
    if (viewMode === 'full') {
      bridge.setWindowMode('expanded');
    } else if (recorder.status === 'recording' || recorder.status === 'paused') {
      bridge.setWindowMode('recording-tray');
    } else {
      bridge.setWindowMode('compact');
    }
  }, [viewMode, recorder.status]);

  // Sync Electron centered full-monitor Countdown Overlay
  useEffect(() => {
    const bridge = window.proScreenDesktop;
    if (!bridge?.showCountdownOverlay) return;
    bridge.showCountdownOverlay(recorder.countdownValue, t.countdownHintF10);
  }, [recorder.countdownValue, t.countdownHintF10]);

  // Subscribe to Electron OS-level global F10 Stop Recording shortcut -> stop AND expand to Full Studio immediately!
  useEffect(() => {
    const bridge = window.proScreenDesktop;
    if (!bridge?.onGlobalStopRecording) return;
    return bridge.onGlobalStopRecording(() => {
      if (
        recorder.status === 'recording' ||
        recorder.status === 'paused' ||
        recorder.status === 'countdown'
      ) {
        recorder.stopRecording();
        setViewMode('full');
        bridge.setWindowMode?.('expanded');
      }
    });
  }, [recorder]);

  // Subscribe to Electron System Tray menu view-mode requests
  useEffect(() => {
    const bridge = window.proScreenDesktop;
    if (!bridge?.onRequestViewMode) return;
    return bridge.onRequestViewMode((requestedMode) => {
      setViewMode(requestedMode);
    });
  }, []);

  // Reset region overlay if screen is disconnected
  useEffect(() => {
    if (!recorder.hasLiveScreen) {
      setIsSelectingRegion(false);
    }
  }, [recorder.hasLiveScreen]);

  // Sync live state refs for the canvas animation loop
  const liveRefs = useRef({
    hasLiveScreen: false,
    hasLiveWebcam: false,
    captureMode: recorder.captureMode,
    isRecording: false,
    countdownValue: null as number | null,
  });
  useEffect(() => {
    liveRefs.current.hasLiveScreen = recorder.hasLiveScreen;
    liveRefs.current.hasLiveWebcam = recorder.hasLiveWebcam;
    liveRefs.current.captureMode = recorder.captureMode;
    liveRefs.current.isRecording = recorder.status !== 'idle';
    liveRefs.current.countdownValue = recorder.countdownValue;
  }, [
    recorder.hasLiveScreen,
    recorder.hasLiveWebcam,
    recorder.captureMode,
    recorder.status,
    recorder.countdownValue,
  ]);

  // Master Canvas 2D Compositing Loop (renders onto persistent masterCanvas, blits to previewCanvas when expanded)
  useEffect(() => {
    let rafId = 0;
    let lastRenderTime = 0;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);

      const desiredScale = zoomStateRef.current.active ? zoomStateRef.current.targetScale : 1;
      const desiredX = zoomStateRef.current.active ? zoomStateRef.current.targetX : 0.5;
      const desiredY = zoomStateRef.current.active ? zoomStateRef.current.targetY : 0.5;
      const isZoomSettling =
        Math.abs(desiredScale - zoomStateRef.current.currentScale) > 0.002 ||
        Math.abs(desiredX - zoomStateRef.current.currentX) > 0.001 ||
        Math.abs(desiredY - zoomStateRef.current.currentY) > 0.001;

      const isActiveMotion =
        liveRefs.current.isRecording ||
        liveRefs.current.hasLiveScreen ||
        liveRefs.current.hasLiveWebcam ||
        activeAnnotationRef.current !== null ||
        laserPointsRef.current.length > 0 ||
        ripplesRef.current.length > 0 ||
        keystrokesRef.current.length > 0 ||
        isZoomSettling ||
        (settingsRef.current.lowerThird.visible && lowerThirdProgressRef.current < 0.999) ||
        (!settingsRef.current.lowerThird.visible && lowerThirdProgressRef.current > 0.001);

      const targetIntervalMs = isActiveMotion
        ? 1000 / Math.max(24, settingsRef.current.fps)
        : 220;

      if (lastRenderTime !== 0 && now - lastRenderTime < targetIntervalMs) {
        return;
      }

      const dtSec = lastRenderTime === 0 ? 1 / 60 : clamp((now - lastRenderTime) / 1000, 0.001, 0.1);
      lastRenderTime = now;

      zoomStateRef.current = stepZoomState(zoomStateRef.current, dtSec);

      const targetLt = settingsRef.current.lowerThird.visible ? 1 : 0;
      const ltStep = dtSec * 3.8;
      if (lowerThirdProgressRef.current < targetLt) {
        lowerThirdProgressRef.current = Math.min(1, lowerThirdProgressRef.current + ltStep);
      } else if (lowerThirdProgressRef.current > targetLt) {
        lowerThirdProgressRef.current = Math.max(0, lowerThirdProgressRef.current - ltStep);
      }

      if (laserPointsRef.current.length > 0) {
        laserPointsRef.current = laserPointsRef.current.filter((p) => now - p.timestamp <= 850);
      }
      if (ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current.filter((r) => now - r.startTime <= 700);
      }
      if (keystrokesRef.current.length > 0) {
        keystrokesRef.current = keystrokesRef.current.filter((k) => now - k.timestamp <= 1650);
      }

      const masterCanvas = masterCanvasRef.current;
      const masterCtx = masterCanvas?.getContext('2d');
      if (masterCanvas && masterCtx) {
        // Countdown is rendered by CountdownOverlay (not baked onto canvas)
        renderStudioFrame({
          ctx: masterCtx,
          width: masterCanvas.width,
          height: masterCanvas.height,
          nowMs: now,
          settings: settingsRef.current,
          captureMode: liveRefs.current.captureMode,
          region: regionRef.current,
          isSelectingRegion: isSelectingRegionRef.current,
          screenVideo: recorder.screenVideoRef.current,
          hasLiveScreen: liveRefs.current.hasLiveScreen,
          webcamVideo: recorder.webcamVideoRef.current,
          hasLiveWebcam: liveRefs.current.hasLiveWebcam,
          customBgImage: customBgImageRef.current,
          watermarkLogoImage: watermarkLogoImageRef.current,
          zoomState: zoomStateRef.current,
          annotations: annotationsRef.current,
          activeAnnotation: activeAnnotationRef.current,
          laserPoints: laserPointsRef.current,
          ripples: ripplesRef.current,
          keystrokes: keystrokesRef.current,
          pointerPos: pointerPosRef.current,
          lowerThirdProgress: lowerThirdProgressRef.current,
          countdownValue: null,
        });

        // Only blit to visible preview canvas when expanded to Full Studio (zero preview cost in Compact Mode!)
        if (viewModeRef.current === 'full') {
          const previewCanvas = previewCanvasRef.current;
          const previewCtx = previewCanvas?.getContext('2d');
          if (previewCanvas && previewCtx) {
            previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
            previewCtx.drawImage(
              masterCanvas,
              0,
              0,
              previewCanvas.width,
              previewCanvas.height
            );
          }
        }
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [recorder.screenVideoRef, recorder.webcamVideoRef]);

  // Revoke all recorded clip blob URLs on unmount
  const clipsRef = useRef<RecordedClip[]>([]);
  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);
  useEffect(() => {
    return () => {
      clipsRef.current.forEach((c) => URL.revokeObjectURL(c.url));
    };
  }, []);

  // Global Keyboard Shortcuts (F10 Stop, Alt+R, Alt+P, Alt+M, Alt+Z, Alt+L, Alt+K) + Keystroke HUD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Primary F10 shortcut: immediately stop & save recording AND switch to Full Studio mode
      if (e.key === 'F10') {
        e.preventDefault();
        if (
          recorder.status === 'recording' ||
          recorder.status === 'paused' ||
          recorder.status === 'countdown'
        ) {
          recorder.stopRecording();
          setViewMode('full');
          window.proScreenDesktop?.setWindowMode?.('expanded');
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTextInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      // Record keystroke badge for HUD only when NOT typing inside form inputs
      if (!isTextInput && settingsRef.current.cursor.keystrokeHudEnabled) {
        const label = formatKeystrokeLabel({
          key: e.key,
          ctrlKey: e.ctrlKey,
          altKey: e.altKey,
          shiftKey: e.shiftKey,
          metaKey: e.metaKey,
        });
        if (label) {
          keystrokesRef.current = [
            ...keystrokesRef.current.slice(-4),
            {
              id: `ks_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              label,
              timestamp: performance.now(),
            },
          ];
        }
      }

      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();

      if (key === 'r') {
        e.preventDefault();
        if (recorder.status === 'idle') recorder.startRecording();
        else if (recorder.status === 'recording' || recorder.status === 'paused') {
          recorder.stopRecording();
        }
      } else if (key === 'p') {
        e.preventDefault();
        if (recorder.status === 'recording' || recorder.status === 'paused') {
          recorder.pauseOrResume();
        }
      } else if (key === 'm') {
        e.preventDefault();
        setSettings((prev) => ({
          ...prev,
          audio: { ...prev.audio, micMuted: !prev.audio.micMuted },
        }));
      } else if (key === 'z') {
        e.preventDefault();
        setZoomActive((prev) => !prev);
      } else if (key === 'l') {
        e.preventDefault();
        setSettings((prev) => ({
          ...prev,
          lowerThird: { ...prev.lowerThird, visible: !prev.lowerThird.visible },
        }));
      } else if (key === 'k') {
        e.preventDefault();
        recorder.addMarker();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recorder]);

  // Electron desktop source picker loader
  const fetchDesktopSources = useCallback(async () => {
    if (!window.proScreenDesktop?.getDesktopSources) return;
    setSourcePickerLoading(true);
    try {
      const list = await window.proScreenDesktop.getDesktopSources();
      setDesktopSources(list);
    } catch {
      setDesktopSources([]);
    } finally {
      setSourcePickerLoading(false);
    }
  }, []);

  const initiateScreenSelection = useCallback(
    async (openRegionAfter: boolean) => {
      pendingRegionFlowRef.current = openRegionAfter;

      if (window.proScreenDesktop?.getDesktopSources) {
        setViewMode('full');
        setSourcePickerOpen(true);
        await fetchDesktopSources();
        return;
      }

      const ok = await recorder.requestScreenCapture(
        undefined,
        openRegionAfter ? 'region' : 'screen'
      );
      if (ok && openRegionAfter) {
        setViewMode('full');
        setRegion((prev) => ({ ...prev, enabled: true }));
        setIsSelectingRegion(true);
      } else if (ok) {
        setIsSelectingRegion(false);
      }
    },
    [fetchDesktopSources, recorder]
  );

  const handleDesktopSourcePicked = async (sourceId: string) => {
    setSourcePickerOpen(false);
    const openRegionAfter = pendingRegionFlowRef.current;
    const ok = await recorder.requestScreenCapture(
      sourceId,
      openRegionAfter ? 'region' : 'screen'
    );
    if (ok && openRegionAfter) {
      setViewMode('full');
      setRegion((prev) => ({ ...prev, enabled: true }));
      setIsSelectingRegion(true);
    } else if (ok) {
      setIsSelectingRegion(false);
    }
  };

  // Normalized canvas pointer coordinate helper
  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!recorder.hasActiveSource || isSelectingRegion) return;
    const pt = getNormalizedPoint(e);
    pointerPosRef.current = pt;

    if (settings.cursor.rippleEnabled) {
      ripplesRef.current.push({
        id: `rip_${Date.now()}_${Math.random()}`,
        x: pt.x,
        y: pt.y,
        startTime: performance.now(),
        color: settings.cursor.spotlightColor || '#38BDF8',
      });
    }

    if (activeTool === 'pen' || activeTool === 'arrow' || activeTool === 'rect') {
      e.currentTarget.setPointerCapture(e.pointerId);
      activeAnnotationRef.current = {
        id: `ann_${Date.now()}`,
        tool: activeTool,
        color: annotationColor,
        strokeWidth,
        points: [pt, pt],
      };
      return;
    }

    if (activeTool === 'laser') {
      laserPointsRef.current.push({ ...pt, timestamp: performance.now() });
      return;
    }

    if (zoomActive) {
      zoomStateRef.current.targetX = pt.x;
      zoomStateRef.current.targetY = pt.y;
      zoomStateRef.current.targetScale = settings.zoomLevel;
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!recorder.hasActiveSource || isSelectingRegion) return;
    const pt = getNormalizedPoint(e);
    pointerPosRef.current = pt;

    if (activeTool === 'laser') {
      laserPointsRef.current.push({ ...pt, timestamp: performance.now() });
      return;
    }

    if (activeAnnotationRef.current) {
      if (activeAnnotationRef.current.tool === 'pen') {
        activeAnnotationRef.current.points.push(pt);
      } else {
        activeAnnotationRef.current.points = [activeAnnotationRef.current.points[0], pt];
      }
      return;
    }

    if (zoomActive && activeTool === 'pointer') {
      zoomStateRef.current.targetX = pt.x;
      zoomStateRef.current.targetY = pt.y;
    }
  };

  const handleCanvasPointerUp = () => {
    if (activeAnnotationRef.current) {
      const completed = activeAnnotationRef.current;
      activeAnnotationRef.current = null;
      setAnnotations((prev) => [...prev, completed]);
    }
  };

  const handleCanvasPointerLeave = () => {
    pointerPosRef.current = null;
    if (activeAnnotationRef.current) {
      const completed = activeAnnotationRef.current;
      activeAnnotationRef.current = null;
      setAnnotations((prev) => [...prev, completed]);
    }
  };

  const handleToggleWebcam = async (enable: boolean) => {
    const ok = await recorder.toggleWebcam(enable);
    setSettings((prev) => ({ ...prev, pip: { ...prev.pip, enabled: ok } }));
  };

  const handleToggleMic = async (enable: boolean) => {
    const ok = await recorder.toggleMic(enable);
    setSettings((prev) => ({ ...prev, audio: { ...prev.audio, micEnabled: ok } }));
  };

  const handleSelectMicDevice = (deviceId: string) => {
    setSettings((prev) => ({ ...prev, selectedMicDeviceId: deviceId }));
    if (recorder.hasLiveMic) {
      recorder.toggleMic(true, deviceId);
    }
  };

  const handleSelectCamDevice = (deviceId: string) => {
    setSettings((prev) => ({ ...prev, selectedCamDeviceId: deviceId }));
    if (recorder.hasLiveWebcam) {
      recorder.toggleWebcam(true, deviceId);
    }
  };

  const handleUploadBgImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSettings((prev) => ({
          ...prev,
          frame: { ...prev.frame, enabled: true, customBgDataUrl: reader.result as string },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadLogoImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSettings((prev) => ({
          ...prev,
          watermark: {
            ...prev.watermark,
            enabled: true,
            mode: 'image',
            imageDataUrl: reader.result as string,
          },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadCustomFont = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const familyName = `UyghurCustom_${Date.now().toString(36)}`;
      const fontFace = new FontFace(familyName, buffer);
      const loaded = await fontFace.load();
      document.fonts.add(loaded);
      setSettings((prev) => ({ ...prev, customFontName: familyName }));
      notify('success', t.toastFontLoaded);
      appendLocalLog('INFO', 'font', `Custom font loaded (${file.name.slice(0, 32)})`);
    } catch (err) {
      appendLocalLog('ERROR', 'font', `FontFace load failed: ${String(err)}`);
      notify('error', t.toastFontError);
    }
  };

  const handleDownloadClip = (clip: RecordedClip) => {
    const a = document.createElement('a');
    a.href = clip.url;
    a.download = `${clip.title.replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_')}.${clip.extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDeleteClip = (id: string) => {
    setClips((prev) => {
      const target = prev.find((c) => c.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((c) => c.id !== id);
    });
    if (previewClip?.id === id) {
      setPreviewClip(null);
    }
  };

  const handleExportSettings = () => {
    const payload = JSON.stringify(
      {
        app: 'ProScreen Studio Pro (UyghurAI)',
        version: '1.3.0',
        exportedAt: new Date().toISOString(),
        settings: {
          ...settings,
          frame: { ...settings.frame, customBgDataUrl: null },
          watermark: { ...settings.watermark, imageDataUrl: null },
        },
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generateTimestampFilename('ProScreen_Settings', 'json');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('success', t.toastSettingsExported);
  };

  const handleImportSettings = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidate = parsed?.settings ?? parsed;
        const validated = validateImportedSettings(candidate);
        if (!validated) {
          notify('error', t.toastSettingsInvalid);
          return;
        }
        setSettings(validated);
        notify('success', t.toastSettingsImported);
      } catch {
        notify('error', t.toastSettingsInvalid);
      }
    };
    reader.readAsText(file);
  };

  const handleExportLogs = () => {
    const logs = readLocalLogs();
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generateTimestampFilename('ProScreen_LocalLogs', 'json');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('success', t.toastLogsExported);
  };

  const handleCleanReset = () => {
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // ignore
    }
    clearLocalLogs();
    setSettings(DEFAULT_STUDIO_SETTINGS);
    setAnnotations([]);
    setRegion(DEFAULT_CAPTURE_REGION);
    setIsSelectingRegion(false);
    setZoomActive(false);
    notify('info', t.toastCleanResetDone);
  };

  return (
    <>
      {/* Persistent off-layout master compositing canvas: never unmounts across Compact <-> Full transitions */}
      <canvas
        ref={masterCanvasRef}
        width={recorder.canvasSize.width}
        height={recorder.canvasSize.height}
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 w-[160px] h-[90px] opacity-0 pointer-events-none"
      />

      {viewMode === 'compact' ? (
        <CompactStudioBar
          t={t}
          language={settings.language}
          theme={settings.theme}
          status={recorder.status}
          captureMode={recorder.captureMode}
          hasLiveScreen={recorder.hasLiveScreen}
          hasLiveWebcam={recorder.hasLiveWebcam}
          hasLiveMic={recorder.hasLiveMic}
          hasActiveSource={recorder.hasActiveSource}
          regionEnabled={region.enabled}
          elapsedSec={recorder.elapsedSec}
          autoStopRemainingSec={recorder.autoStopRemainingSec}
          vuLevel={audioMixer.vuLevel}
          countdown={settings.countdown}
          canvasSize={recorder.canvasSize}
          fps={settings.fps}
          clipsCount={clips.length}
          markersCount={recorder.markers.length}
          onSelectScreen={() => initiateScreenSelection(false)}
          onSelectRegionFlow={() => initiateScreenSelection(true)}
          onStartWebcamOnly={() => {
            setRegion(DEFAULT_CAPTURE_REGION);
            setIsSelectingRegion(false);
            recorder.startWebcamOnlyMode();
          }}
          onStopAllSources={() => {
            setRegion(DEFAULT_CAPTURE_REGION);
            setIsSelectingRegion(false);
            recorder.stopAllSources();
          }}
          onToggleMic={() => {
            handleToggleMic(!recorder.hasLiveMic);
          }}
          onToggleWebcam={() => {
            handleToggleWebcam(!recorder.hasLiveWebcam);
          }}
          onChangeCountdown={(c) => setSettings((prev) => ({ ...prev, countdown: c }))}
          onStartRecording={recorder.startRecording}
          onPauseOrResume={recorder.pauseOrResume}
          onStopRecording={recorder.stopRecording}
          onDiscardRecording={recorder.discardRecording}
          onAddMarker={recorder.addMarker}
          onExpandToFull={() => setViewMode('full')}
          onToggleLanguage={() =>
            setSettings((prev) => ({
              ...prev,
              language: prev.language === 'ug' ? 'en' : 'ug',
            }))
          }
          onToggleTheme={() =>
            setSettings((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onOpenAbout={() => setAboutOpen(true)}
        />
      ) : (
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
          <TopBar
            t={t}
            language={settings.language}
            theme={settings.theme}
            status={recorder.status}
            elapsedSec={recorder.elapsedSec}
            autoStopRemainingSec={recorder.autoStopRemainingSec}
            estimatedBytes={recorder.estimatedBytes}
            canvasSize={recorder.canvasSize}
            fps={settings.fps}
            onCompactMode={() => setViewMode('compact')}
            onToggleLanguage={() =>
              setSettings((prev) => ({
                ...prev,
                language: prev.language === 'ug' ? 'en' : 'ug',
              }))
            }
            onToggleTheme={() =>
              setSettings((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            onOpenAbout={() => setAboutOpen(true)}
          />

          {/* Main 3-Column Full Studio Workspace */}
          <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 lg:px-6 py-4 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_310px] gap-4 items-start">
            {/* Session Library Sidebar */}
            <div className="order-3 lg:order-1">
              <SessionLibrary
                t={t}
                clips={clips}
                onRenameClip={(id, title) =>
                  setClips((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)))
                }
                onPreviewClip={(clip) => setPreviewClip(clip)}
                onDownloadClip={handleDownloadClip}
                onDeleteClip={handleDeleteClip}
              />
            </div>

            {/* Central Stage: Annotation Toolbar + Live Canvas + Workflow Controls */}
            <div className="order-1 lg:order-2 flex flex-col gap-3 min-w-0">
              <AnnotationToolbar
                t={t}
                activeTool={activeTool}
                color={annotationColor}
                strokeWidth={strokeWidth}
                zoomActive={zoomActive}
                lowerThirdVisible={settings.lowerThird.visible}
                hasAnnotations={annotations.length > 0}
                onSelectTool={setActiveTool}
                onSelectColor={setAnnotationColor}
                onSelectStrokeWidth={setStrokeWidth}
                onUndo={() => setAnnotations((prev) => prev.slice(0, -1))}
                onClearAll={() => setAnnotations([])}
                onToggleZoom={() => setZoomActive((prev) => !prev)}
                onResetZoom={() => {
                  setZoomActive(false);
                  zoomStateRef.current.targetX = 0.5;
                  zoomStateRef.current.targetY = 0.5;
                }}
                onToggleLowerThird={() =>
                  setSettings((prev) => ({
                    ...prev,
                    lowerThird: { ...prev.lowerThird, visible: !prev.lowerThird.visible },
                  }))
                }
              />

              <StudioCanvas
                t={t}
                canvasRef={previewCanvasRef}
                canvasSize={recorder.canvasSize}
                sourceNativeDims={recorder.sourceNativeDims}
                aspectRatio={settings.aspectRatio}
                status={recorder.status}
                captureMode={recorder.captureMode}
                hasLiveScreen={recorder.hasLiveScreen}
                hasActiveSource={recorder.hasActiveSource}
                region={region}
                isSelectingRegion={isSelectingRegion}
                markersCount={recorder.markers.length}
                countdown={settings.countdown}
                activeTool={activeTool}
                zoomActive={zoomActive}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={handleCanvasPointerLeave}
                onSelectScreen={() => initiateScreenSelection(false)}
                onSelectRegionFlow={() => initiateScreenSelection(true)}
                onStartWebcamOnly={() => {
                  setRegion(DEFAULT_CAPTURE_REGION);
                  setIsSelectingRegion(false);
                  recorder.startWebcamOnlyMode();
                }}
                onStopAllSources={() => {
                  setRegion(DEFAULT_CAPTURE_REGION);
                  setIsSelectingRegion(false);
                  recorder.stopAllSources();
                }}
                onUpdateRegion={setRegion}
                onToggleRegionSelection={(open) => {
                  if (open && !region.enabled) {
                    setRegion((prev) => ({ ...prev, enabled: true }));
                  }
                  setIsSelectingRegion(open);
                }}
                onApplyRegion={() => {
                  setRegion((prev) => ({ ...prev, enabled: true }));
                  setIsSelectingRegion(false);
                  notify('success', t.toastRegionApplied);
                }}
                onResetRegion={() => {
                  setRegion(DEFAULT_CAPTURE_REGION);
                  setIsSelectingRegion(false);
                  notify('info', t.toastRegionCleared);
                }}
                onChangeCountdown={(c) => setSettings((prev) => ({ ...prev, countdown: c }))}
                onStartRecording={recorder.startRecording}
                onPauseOrResume={recorder.pauseOrResume}
                onStopRecording={recorder.stopRecording}
                onDiscardRecording={recorder.discardRecording}
                onAddMarker={recorder.addMarker}
                onTakeSnapshot={recorder.takeSnapshot}
              />
            </div>

            {/* Inspector Controls Panel */}
            <div className="order-2 lg:order-3">
              <InspectorPanel
                t={t}
                settings={settings}
                codecLabel={recorder.activeCodec.label}
                isRecording={recorder.status !== 'idle'}
                hasLiveWebcam={recorder.hasLiveWebcam}
                hasLiveMic={recorder.hasLiveMic}
                hasSystemAudio={audioMixer.hasSystemAudio}
                vuLevel={audioMixer.vuLevel}
                devices={recorder.devices}
                onRefreshDevices={recorder.refreshDevices}
                onSelectMicDevice={handleSelectMicDevice}
                onSelectCamDevice={handleSelectCamDevice}
                onUpdateSettings={setSettings}
                onToggleWebcam={handleToggleWebcam}
                onToggleMic={handleToggleMic}
                onUploadBgImage={handleUploadBgImage}
                onUploadLogoImage={handleUploadLogoImage}
                onUploadCustomFont={handleUploadCustomFont}
                onResetCustomFont={() =>
                  setSettings((prev) => ({ ...prev, customFontName: null }))
                }
              />
            </div>
          </main>

          {/* Clean UyghurAI Footer */}
          <footer className="px-4 lg:px-6 py-3 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>{t.footerCredit}</span>
            <span>{t.footerOfflineNote}</span>
          </footer>
        </div>
      )}

      {/* Full-Screen Centered Big Countdown Overlay */}
      <CountdownOverlay t={t} countdownValue={recorder.countdownValue} />

      {/* Modals & Toasts */}
      {sourcePickerOpen && (
        <SourcePickerModal
          t={t}
          sources={desktopSources}
          loading={sourcePickerLoading}
          onRefresh={fetchDesktopSources}
          onSelectSource={handleDesktopSourcePicked}
          onClose={() => setSourcePickerOpen(false)}
        />
      )}

      {previewClip && (
        <TrimmerModal
          t={t}
          clip={previewClip}
          onClose={() => setPreviewClip(null)}
          onDownloadFull={handleDownloadClip}
          onNotify={notify}
        />
      )}

      {aboutOpen && (
        <AboutModal
          t={t}
          onClose={() => setAboutOpen(false)}
          onExportSettings={handleExportSettings}
          onImportSettings={handleImportSettings}
          onExportLogs={handleExportLogs}
          onCleanReset={handleCleanReset}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioWorkspace />
    </ErrorBoundary>
  );
}
