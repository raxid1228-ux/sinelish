import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioSettings } from '../types/studio';
import { sanitizeAudioGain } from '../utils/studioMath';
import { appendLocalLog } from '../utils/localLogger';

export interface AudioMixerHandle {
  vuLevel: number; // 0..100
  hasSystemAudio: boolean;
  hasMicAudio: boolean;
  attachSystemStream: (stream: MediaStream | null) => void;
  attachMicStream: (stream: MediaStream | null) => void;
  getMixedAudioStream: () => MediaStream | null;
  dispose: () => void;
}

export function useAudioMixer(audioSettings: AudioSettings): AudioMixerHandle {
  const ctxRef = useRef<AudioContext | null>(null);
  const destRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const sysSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sysGainRef = useRef<GainNode | null>(null);

  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micGainRef = useRef<GainNode | null>(null);

  const meterIntervalRef = useRef<number | null>(null);
  const [vuLevel, setVuLevel] = useState(0);
  const [hasSystemAudio, setHasSystemAudio] = useState(false);
  const [hasMicAudio, setHasMicAudio] = useState(false);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const dest = ctx.createMediaStreamDestination();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;

      const sysGain = ctx.createGain();
      const micGain = ctx.createGain();

      sysGain.connect(dest);
      sysGain.connect(analyser);
      micGain.connect(dest);
      micGain.connect(analyser);

      ctxRef.current = ctx;
      destRef.current = dest;
      analyserRef.current = analyser;
      sysGainRef.current = sysGain;
      micGainRef.current = micGain;
    }

    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {
        // Will resume on next user gesture
      });
    }
    return ctxRef.current;
  }, []);

  // Sync gains & mutes whenever audioSettings change
  useEffect(() => {
    if (sysGainRef.current && ctxRef.current) {
      const gain = audioSettings.systemMuted ? 0 : sanitizeAudioGain(audioSettings.systemGain);
      sysGainRef.current.gain.setTargetAtTime(gain, ctxRef.current.currentTime, 0.02);
    }
    if (micGainRef.current && ctxRef.current) {
      const gain = audioSettings.micMuted ? 0 : sanitizeAudioGain(audioSettings.micGain);
      micGainRef.current.gain.setTargetAtTime(gain, ctxRef.current.currentTime, 0.02);
    }
  }, [
    audioSettings.micGain,
    audioSettings.micMuted,
    audioSettings.systemGain,
    audioSettings.systemMuted,
  ]);

  // Live VU meter polling at ~16Hz only when at least one audio source is active
  useEffect(() => {
    if (!hasSystemAudio && !hasMicAudio) {
      setVuLevel(0);
      if (meterIntervalRef.current !== null) {
        window.clearInterval(meterIntervalRef.current);
        meterIntervalRef.current = null;
      }
      return;
    }

    const dataArray = new Uint8Array(128);
    meterIntervalRef.current = window.setInterval(() => {
      const analyser = analyserRef.current;
      if (!analyser) return;
      analyser.getByteTimeDomainData(dataArray);
      let sumSquares = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      const scaled = Math.min(100, Math.round(rms * 280));
      setVuLevel(scaled);
    }, 60);

    return () => {
      if (meterIntervalRef.current !== null) {
        window.clearInterval(meterIntervalRef.current);
        meterIntervalRef.current = null;
      }
    };
  }, [hasSystemAudio, hasMicAudio]);

  const attachSystemStream = useCallback(
    (stream: MediaStream | null) => {
      if (sysSourceRef.current) {
        try {
          sysSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        sysSourceRef.current = null;
      }

      if (!stream || stream.getAudioTracks().length === 0) {
        setHasSystemAudio(false);
        return;
      }

      try {
        const ctx = ensureContext();
        const audioOnlyStream = new MediaStream(stream.getAudioTracks());
        const source = ctx.createMediaStreamSource(audioOnlyStream);
        if (sysGainRef.current) {
          source.connect(sysGainRef.current);
          const gain = audioSettings.systemMuted ? 0 : sanitizeAudioGain(audioSettings.systemGain);
          sysGainRef.current.gain.setValueAtTime(gain, ctx.currentTime);
        }
        sysSourceRef.current = source;
        setHasSystemAudio(true);
      } catch (err) {
        appendLocalLog('WARN', 'audioMixer', `System audio attach error: ${String(err)}`);
        setHasSystemAudio(false);
      }
    },
    [audioSettings.systemGain, audioSettings.systemMuted, ensureContext]
  );

  const attachMicStream = useCallback(
    (stream: MediaStream | null) => {
      if (micSourceRef.current) {
        try {
          micSourceRef.current.disconnect();
        } catch {
          // ignore
        }
        micSourceRef.current = null;
      }

      if (!stream || stream.getAudioTracks().length === 0) {
        setHasMicAudio(false);
        return;
      }

      try {
        const ctx = ensureContext();
        const source = ctx.createMediaStreamSource(stream);
        if (micGainRef.current) {
          source.connect(micGainRef.current);
          const gain = audioSettings.micMuted ? 0 : sanitizeAudioGain(audioSettings.micGain);
          micGainRef.current.gain.setValueAtTime(gain, ctx.currentTime);
        }
        micSourceRef.current = source;
        setHasMicAudio(true);
      } catch (err) {
        appendLocalLog('WARN', 'audioMixer', `Mic audio attach error: ${String(err)}`);
        setHasMicAudio(false);
      }
    },
    [audioSettings.micGain, audioSettings.micMuted, ensureContext]
  );

  const getMixedAudioStream = useCallback((): MediaStream | null => {
    if (!hasSystemAudio && !hasMicAudio) return null;
    if (ctxRef.current && ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return destRef.current ? destRef.current.stream : null;
  }, [hasMicAudio, hasSystemAudio]);

  const dispose = useCallback(() => {
    if (meterIntervalRef.current !== null) {
      window.clearInterval(meterIntervalRef.current);
      meterIntervalRef.current = null;
    }
    try {
      sysSourceRef.current?.disconnect();
      micSourceRef.current?.disconnect();
    } catch {
      // ignore
    }
    sysSourceRef.current = null;
    micSourceRef.current = null;
    if (ctxRef.current && ctxRef.current.state !== 'closed') {
      ctxRef.current.close().catch(() => {});
    }
    ctxRef.current = null;
    destRef.current = null;
    analyserRef.current = null;
    sysGainRef.current = null;
    micGainRef.current = null;
    setHasSystemAudio(false);
    setHasMicAudio(false);
    setVuLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      dispose();
    };
  }, [dispose]);

  return {
    vuLevel,
    hasSystemAudio,
    hasMicAudio,
    attachSystemStream,
    attachMicStream,
    getMixedAudioStream,
    dispose,
  };
}
