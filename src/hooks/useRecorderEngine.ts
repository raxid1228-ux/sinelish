import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CaptureMode,
  ClipMarker,
  RecordedClip,
  RecordingStatus,
  StudioSettings,
} from '../types/studio';
import {
  CodecSelection,
  estimateRecordingSizeBytes,
  generateTimestampFilename,
  resolveCanvasDimensions,
  selectBestCodec,
  sortClipMarkers,
} from '../utils/studioMath';
import { appendLocalLog } from '../utils/localLogger';

export interface MediaDeviceList {
  mics: MediaDeviceInfo[];
  cams: MediaDeviceInfo[];
}

interface UseRecorderEngineParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  settings: StudioSettings;
  getMixedAudioStream: () => MediaStream | null;
  attachSystemStream: (stream: MediaStream | null) => void;
  attachMicStream: (stream: MediaStream | null) => void;
  onNotify: (type: 'info' | 'success' | 'warning' | 'error', text: string) => void;
  t: {
    toastSelectSourceFirst: string;
    toastScreenConnected: string;
    toastScreenDenied: string;
    toastScreenStopped: string;
    toastNoSystemAudio: string;
    toastWebcamConnected: string;
    toastWebcamDenied: string;
    toastMicConnected: string;
    toastMicDenied: string;
    toastRecStarted: string;
    toastRecSaved: string;
    toastRecDiscarded: string;
    toastAutoStopped: string;
    toastMarkerAdded: string;
    toastSnapshotSaved: string;
    toastRecorderError: string;
  };
  onClipCreated: (clip: RecordedClip) => void;
  onRecordingActuallyStarted?: () => void;
  onRecordingFinished?: (saved: boolean) => void;
}

export interface RecorderEngineHandle {
  status: RecordingStatus;
  captureMode: CaptureMode;
  countdownValue: number | null;
  elapsedSec: number;
  autoStopRemainingSec: number | null;
  estimatedBytes: number;
  activeCodec: CodecSelection;
  canvasSize: { width: number; height: number };
  sourceNativeDims: { width: number; height: number };
  hasLiveScreen: boolean;
  hasLiveWebcam: boolean;
  hasLiveMic: boolean;
  hasActiveSource: boolean;
  devices: MediaDeviceList;
  markers: ClipMarker[];
  screenVideoRef: React.RefObject<HTMLVideoElement | null>;
  webcamVideoRef: React.RefObject<HTMLVideoElement | null>;
  refreshDevices: () => Promise<void>;
  requestScreenCapture: (desktopSourceId?: string, nextMode?: CaptureMode) => Promise<boolean>;
  startWebcamOnlyMode: () => Promise<boolean>;
  stopScreenCapture: () => void;
  stopAllSources: () => void;
  toggleWebcam: (enable: boolean, preferredDeviceId?: string) => Promise<boolean>;
  toggleMic: (enable: boolean, preferredDeviceId?: string) => Promise<boolean>;
  startRecording: () => void;
  pauseOrResume: () => void;
  stopRecording: () => void;
  discardRecording: () => void;
  addMarker: () => void;
  takeSnapshot: () => void;
}

