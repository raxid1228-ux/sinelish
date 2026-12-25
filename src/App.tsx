import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AnnotationToolbar } from './components/AnnotationToolbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspectorPanel } from './components/InspectorPanel';
import { SessionLibrary } from './components/SessionLibrary';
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
  ClickRipple,
  DEFAULT_STUDIO_SETTINGS,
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
  const [activeTool, setActiveTool] = useState<AnnotationTool>('pointer');
  const [annotationColor, setAnnotationColor] = useState<string>(ANNOTATION_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(6);
  const [zoomActive, setZoomActive] = useState<boolean>(false);
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [clips, setClips] = useState<RecordedClip[]>([]);
  const [previewClip, setPreviewClip] = useState<RecordedClip | null>(null);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customBgImageRef = useRef<HTMLImageElement | null>(null);
  const watermarkLogoImageRef = useRef<HTMLImageElement | null>(null);

  // Real-time interactive refs for 60fps canvas loop (zero React setState inside rAF)
  const settingsRef = useRef(settings);
  const annotationsRef = useRef<AnnotationItem[]>([]);
  const activeAnnotationRef = useRef<AnnotationItem | null>(null);
  const laserPointsRef = useRef<LaserPoint[]>([]);
  const ripplesRef = useRef<ClickRipple[]>([]);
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

    // Update CSS font stack when custom Uyghur font is loaded
    const baseStack =
      "'UKIJ Tuz', 'Alkatip Asliye', 'Alkatip Tor', 'Bahij TheSansArabic', 'Microsoft Uighur', 'Segoe UI', system-ui, -apple-system, sans-serif";
    html.style.setProperty(
      '--studio-font-stack',
      settings.customFontName ? `'${settings.customFontName}', ${baseStack}` : baseStack
    );

    // Persist lightweight settings (skip large data URLs to stay well within localStorage quota)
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

  // Keep zoom target scale synchronized with zoomLevel & active toggle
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

  const recorder = useRecorderEngine({
    canvasRef,
    settings,
    getMixedAudioStream: audioMixer.getMixedAudioStream,
    attachSystemStream: audioMixer.attachSystemStream,
    attachMicStream: audioMixer.attachMicStream,
    onNotify: notify,
    t,
    onClipCreated: handleClipCreated,
  });

  // Sync live state refs for the canvas animation loop
  const liveRefs = useRef({
    hasLiveScreen: false,
    hasLiveWebcam: false,
    isRecording: false,
    countdownValue: null as number | null,
  });
  useEffect(() => {
    liveRefs.current.hasLiveScreen = recorder.hasLiveScreen;
    liveRefs.current.hasLiveWebcam = recorder.hasLiveWebcam;
    liveRefs.current.isRecording = recorder.status !== 'idle';
    liveRefs.current.countdownValue = recorder.countdownValue;
  }, [recorder.hasLiveScreen, recorder.hasLiveWebcam, recorder.status, recorder.countdownValue]);

  // Master Canvas 2D Compositing Loop (adaptive low-footprint pacing when idle, full FPS when active)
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
        isZoomSettling ||
        (settingsRef.current.lowerThird.visible && lowerThirdProgressRef.current < 0.999) ||
        (!settingsRef.current.lowerThird.visible && lowerThirdProgressRef.current > 0.001);

      const targetIntervalMs = isActiveMotion
        ? 1000 / Math.max(24, settingsRef.current.fps)
        : 140; // gentle low-CPU idle preview

      if (lastRenderTime !== 0 && now - lastRenderTime < targetIntervalMs) {
        return;
      }

      const dtSec = lastRenderTime === 0 ? 1 / 60 : clamp((now - lastRenderTime) / 1000, 0.001, 0.1);
      lastRenderTime = now;

      // Step smooth zoom interpolation
      zoomStateRef.current = stepZoomState(zoomStateRef.current, dtSec);

      // Step lower-third slide animation (smooth ~280ms)
      const targetLt = settingsRef.current.lowerThird.visible ? 1 : 0;
      const ltStep = dtSec * 3.8;
      if (lowerThirdProgressRef.current < targetLt) {
        lowerThirdProgressRef.current = Math.min(1, lowerThirdProgressRef.current + ltStep);
      } else if (lowerThirdProgressRef.current > targetLt) {
        lowerThirdProgressRef.current = Math.max(0, lowerThirdProgressRef.current - ltStep);
      }

      // Prune expired laser points (> 850ms) and ripples (> 700ms)
      if (laserPointsRef.current.length > 0) {
        laserPointsRef.current = laserPointsRef.current.filter((p) => now - p.timestamp <= 850);
      }
      if (ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current.filter((r) => now - r.startTime <= 700);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderStudioFrame({
          ctx,
          width: canvas.width,
          height: canvas.height,
          nowMs: now,
          settings: settingsRef.current,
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
          pointerPos: pointerPosRef.current,
          lowerThirdProgress: lowerThirdProgressRef.current,
          countdownValue: liveRefs.current.countdownValue,
        });
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [recorder.screenVideoRef, recorder.webcamVideoRef]);

  // Revoke all recorded clip blob URLs on unmount to prevent memory leaks
  const clipsRef = useRef<RecordedClip[]>([]);
  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);
  useEffect(() => {
    return () => {
      clipsRef.current.forEach((c) => URL.revokeObjectURL(c.url));
    };
  }, []);

  // Global Keyboard Shortcuts: Alt+R, Alt+P, Alt+M, Alt+Z, Alt+L
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recorder]);

  // Normalized canvas pointer coordinate helper
  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);
    pointerPosRef.current = pt;

    // Trigger click ripple ring if enabled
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

    // Smooth Zoom focal point click when in pointer mode and zoom is toggled on
    if (zoomActive) {
      zoomStateRef.current.targetX = pt.x;
      zoomStateRef.current.targetY = pt.y;
      zoomStateRef.current.targetScale = settings.zoomLevel;
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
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

    // Smooth pan while mouse moves across zoomed preview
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
        version: '1.0.0',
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
    setZoomActive(false);
    notify('info', t.toastCleanResetDone);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      <TopBar
        t={t}
        language={settings.language}
        theme={settings.theme}
        status={recorder.status}
        elapsedSec={recorder.elapsedSec}
        estimatedBytes={recorder.estimatedBytes}
        canvasSize={recorder.canvasSize}
        fps={settings.fps}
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

      {/* Main 3-Column Studio Workspace (Desktop 1440px optimized, clean mobile stack) */}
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
            canvasRef={canvasRef}
            canvasSize={recorder.canvasSize}
            status={recorder.status}
            hasLiveScreen={recorder.hasLiveScreen}
            countdown={settings.countdown}
            activeTool={activeTool}
            zoomActive={zoomActive}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerLeave}
            onSelectScreen={recorder.requestScreenCapture}
            onStopScreen={recorder.stopScreenCapture}
            onChangeCountdown={(c) => setSettings((prev) => ({ ...prev, countdown: c }))}
            onStartRecording={recorder.startRecording}
            onPauseOrResume={recorder.pauseOrResume}
            onStopRecording={recorder.stopRecording}
            onDiscardRecording={recorder.discardRecording}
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

      {/* Modals & Toasts */}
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
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioWorkspace />
    </ErrorBoundary>
  );
}
