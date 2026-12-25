import React, { useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Mic,
  MicOff,
  RefreshCw,
  Sliders,
  Sparkles,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { MediaDeviceList } from '../hooks/useRecorderEngine';
import {
  ANNOTATION_COLORS,
  AspectRatioPreset,
  AutoStopMinutes,
  BitrateMbps,
  CornerPosition,
  FrameRatePreset,
  ResolutionPreset,
  STUDIO_GRADIENTS,
  StudioSettings,
  ZoomLevel,
} from '../types/studio';

interface InspectorPanelProps {
  t: TranslationDictionary;
  settings: StudioSettings;
  codecLabel: string;
  isRecording: boolean;
  hasLiveWebcam: boolean;
  hasLiveMic: boolean;
  hasSystemAudio: boolean;
  vuLevel: number;
  devices: MediaDeviceList;
  onRefreshDevices: () => Promise<void>;
  onSelectMicDevice: (deviceId: string) => void;
  onSelectCamDevice: (deviceId: string) => void;
  onUpdateSettings: (updater: (prev: StudioSettings) => StudioSettings) => void;
  onToggleWebcam: (enable: boolean) => Promise<void>;
  onToggleMic: (enable: boolean) => Promise<void>;
  onUploadBgImage: (file: File) => void;
  onUploadLogoImage: (file: File) => void;
  onUploadCustomFont: (file: File) => Promise<void>;
  onResetCustomFont: () => void;
}

type InspectorTab = 'capture' | 'effects' | 'brand';

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  t,
  settings,
  codecLabel,
  isRecording,
  hasLiveWebcam,
  hasLiveMic,
  hasSystemAudio,
  vuLevel,
  devices,
  onRefreshDevices,
  onSelectMicDevice,
  onSelectCamDevice,
  onUpdateSettings,
  onToggleWebcam,
  onToggleMic,
  onUploadBgImage,
  onUploadLogoImage,
  onUploadCustomFont,
  onResetCustomFont,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('capture');
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);

  const corners: { id: CornerPosition; label: string }[] = [
    { id: 'top-right', label: t.cornerTopRight },
    { id: 'top-left', label: t.cornerTopLeft },
    { id: 'bottom-right', label: t.cornerBottomRight },
    { id: 'bottom-left', label: t.cornerBottomLeft },
  ];

  return (
    <aside
      aria-label="Studio Inspector Controls"
      className="flex flex-col rounded-2xl bg-white/90 dark:bg-[#131A2A]/80 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 overflow-hidden"
    >
      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Studio Settings Tabs"
        className="grid grid-cols-3 gap-1 p-1.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0D1320]/70"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'capture'}
          onClick={() => setActiveTab('capture')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'capture'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.tabCaptureAudio}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'effects'}
          onClick={() => setActiveTab('effects')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'effects'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.tabEffectsFrame}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'brand'}
          onClick={() => setActiveTab('brand')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'brand'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Type className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.tabBrandFont}</span>
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="p-4 space-y-5 overflow-y-auto studio-scroll max-h-[calc(100vh-14rem)]">
        {activeTab === 'capture' && (
          <>
            {/* Video Quality Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.videoSettingsTitle}
                </h2>
                <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                  {t.codecLabel}: {codecLabel}
                </span>
              </div>

              {/* Resolution */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {t.resolutionLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['720p', '1080p', 'native'] as ResolutionPreset[]).map((res) => (
                    <button
                      key={res}
                      type="button"
                      disabled={isRecording}
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, resolution: res }))
                      }
                      aria-pressed={settings.resolution === res}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                        settings.resolution === res
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {res === 'native' ? t.resNative : res}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio Presets */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {t.aspectRatioLabel}
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['16:9', '9:16', '1:1', '4:3'] as AspectRatioPreset[]).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      disabled={isRecording}
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, aspectRatio: ar }))
                      }
                      aria-pressed={settings.aspectRatio === ar}
                      dir="ltr"
                      className={`py-1.5 px-1.5 rounded-lg text-xs font-semibold font-mono-tabular border transition-colors cursor-pointer disabled:opacity-50 ${
                        settings.aspectRatio === ar
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              </div>

              {/* FPS & Bitrate */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {t.fpsLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {([30, 60] as FrameRatePreset[]).map((fps) => (
                      <button
                        key={fps}
                        type="button"
                        disabled={isRecording}
                        onClick={() => onUpdateSettings((prev) => ({ ...prev, fps }))}
                        aria-pressed={settings.fps === fps}
                        className={`py-1.5 rounded-lg text-xs font-semibold font-mono-tabular border transition-colors cursor-pointer disabled:opacity-50 ${
                          settings.fps === fps
                            ? 'bg-sky-600 text-white border-sky-500'
                            : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {fps}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {t.bitrateLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {([4, 8, 15] as BitrateMbps[]).map((br) => (
                      <button
                        key={br}
                        type="button"
                        disabled={isRecording}
                        onClick={() =>
                          onUpdateSettings((prev) => ({ ...prev, bitrateMbps: br }))
                        }
                        aria-pressed={settings.bitrateMbps === br}
                        className={`py-1.5 rounded-lg text-xs font-semibold font-mono-tabular border transition-colors cursor-pointer disabled:opacity-50 ${
                          settings.bitrateMbps === br
                            ? 'bg-sky-600 text-white border-sky-500'
                            : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {br}M
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Scheduled Auto-Stop Timer */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {t.autoStopLabel}
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {([0, 1, 5, 15, 30] as AutoStopMinutes[]).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={isRecording}
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, autoStopMinutes: mins }))
                      }
                      aria-pressed={settings.autoStopMinutes === mins}
                      className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold font-mono-tabular border transition-colors cursor-pointer disabled:opacity-50 ${
                        settings.autoStopMinutes === mins
                          ? 'bg-amber-600 text-white border-amber-500'
                          : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {mins === 0 ? t.autoStopOff : `${mins}m`}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Media Devices Selector */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.devicesTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => onRefreshDevices()}
                  title={t.refreshDevicesBtn}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{t.refreshDevicesBtn}</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="space-y-1">
                  <label
                    htmlFor="mic-device-select"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {t.micDeviceLabel}
                  </label>
                  <select
                    id="mic-device-select"
                    value={settings.selectedMicDeviceId}
                    onChange={(e) => onSelectMicDevice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  >
                    <option value="">{t.defaultDevice}</option>
                    {devices.mics.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `${t.micLabel} #${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cam-device-select"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {t.camDeviceLabel}
                  </label>
                  <select
                    id="cam-device-select"
                    value={settings.selectedCamDeviceId}
                    onChange={(e) => onSelectCamDevice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  >
                    <option value="">{t.defaultDevice}</option>
                    {devices.cams.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `Camera #${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Web Audio Mixer */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.audioMixerTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => onToggleMic(!hasLiveMic)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    hasLiveMic
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {hasLiveMic ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                  <span>{hasLiveMic ? t.disableMic : t.enableMic}</span>
                </button>
              </div>

              {/* Microphone Gain + Mute */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {t.micLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      {settings.audio.micMuted ? '0%' : `${settings.audio.micGain}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          audio: { ...prev.audio, micMuted: !prev.audio.micMuted },
                        }))
                      }
                      aria-label={`${t.micLabel} — ${settings.audio.micMuted ? t.unmuteBtn : t.muteBtn}`}
                      aria-pressed={settings.audio.micMuted}
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        settings.audio.micMuted
                          ? 'bg-rose-600/20 text-rose-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {settings.audio.micMuted ? (
                        <MicOff className="w-3.5 h-3.5" />
                      ) : (
                        <Mic className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  value={settings.audio.micGain}
                  aria-label={t.micLabel}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      audio: { ...prev.audio, micGain: Number(e.target.value) },
                    }))
                  }
                  className="w-full studio-slider"
                />
              </div>

              {/* System Audio Gain + Mute */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {t.systemAudioLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      {settings.audio.systemMuted ? '0%' : `${settings.audio.systemGain}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          audio: { ...prev.audio, systemMuted: !prev.audio.systemMuted },
                        }))
                      }
                      aria-label={`${t.systemAudioLabel} — ${settings.audio.systemMuted ? t.unmuteBtn : t.muteBtn}`}
                      aria-pressed={settings.audio.systemMuted}
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        settings.audio.systemMuted
                          ? 'bg-rose-600/20 text-rose-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {settings.audio.systemMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  value={settings.audio.systemGain}
                  aria-label={t.systemAudioLabel}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      audio: { ...prev.audio, systemGain: Number(e.target.value) },
                    }))
                  }
                  className="w-full studio-slider"
                />
                {!hasSystemAudio && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.systemAudioHint}
                  </p>
                )}
              </div>

              {/* Live AnalyserNode VU Meter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{t.liveMeterLabel}</span>
                  <span className="font-mono-tabular">{vuLevel}%</span>
                </div>
                <div
                  role="meter"
                  aria-label={t.liveMeterLabel}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={vuLevel}
                  className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${vuLevel}%`,
                      background:
                        vuLevel > 80
                          ? '#E11D48'
                          : vuLevel > 50
                            ? '#F59E0B'
                            : '#10B981',
                    }}
                  />
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Webcam Picture-in-Picture */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.webcamPipTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => onToggleWebcam(!hasLiveWebcam)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    hasLiveWebcam
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Camera className="w-3 h-3" />
                  <span>{hasLiveWebcam ? t.disableWebcam : t.enableWebcam}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(['circle', 'rounded-rect'] as const).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        pip: { ...prev.pip, shape },
                      }))
                    }
                    aria-pressed={settings.pip.shape === shape}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      settings.pip.shape === shape
                        ? 'bg-sky-600/15 text-sky-700 dark:text-sky-300 border-sky-500/50'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {shape === 'circle' ? t.pipCircle : t.pipRounded}
                  </button>
                ))}
              </div>

              {/* 4 Corner Presets */}
              <div className="grid grid-cols-2 gap-1.5">
                {corners.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        pip: { ...prev.pip, corner: c.id },
                      }))
                    }
                    aria-pressed={settings.pip.corner === c.id}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      settings.pip.corner === c.id
                        ? 'bg-sky-600/15 text-sky-700 dark:text-sky-300 border-sky-500/50'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Size Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>{t.pipSizeLabel}</span>
                  <span className="font-mono-tabular">{settings.pip.sizePercent}%</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={32}
                  value={settings.pip.sizePercent}
                  aria-label={t.pipSizeLabel}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      pip: { ...prev.pip, sizePercent: Number(e.target.value) },
                    }))
                  }
                  className="w-full studio-slider"
                />
              </div>

              {/* Mirror & Glow Toggles */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.pip.mirror}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        pip: { ...prev.pip, mirror: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>{t.pipMirrorLabel}</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.pip.glowBorder}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        pip: { ...prev.pip, glowBorder: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>{t.pipGlowLabel}</span>
                </label>
              </div>
            </section>
          </>
        )}

        {activeTab === 'effects' && (
          <>
            {/* Studio Frame Mode */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.studioFrameTitle}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.frame.enabled}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        frame: { ...prev.frame, enabled: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>{t.enableFrame}</span>
                </label>
              </div>

              {/* 6 Gradient Swatches */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {t.backgroundGradientLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_GRADIENTS.map((grad) => {
                    const selected =
                      !settings.frame.customBgDataUrl && settings.frame.gradientId === grad.id;
                    return (
                      <button
                        key={grad.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            frame: {
                              ...prev.frame,
                              enabled: true,
                              gradientId: grad.id,
                              customBgDataUrl: null,
                            },
                          }))
                        }
                        aria-pressed={selected}
                        className={`group flex items-center gap-2 p-1.5 rounded-lg border text-start transition-all cursor-pointer ${
                          selected
                            ? 'border-sky-500 bg-sky-500/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-md shrink-0 border border-white/15"
                          style={{
                            background: `linear-gradient(${grad.angleDeg}deg, ${grad.stops[0]}, ${grad.stops[1]}, ${grad.stops[2]})`,
                          }}
                        />
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
                          {settings.language === 'ug' ? grad.labelUg : grad.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Background Image Upload */}
              <div className="flex items-center gap-2">
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadBgImage(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => bgInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{t.uploadBgImage}</span>
                </button>
                {settings.frame.customBgDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        frame: { ...prev.frame, customBgDataUrl: null },
                      }))
                    }
                    className="py-2 px-2.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 cursor-pointer"
                  >
                    {t.clearBgImage}
                  </button>
                )}
              </div>

              {/* Padding & Corner Radius Sliders */}
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>{t.paddingLabel}</span>
                    <span className="font-mono-tabular">{settings.frame.paddingPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={96}
                    value={settings.frame.paddingPx}
                    aria-label={t.paddingLabel}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        frame: { ...prev.frame, paddingPx: Number(e.target.value) },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>{t.cornerRadiusLabel}</span>
                    <span className="font-mono-tabular">{settings.frame.borderRadiusPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={settings.frame.borderRadiusPx}
                    aria-label={t.cornerRadiusLabel}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        frame: { ...prev.frame, borderRadiusPx: Number(e.target.value) },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Smooth Zoom & Cursor Effects */}
            <section className="space-y-3">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t.zoomEffectsTitle}
              </h2>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {t.zoomLevelLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1.5, 2.0, 2.5] as ZoomLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, zoomLevel: lvl }))
                      }
                      aria-pressed={settings.zoomLevel === lvl}
                      className={`py-1.5 rounded-lg text-xs font-semibold font-mono-tabular border transition-colors cursor-pointer ${
                        settings.zoomLevel === lvl
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {lvl.toFixed(1)}x
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.zoomHint}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between text-xs cursor-pointer text-slate-700 dark:text-slate-200">
                  <span>{t.clickRippleLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.cursor.rippleEnabled}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        cursor: { ...prev.cursor, rippleEnabled: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                </label>

                <label className="flex items-center justify-between text-xs cursor-pointer text-slate-700 dark:text-slate-200">
                  <span>{t.cursorSpotlightLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.cursor.spotlightEnabled}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        cursor: { ...prev.cursor, spotlightEnabled: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                </label>

                <label className="flex items-center justify-between text-xs cursor-pointer text-slate-700 dark:text-slate-200">
                  <span>{t.keystrokeHudLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.cursor.keystrokeHudEnabled}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        cursor: { ...prev.cursor, keystrokeHudEnabled: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                </label>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-600 dark:text-slate-400">
                    {t.spotlightColorLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ANNOTATION_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            cursor: { ...prev.cursor, spotlightColor: c },
                          }))
                        }
                        aria-label={`Spotlight color ${c}`}
                        className={`w-5 h-5 rounded-full border cursor-pointer ${
                          settings.cursor.spotlightColor === c
                            ? 'ring-2 ring-sky-400 border-white scale-110'
                            : 'border-slate-500/40'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'brand' && (
          <>
            {/* Custom Watermark */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.watermarkTitle}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.watermark.enabled}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, enabled: e.target.checked },
                      }))
                    }
                    className="rounded accent-sky-500"
                  />
                  <span>{t.enableWatermark}</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(['text', 'image'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, mode },
                      }))
                    }
                    aria-pressed={settings.watermark.mode === mode}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      settings.watermark.mode === mode
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {mode === 'text' ? t.watermarkModeText : t.watermarkModeLogo}
                  </button>
                ))}
              </div>

              {settings.watermark.mode === 'text' ? (
                <div className="space-y-1">
                  <label
                    htmlFor="watermark-text-input"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    {t.watermarkTextLabel}
                  </label>
                  <input
                    id="watermark-text-input"
                    type="text"
                    maxLength={80}
                    value={settings.watermark.text}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, text: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
              ) : (
                <div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/svg+xml,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadLogoImage(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadLogoBtn}</span>
                  </button>
                </div>
              )}

              {/* Watermark Corners */}
              <div className="grid grid-cols-2 gap-1.5">
                {corners.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, corner: c.id },
                      }))
                    }
                    aria-pressed={settings.watermark.corner === c.id}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      settings.watermark.corner === c.id
                        ? 'bg-sky-600/15 text-sky-700 dark:text-sky-300 border-sky-500/50'
                        : 'bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Scale & Opacity */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>{t.scaleLabel}</span>
                    <span className="font-mono-tabular">{settings.watermark.scale.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={settings.watermark.scale}
                    aria-label={t.scaleLabel}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, scale: Number(e.target.value) },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>{t.opacityLabel}</span>
                    <span className="font-mono-tabular">{settings.watermark.opacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={settings.watermark.opacity}
                    aria-label={t.opacityLabel}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, opacity: Number(e.target.value) },
                      }))
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Animated Lower-Third */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.lowerThirdTitle}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={settings.lowerThird.visible}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        lowerThird: { ...prev.lowerThird, visible: e.target.checked },
                      }))
                    }
                    className="rounded accent-amber-500"
                  />
                  <span>{t.showLowerThird}</span>
                </label>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="lower-third-title"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.mainTitleLabel}
                </label>
                <input
                  id="lower-third-title"
                  type="text"
                  maxLength={100}
                  value={settings.lowerThird.title}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      lowerThird: { ...prev.lowerThird, title: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="lower-third-subtitle"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.subtitleLabel}
                </label>
                <input
                  id="lower-third-subtitle"
                  type="text"
                  maxLength={120}
                  value={settings.lowerThird.subtitle}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      lowerThird: { ...prev.lowerThird, subtitle: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800/80" />

            {/* Custom Uyghur Font Upload via FontFace API */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t.customFontTitle}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.fontHint}
              </p>

              <div className="flex items-center justify-between text-[11px] py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">{t.activeFontLabel}:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">
                  {settings.customFontName ?? t.defaultFontName}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fontInputRef}
                  type="file"
                  accept=".ttf,.otf,.woff2"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadCustomFont(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fontInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-sky-600/12 hover:bg-sky-600/20 text-sky-700 dark:text-sky-300 border border-sky-500/35 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.uploadFontBtn}</span>
                </button>
                {settings.customFontName && (
                  <button
                    type="button"
                    onClick={onResetCustomFont}
                    className="py-2 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    {t.resetFontBtn}
                  </button>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
