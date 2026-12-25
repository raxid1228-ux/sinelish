import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCornerRect,
  computeRegionCropRect,
  computeZoomViewport,
  createAspectRegionPreset,
  estimateRecordingSizeBytes,
  formatFileSize,
  formatKeystrokeLabel,
  formatShortTime,
  formatTimecode,
  generateTimestampFilename,
  normalizeRegionRect,
  normalizeTrimRange,
  resolveCanvasDimensions,
  sanitizeAudioGain,
  selectBestCodec,
  sortClipMarkers,
  stepZoomState,
  validateImportedSettings,
} from '../../src/utils/studioMath';
import { DEFAULT_STUDIO_SETTINGS, ZoomState } from '../../src/types/studio';

test('TC-U01: selectBestCodec prefers native MP4 and falls back to WebM VP9/WebM', () => {
  const mp4 = selectBestCodec((m) => m.startsWith('video/mp4'));
  assert.equal(mp4.extension, 'mp4');

  const vp9 = selectBestCodec((m) => m === 'video/webm;codecs=vp9,opus');
  assert.equal(vp9.mimeType, 'video/webm;codecs=vp9,opus');
  assert.equal(vp9.extension, 'webm');

  const fallback = selectBestCodec(() => false);
  assert.equal(fallback.mimeType, 'video/webm');
  assert.equal(fallback.extension, 'webm');
});

test('TC-U02: resolveCanvasDimensions handles 720p, 1080p, native, and aspect ratio presets', () => {
  assert.deepEqual(resolveCanvasDimensions('720p'), { width: 1280, height: 720 });
  assert.deepEqual(resolveCanvasDimensions('1080p'), { width: 1920, height: 1080 });
  assert.deepEqual(resolveCanvasDimensions('native', 1365, 767), { width: 1366, height: 768 });
  assert.deepEqual(resolveCanvasDimensions('native', 5000, 3000), { width: 3840, height: 2160 });

  // Vertical 9:16, Square 1:1, Classic 4:3
  assert.deepEqual(resolveCanvasDimensions('1080p', 1920, 1080, '9:16'), { width: 1080, height: 1920 });
  assert.deepEqual(resolveCanvasDimensions('720p', 1920, 1080, '9:16'), { width: 720, height: 1280 });
  assert.deepEqual(resolveCanvasDimensions('1080p', 1920, 1080, '1:1'), { width: 1080, height: 1080 });
  assert.deepEqual(resolveCanvasDimensions('1080p', 1920, 1080, '4:3'), { width: 1440, height: 1080 });
});

test('TC-U03: smooth zoom spring converges and keeps crop strictly within bounds', () => {
  let zoom: ZoomState = {
    active: true,
    targetScale: 2.5,
    currentScale: 1,
    targetX: 0.98,
    targetY: 0.02,
    currentX: 0.5,
    currentY: 0.5,
  };

  for (let i = 0; i < 60; i++) {
    zoom = stepZoomState(zoom, 1 / 60);
  }
  assert.ok(zoom.currentScale > 2.45, `expected scale near 2.5, got ${zoom.currentScale}`);

  const crop = computeZoomViewport(1920, 1080, zoom.currentScale, zoom.currentX, zoom.currentY);
  assert.ok(crop.x >= 0 && crop.y >= 0);
  assert.ok(crop.x + crop.width <= 1920 + 0.01);
  assert.ok(crop.y + crop.height <= 1080 + 0.01);

  zoom.active = false;
  for (let i = 0; i < 80; i++) {
    zoom = stepZoomState(zoom, 1 / 60);
  }
  assert.equal(zoom.currentScale, 1);
  assert.equal(zoom.currentX, 0.5);
  assert.equal(zoom.currentY, 0.5);
});

test('TC-U04: timecode, short time, file size, and bitrate estimation format accurately', () => {
  assert.equal(formatTimecode(0), '00:00:00');
  assert.equal(formatTimecode(65), '00:01:05');
  assert.equal(formatTimecode(3661), '01:01:01');
  assert.equal(formatTimecode(-5), '00:00:00');

  assert.equal(formatShortTime(12.34), '00:12.3');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');

  const bytes = estimateRecordingSizeBytes(10, 8, 128);
  assert.equal(bytes, 10_160_000);
});

test('TC-U05: trim range normalization enforces bounds and minimum gap', () => {
  const valid = normalizeTrimRange(2, 8, 10);
  assert.deepEqual(valid, { startSec: 2, endSec: 8 });

  const inverted = normalizeTrimRange(7, 5, 10, 0.5);
  assert.ok(inverted.endSec - inverted.startSec >= 0.5);
  assert.ok(inverted.endSec <= 10 && inverted.startSec >= 0);

  const clamped = normalizeTrimRange(-3, 50, 12, 0.5);
  assert.deepEqual(clamped, { startSec: 0, endSec: 12 });
});

