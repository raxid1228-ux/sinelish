import { useCallback, useEffect, useRef, useState } from 'react';
import { RecordedClip, RecordingStatus, StudioSettings } from '../types/studio';
import {
  CodecSelection,
  estimateRecordingSizeBytes,
  generateTimestampFilename,
  resolveCanvasDimensions,
  selectBestCodec,
} from '../utils/studioMath';
import { appendLocalLog } from '../utils/localLogger';

interface UseRecorderEngineParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  settings: StudioSettings;
  getMixedAudioStream: () => MediaStream | null;
  attachSystemStream: (stream: MediaStream | null) => void;
  attachMicStream: (stream: MediaStream | null) => void;
  onNotify: (type: 'info' | 'success' | 'warning' | 'error', text: string) => void;
  t: {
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
    toastSnapshotSaved: string;
    toastRecorderError: string;
  };
  onClipCreated: (clip: RecordedClip) => void;
}

export interface RecorderEngineHandle {
  status: RecordingStatus;
  countdownValue: number | null;
  elapsedSec: number;
  estimatedBytes: number;
  activeCodec: CodecSelection;
  canvasSize: { width: number; height: number };
  hasLiveScreen: boolean;
  hasLiveWebcam: boolean;
  hasLiveMic: boolean;
  screenVideoRef: React.RefObject<HTMLVideoElement | null>;
  webcamVideoRef: React.RefObject<HTMLVideoElement | null>;
  requestScreenCapture: () => Promise<void>;
  stopScreenCapture: () => void;
  toggleWebcam: (enable: boolean) => Promise<boolean>;
  toggleMic: (enable: boolean) => Promise<boolean>;
  startRecording: () => void;
  pauseOrResume: () => void;
  stopRecording: () => void;
  discardRecording: () => void;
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
}: UseRecorderEngineParams): RecorderEngineHandle {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hasLiveScreen, setHasLiveScreen] = useState(false);
  const [hasLiveWebcam, setHasLiveWebcam] = useState(false);
  const [hasLiveMic, setHasLiveMic] = useState(false);
  const [nativeDims, setNativeDims] = useState({ width: 1920, height: 1080 });
  const [activeCodec] = useState<CodecSelection>(() => selectBestCodec());

  const screenStreamRef = useRef<MediaStream | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardFlagRef = useRef(false);
  const countdownTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const elapsedSecRef = useRef(0);
  const statusRef = useRef<RecordingStatus>('idle');
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const canvasSize = resolveCanvasDimensions(
    settings.resolution,
    nativeDims.width,
    nativeDims.height
  );

  const clearTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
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

  const requestScreenCapture = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      onNotify('error', t.toastScreenDenied);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: settingsRef.current.fps, max: 60 },
        },
        audio: true,
      });

      // Clean up previous screen stream if present
      stopScreenCapture();

      screenStreamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const trackSettings = videoTrack.getSettings();
        if (trackSettings.width && trackSettings.height) {
          setNativeDims({ width: trackSettings.width, height: trackSettings.height });
        }

        // Gracefully finalize and save recording if browser "Stop sharing" is clicked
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

      setHasLiveScreen(true);

      if (stream.getAudioTracks().length > 0) {
        attachSystemStream(stream);
      } else {
        attachSystemStream(null);
        onNotify('warning', t.toastNoSystemAudio);
      }

      onNotify('success', t.toastScreenConnected);
      appendLocalLog('INFO', 'capture', 'Display stream acquired');
    } catch (err) {
      appendLocalLog('WARN', 'capture', `Display capture denied: ${String(err)}`);
      onNotify('warning', t.toastScreenDenied);
    }
  }, [attachSystemStream, onNotify, stopRecordingInternal, stopScreenCapture, t]);

  const toggleWebcam = useCallback(
    async (enable: boolean): Promise<boolean> => {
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

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });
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
    [onNotify, t]
  );

  const toggleMic = useCallback(
    async (enable: boolean): Promise<boolean> => {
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

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: false,
          },
          video: false,
        });
        micStreamRef.current = stream;
        attachMicStream(stream);
        setHasLiveMic(true);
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
    [attachMicStream, onNotify, t]
  );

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

      // Capture thumbnail from live canvas immediately for crisp clip preview
      let thumbnailUrl = '';
      try {
        thumbnailUrl = canvas.toDataURL('image/jpeg', 0.72);
      } catch {
        thumbnailUrl = '';
      }

      const recorder = new MediaRecorder(combinedStream, options);
      chunksRef.current = [];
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
        // Release captureStream video track
        videoStream.getTracks().forEach((tr) => tr.stop());

        const finalDuration = Math.max(0.5, elapsedSecRef.current);
        setStatus('idle');
        setElapsedSec(0);
        elapsedSecRef.current = 0;

        if (discardFlagRef.current) {
          chunksRef.current = [];
          onNotify('info', t.toastRecDiscarded);
          return;
        }

        const blob = new Blob(chunksRef.current, { type: codec.mimeType || 'video/webm' });
        chunksRef.current = [];

        if (blob.size === 0) {
          return;
        }

        const clipUrl = URL.createObjectURL(blob);
        const now = new Date();
        const dims = resolveCanvasDimensions(
          settingsRef.current.resolution,
          nativeDims.width,
          nativeDims.height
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
          createdAt: now.getTime(),
        };

        onClipCreated(clip);
        onNotify('success', t.toastRecSaved);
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
        }
      }, 250);
    } catch (err) {
      appendLocalLog('ERROR', 'recorder', `Start error: ${String(err)}`);
      onNotify('error', t.toastRecorderError);
      setStatus('idle');
    }
  }, [canvasRef, clearTimers, getMixedAudioStream, nativeDims.height, nativeDims.width, onClipCreated, onNotify, t]);

  const startRecording = useCallback(() => {
    if (statusRef.current !== 'idle') return;
    const count = settingsRef.current.countdown;
    if (count === 0) {
      beginMediaRecording();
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
        beginMediaRecording();
      } else {
        setCountdownValue(remaining);
      }
    }, 1000);
  }, [beginMediaRecording]);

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

  return {
    status,
    countdownValue,
    elapsedSec,
    estimatedBytes,
    activeCodec,
    canvasSize,
    hasLiveScreen,
    hasLiveWebcam,
    hasLiveMic,
    screenVideoRef,
    webcamVideoRef,
    requestScreenCapture,
    stopScreenCapture,
    toggleWebcam,
    toggleMic,
    startRecording,
    pauseOrResume,
    stopRecording,
    discardRecording,
    takeSnapshot,
  };
}