export function useRecorderEngine({
  canvasRef,
  settings,
  getMixedAudioStream,
  attachSystemStream,
  attachMicStream,
  onNotify,
  t,
  onClipCreated,
  onRecordingActuallyStarted,
  onRecordingFinished,
}: UseRecorderEngineParams): RecorderEngineHandle {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [captureMode, setCaptureMode] = useState<CaptureMode>('screen');
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hasLiveScreen, setHasLiveScreen] = useState(false);
  const [hasLiveWebcam, setHasLiveWebcam] = useState(false);
  const [hasLiveMic, setHasLiveMic] = useState(false);
  const [nativeDims, setNativeDims] = useState({ width: 1920, height: 1080 });
  const [activeCodec] = useState<CodecSelection>(() => selectBestCodec());
  const [devices, setDevices] = useState<MediaDeviceList>({ mics: [], cams: [] });
  const [markers, setMarkers] = useState<ClipMarker[]>([]);

  const screenStreamRef = useRef<MediaStream | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const markersRef = useRef<ClipMarker[]>([]);
  const discardFlagRef = useRef(false);
  const countdownTimerRef = useRef<number | null>(null);
  const startDelayTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const elapsedSecRef = useRef(0);
  const statusRef = useRef<RecordingStatus>('idle');
  const settingsRef = useRef(settings);
  const captureModeRef = useRef<CaptureMode>('screen');
  const hasLiveScreenRef = useRef(false);
  const hasLiveWebcamRef = useRef(false);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    captureModeRef.current = captureMode;
  }, [captureMode]);

  useEffect(() => {
    hasLiveScreenRef.current = hasLiveScreen;
  }, [hasLiveScreen]);

  useEffect(() => {
    hasLiveWebcamRef.current = hasLiveWebcam;
  }, [hasLiveWebcam]);

  const hasActiveSource =
    hasLiveScreen || (captureMode === 'webcam-only' && hasLiveWebcam);

  const canvasSize = resolveCanvasDimensions(
    settings.resolution,
    nativeDims.width,
    nativeDims.height,
    settings.aspectRatio
  );

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return;
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        mics: list.filter((d) => d.kind === 'audioinput'),
        cams: list.filter((d) => d.kind === 'videoinput'),
      });
    } catch {
      // ignore restricted device enumeration
    }
  }, []);

  useEffect(() => {
    refreshDevices();
    const md = navigator.mediaDevices;
    if (!md || typeof md.addEventListener !== 'function') return;
    const onChange = () => {
      refreshDevices();
    };
    md.addEventListener('devicechange', onChange);
    return () => md.removeEventListener('devicechange', onChange);
  }, [refreshDevices]);

  const clearTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (startDelayTimerRef.current !== null) {
      window.clearTimeout(startDelayTimerRef.current);
      startDelayTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const stopRecordingInternal = useCallback(
    (discard: boolean) => {
      clearTimers();
      setCountdownValue(null);
      discardFlagRef.current = discard;

      const rec = recorderRef.current;
      if (rec && (rec.state === 'recording' || rec.state === 'paused')) {
        try {
          rec.stop();
        } catch (err) {
          appendLocalLog('ERROR', 'recorder', `Stop error: ${String(err)}`);
          setStatus('idle');
          setElapsedSec(0);
          elapsedSecRef.current = 0;
        }
      } else {
        setStatus('idle');
        setElapsedSec(0);
        elapsedSecRef.current = 0;
      }
    },
    [clearTimers]
  );

  const stopScreenCapture = useCallback(() => {
    const stream = screenStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((tr) => {
        tr.onended = null;
        tr.stop();
      });
      screenStreamRef.current = null;
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
    }
    attachSystemStream(null);
    setHasLiveScreen(false);
  }, [attachSystemStream]);

  const toggleWebcam = useCallback(
    async (enable: boolean, preferredDeviceId?: string): Promise<boolean> => {
      if (!enable) {
        if (webcamStreamRef.current) {
          webcamStreamRef.current.getTracks().forEach((tr) => tr.stop());
          webcamStreamRef.current = null;
        }
        if (webcamVideoRef.current) {
          webcamVideoRef.current.srcObject = null;
        }
        setHasLiveWebcam(false);
        return false;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onNotify('error', t.toastWebcamDenied);
        return false;
      }

      const targetDeviceId = preferredDeviceId ?? settingsRef.current.selectedCamDeviceId;

      try {
        // Release previous webcam stream cleanly if switching cameras
        if (webcamStreamRef.current) {
          webcamStreamRef.current.getTracks().forEach((tr) => tr.stop());
          webcamStreamRef.current = null;
        }

        const videoConstraints: MediaTrackConstraints = targetDeviceId
          ? {
              deviceId: { exact: targetDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: 'user',
            };

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false,
          });
        } catch {
          // Graceful fallback to default camera if specific deviceId is unavailable
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: false,
          });
        }

        webcamStreamRef.current = stream;

        if (!webcamVideoRef.current) {
          const vid = document.createElement('video');
          vid.muted = true;
          vid.playsInline = true;
          webcamVideoRef.current = vid;
        }
        webcamVideoRef.current.srcObject = stream;
        await webcamVideoRef.current.play().catch(() => {});

        setHasLiveWebcam(true);
        refreshDevices();
        onNotify('success', t.toastWebcamConnected);
        appendLocalLog('INFO', 'webcam', 'Webcam enabled');
        return true;
      } catch (err) {
        appendLocalLog('WARN', 'webcam', `Webcam error: ${String(err)}`);
        onNotify('warning', t.toastWebcamDenied);
        setHasLiveWebcam(false);
        return false;
      }
    },
    [onNotify, refreshDevices, t]
  );

  const toggleMic = useCallback(
    async (enable: boolean, preferredDeviceId?: string): Promise<boolean> => {
      if (!enable) {
        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((tr) => tr.stop());
          micStreamRef.current = null;
        }
        attachMicStream(null);
        setHasLiveMic(false);
        return false;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onNotify('error', t.toastMicDenied);
        return false;
      }

      const targetDeviceId = preferredDeviceId ?? settingsRef.current.selectedMicDeviceId;

      try {
        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((tr) => tr.stop());
          micStreamRef.current = null;
        }

        const audioConstraints: MediaTrackConstraints = {
          ...(targetDeviceId ? { deviceId: { exact: targetDeviceId } } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        };

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
            video: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: false,
            },
            video: false,
          });
        }

        micStreamRef.current = stream;
        attachMicStream(stream);
        setHasLiveMic(true);
        refreshDevices();
        onNotify('success', t.toastMicConnected);
        appendLocalLog('INFO', 'audio', 'Microphone enabled');
        return true;
      } catch (err) {
        appendLocalLog('WARN', 'audio', `Mic error: ${String(err)}`);
        onNotify('warning', t.toastMicDenied);
        setHasLiveMic(false);
        return false;
      }
    },
    [attachMicStream, onNotify, refreshDevices, t]
  );

  const requestScreenCapture = useCallback(
    async (desktopSourceId?: string, nextMode: CaptureMode = 'screen'): Promise<boolean> => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        onNotify('error', t.toastScreenDenied);
        return false;
      }

      try {
        // In Electron desktop mode, tell main process which monitor/window ID was selected
        if (desktopSourceId && window.proScreenDesktop?.selectDesktopSource) {
          await window.proScreenDesktop.selectDesktopSource(desktopSourceId);
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: { ideal: settingsRef.current.fps, max: 60 },
          },
          audio: true,
        });

        stopScreenCapture();
        setCaptureMode(nextMode);

        screenStreamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const trackSettings = videoTrack.getSettings();
          if (trackSettings.width && trackSettings.height) {
            setNativeDims({ width: trackSettings.width, height: trackSettings.height });
          }

          videoTrack.onended = () => {
            appendLocalLog('INFO', 'capture', 'Display video track ended via browser UI');
            if (statusRef.current === 'recording' || statusRef.current === 'paused') {
              stopRecordingInternal(false);
              onNotify('info', t.toastScreenStopped);
            }
            stopScreenCapture();
          };
        }

        if (!screenVideoRef.current) {
          const vid = document.createElement('video');
          vid.muted = true;
          vid.playsInline = true;
          screenVideoRef.current = vid;
        }
        screenVideoRef.current.srcObject = stream;
        await screenVideoRef.current.play().catch(() => {});

        // Sync dimensions once metadata arrives if getSettings() didn't include them yet
        if (
          screenVideoRef.current.videoWidth > 0 &&
          screenVideoRef.current.videoHeight > 0
        ) {
          setNativeDims({
            width: screenVideoRef.current.videoWidth,
            height: screenVideoRef.current.videoHeight,
          });
        }

        setHasLiveScreen(true);

        if (stream.getAudioTracks().length > 0) {
          attachSystemStream(stream);
        } else {
          attachSystemStream(null);
          onNotify('warning', t.toastNoSystemAudio);
        }

        onNotify('success', t.toastScreenConnected);
        appendLocalLog('INFO', 'capture', 'Display stream acquired');
        return true;
      } catch (err) {
        appendLocalLog('WARN', 'capture', `Display capture denied: ${String(err)}`);
        onNotify('warning', t.toastScreenDenied);
        return false;
      }
    },
    [attachSystemStream, onNotify, stopRecordingInternal, stopScreenCapture, t]
  );

  const startWebcamOnlyMode = useCallback(async (): Promise<boolean> => {
    stopScreenCapture();
    const ok = hasLiveWebcamRef.current ? true : await toggleWebcam(true);
    if (ok) {
      setCaptureMode('webcam-only');
    }
    return ok;
  }, [stopScreenCapture, toggleWebcam]);

  const stopAllSources = useCallback(() => {
    if (statusRef.current === 'recording' || statusRef.current === 'paused') {
      stopRecordingInternal(false);
    }
    stopScreenCapture();
    if (captureModeRef.current === 'webcam-only') {
      toggleWebcam(false);
    }
    setCaptureMode('screen');
  }, [stopRecordingInternal, stopScreenCapture, toggleWebcam]);

  const beginMediaRecording = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      onNotify('error', t.toastRecorderError);
      return;
    }

    try {
      const fps = settingsRef.current.fps;
      const videoStream = canvas.captureStream(fps);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      const mixedAudio = getMixedAudioStream();
      if (mixedAudio) {
        mixedAudio.getAudioTracks().forEach((tr) => tracks.push(tr));
      }

      const combinedStream = new MediaStream(tracks);
      const codec = selectBestCodec();
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: settingsRef.current.bitrateMbps * 1_000_000,
      };
      if (MediaRecorder.isTypeSupported(codec.mimeType)) {
        options.mimeType = codec.mimeType;
      }

      let thumbnailUrl = '';
      try {
        thumbnailUrl = canvas.toDataURL('image/jpeg', 0.72);
      } catch {
        thumbnailUrl = '';
      }

      const recorder = new MediaRecorder(combinedStream, options);
      chunksRef.current = [];
      markersRef.current = [];
      setMarkers([]);
      discardFlagRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        appendLocalLog('ERROR', 'recorder', 'MediaRecorder runtime error');
        onNotify('error', t.toastRecorderError);
        clearTimers();
        setStatus('idle');
      };

      recorder.onstop = () => {
        clearTimers();
        videoStream.getTracks().forEach((tr) => tr.stop());

        const finalDuration = Math.max(0.5, elapsedSecRef.current);
        const savedMarkers = sortClipMarkers(markersRef.current);
        markersRef.current = [];
        setMarkers([]);
        setStatus('idle');
        setElapsedSec(0);
        elapsedSecRef.current = 0;

        if (discardFlagRef.current) {
          chunksRef.current = [];
          onNotify('info', t.toastRecDiscarded);
          onRecordingFinished?.(false);
          return;
        }

        const blob = new Blob(chunksRef.current, { type: codec.mimeType || 'video/webm' });
        chunksRef.current = [];

        if (blob.size === 0) {
          onRecordingFinished?.(false);
          return;
        }

        const clipUrl = URL.createObjectURL(blob);
        const now = new Date();
        const dims = resolveCanvasDimensions(
          settingsRef.current.resolution,
          nativeDims.width,
          nativeDims.height,
          settingsRef.current.aspectRatio
        );
        const clip: RecordedClip = {
          id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: generateTimestampFilename('ProScreen', codec.extension, now).replace(
            `.${codec.extension}`,
            ''
          ),
          blob,
          url: clipUrl,
          thumbnailUrl,
          durationSec: finalDuration,
          sizeBytes: blob.size,
          mimeType: blob.type || codec.mimeType,
          extension: codec.extension,
          resolutionLabel: `${dims.width}×${dims.height}`,
          fps: settingsRef.current.fps,
          markers: savedMarkers,
          createdAt: now.getTime(),
        };

        onClipCreated(clip);
        onNotify('success', t.toastRecSaved);
        onRecordingFinished?.(true);
        appendLocalLog('INFO', 'recorder', `Saved clip (${clip.sizeBytes} bytes, ${clip.durationSec}s)`);
      };

      recorderRef.current = recorder;
      recorder.start(500);
      setStatus('recording');
      setElapsedSec(0);
      elapsedSecRef.current = 0;
      onNotify('info', t.toastRecStarted);

      elapsedTimerRef.current = window.setInterval(() => {
        if (recorderRef.current?.state === 'recording') {
          elapsedSecRef.current += 0.25;
          setElapsedSec(elapsedSecRef.current);

          const limitMin = settingsRef.current.autoStopMinutes;
          if (limitMin > 0 && elapsedSecRef.current >= limitMin * 60) {
            onNotify('info', t.toastAutoStopped);
            stopRecordingInternal(false);
          }
        }
      }, 250);
    } catch (err) {
      appendLocalLog('ERROR', 'recorder', `Start error: ${String(err)}`);
      onNotify('error', t.toastRecorderError);
      setStatus('idle');
    }
  }, [
    canvasRef,
    clearTimers,
    getMixedAudioStream,
    nativeDims.height,
    nativeDims.width,
    onClipCreated,
    onNotify,
    onRecordingFinished,
    stopRecordingInternal,
    t,
  ]);

  const startRecording = useCallback(() => {
    if (statusRef.current !== 'idle') return;
    const ready =
      hasLiveScreenRef.current ||
      (captureModeRef.current === 'webcam-only' && hasLiveWebcamRef.current);
    if (!ready) {
      onNotify('warning', t.toastSelectSourceFirst);
      return;
    }

    const count = settingsRef.current.countdown;
    if (count === 0) {
      onRecordingActuallyStarted?.();
      startDelayTimerRef.current = window.setTimeout(() => {
        startDelayTimerRef.current = null;
        beginMediaRecording();
      }, 90);
      return;
    }

    setStatus('countdown');
    let remaining = count;
    setCountdownValue(remaining);

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdownValue(null);
        // Switch UI / Electron window into compact recording mode right as countdown vanishes
        onRecordingActuallyStarted?.();
        startDelayTimerRef.current = window.setTimeout(() => {
          startDelayTimerRef.current = null;
          beginMediaRecording();
        }, 120);
      } else {
        setCountdownValue(remaining);
      }
    }, 1000);
  }, [beginMediaRecording, onNotify, onRecordingActuallyStarted, t.toastSelectSourceFirst]);

  const pauseOrResume = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setStatus('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setStatus('recording');
    }
  }, []);

  const stopRecording = useCallback(() => {
    stopRecordingInternal(false);
  }, [stopRecordingInternal]);

  const discardRecording = useCallback(() => {
    stopRecordingInternal(true);
  }, [stopRecordingInternal]);

  const addMarker = useCallback(() => {
    if (statusRef.current !== 'recording' && statusRef.current !== 'paused') {
      return;
    }
    const nextMarker: ClipMarker = {
      id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timeSec: Number(elapsedSecRef.current.toFixed(1)),
      label: `#${markersRef.current.length + 1}`,
    };
    markersRef.current = [...markersRef.current, nextMarker];
    setMarkers(markersRef.current);
    onNotify('info', t.toastMarkerAdded);
  }, [onNotify, t.toastMarkerAdded]);

  const takeSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = generateTimestampFilename('ProScreen_Snapshot', 'png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify('success', t.toastSnapshotSaved);
      appendLocalLog('INFO', 'snapshot', 'PNG snapshot downloaded');
    } catch (err) {
      appendLocalLog('ERROR', 'snapshot', `Snapshot failed: ${String(err)}`);
    }
  }, [canvasRef, onNotify, t.toastSnapshotSaved]);

  // Complete leak-free teardown on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        discardFlagRef.current = true;
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      screenStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      webcamStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, [clearTimers]);

  const estimatedBytes =
    status === 'recording' || status === 'paused'
      ? estimateRecordingSizeBytes(elapsedSec, settings.bitrateMbps)
      : 0;

  const autoStopRemainingSec =
    (status === 'recording' || status === 'paused') && settings.autoStopMinutes > 0
      ? Math.max(0, settings.autoStopMinutes * 60 - elapsedSec)
      : null;

  return {
    status,
    captureMode,
    countdownValue,
    elapsedSec,
    autoStopRemainingSec,
    estimatedBytes,
    activeCodec,
    canvasSize,
    sourceNativeDims: nativeDims,
    hasLiveScreen,
    hasLiveWebcam,
    hasLiveMic,
    hasActiveSource,
    devices,
    markers,
    screenVideoRef,
    webcamVideoRef,
    refreshDevices,
    requestScreenCapture,
    startWebcamOnlyMode,
    stopScreenCapture,
    stopAllSources,
    toggleWebcam,
    toggleMic,
    startRecording,
    pauseOrResume,
    stopRecording,
    discardRecording,
    addMarker,
    takeSnapshot,
  };
}