test('TC-U06: corner positioning, audio gain, timestamp filename, and settings validation', () => {
  const rect = computeCornerRect(1920, 1080, 300, 200, 'bottom-right', 32);
  assert.deepEqual(rect, { x: 1588, y: 848, width: 300, height: 200 });

  assert.equal(sanitizeAudioGain(150), 1.5);
  assert.equal(sanitizeAudioGain(300), 1.5);
  assert.equal(sanitizeAudioGain(-20), 0);

  const fname = generateTimestampFilename('ProScreen', 'mp4', new Date(2026, 11, 25, 9, 5, 3));
  assert.equal(fname, 'ProScreen_20261225_090503.mp4');

  assert.equal(validateImportedSettings(null), null);
  assert.equal(validateImportedSettings([]), null);

  const sanitized = validateImportedSettings({
    language: 'en',
    theme: 'light',
    aspectRatio: '9:16',
    autoStopMinutes: 15,
    fps: 30,
    bitrateMbps: 15,
    audio: { micGain: 999, micMuted: true },
    watermark: { opacity: 2, text: 'UyghurAI' },
    lowerThird: { accentColor: 'javascript:alert(1)', title: 'Test' },
    cursor: { keystrokeHudEnabled: false },
  });
  assert.ok(sanitized);
  assert.equal(sanitized.language, 'en');
  assert.equal(sanitized.theme, 'light');
  assert.equal(sanitized.aspectRatio, '9:16');
  assert.equal(sanitized.autoStopMinutes, 15);
  assert.equal(sanitized.fps, 30);
  assert.equal(sanitized.audio.micGain, 150);
  assert.equal(sanitized.watermark.opacity, 10);
  assert.equal(sanitized.cursor.keystrokeHudEnabled, false);
  assert.equal(sanitized.lowerThird.accentColor, DEFAULT_STUDIO_SETTINGS.lowerThird.accentColor);
});

test('TC-U07: region normalization, exact pixel cropping, and aspect region presets stay in bounds', () => {
  // Inverted drag coordinates normalize properly
  const norm = normalizeRegionRect(0.8, 0.7, 0.2, 0.1, 0.08);
  assert.deepEqual(norm, { x: 0.2, y: 0.1, width: 0.6, height: 0.6 });

  // Too-small drag enforces minimum size
  const tiny = normalizeRegionRect(0.5, 0.5, 0.51, 0.51, 0.08);
  assert.ok(tiny.width >= 0.08 && tiny.height >= 0.08);

  // Disabled region returns full source dimensions
  const fullCrop = computeRegionCropRect(1920, 1080, {
    enabled: false,
    x: 0.25,
    y: 0.25,
    width: 0.5,
    height: 0.5,
  });
  assert.deepEqual(fullCrop, { x: 0, y: 0, width: 1920, height: 1080 });

  // Enabled region computes exact integer crop rect
  const halfCrop = computeRegionCropRect(1920, 1080, {
    enabled: true,
    x: 0.25,
    y: 0.25,
    width: 0.5,
    height: 0.5,
  });
  assert.deepEqual(halfCrop, { x: 480, y: 270, width: 960, height: 540 });

  // Aspect preset 9:16 inside 16:9 stays centered and bounded
  const portraitPreset = createAspectRegionPreset(1920, 1080, '9:16');
  assert.equal(portraitPreset.enabled, true);
  assert.ok(portraitPreset.x >= 0 && portraitPreset.x + portraitPreset.width <= 1);
  assert.ok(portraitPreset.y >= 0 && portraitPreset.y + portraitPreset.height <= 1);
  const portraitPx = computeRegionCropRect(1920, 1080, portraitPreset);
  const ratio = portraitPx.width / portraitPx.height;
  assert.ok(Math.abs(ratio - 9 / 16) < 0.02, `expected ~0.5625 ratio, got ${ratio}`);
});

test('TC-U08: keystroke HUD label formatting and chapter marker sorting work accurately', () => {
  assert.equal(formatKeystrokeLabel({ key: 'Control', ctrlKey: true }), null);
  assert.equal(formatKeystrokeLabel({ key: 'Shift', shiftKey: true }), null);
  assert.equal(formatKeystrokeLabel({ key: 's', ctrlKey: true }), 'Ctrl + S');
  assert.equal(formatKeystrokeLabel({ key: ' ', altKey: true }), 'Alt + Space');
  assert.equal(formatKeystrokeLabel({ key: 'ArrowUp', shiftKey: true }), 'Shift + ↑');

  const sorted = sortClipMarkers([
    { id: 'm2', timeSec: 18.4, label: '#2' },
    { id: 'm1', timeSec: 4.2, label: '#1' },
    { id: 'm3', timeSec: 32.0, label: '#3' },
  ]);
  assert.deepEqual(
    sorted.map((m) => m.id),
    ['m1', 'm2', 'm3']
  );
});
