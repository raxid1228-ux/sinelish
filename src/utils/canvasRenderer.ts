import {
  AnnotationItem,
  CaptureMode,
  CaptureRegion,
  ClickRipple,
  KeystrokeItem,
  LaserPoint,
  Point2D,
  STUDIO_GRADIENTS,
  StudioSettings,
  ZoomState,
} from '../types/studio';
import {
  clamp,
  computeCornerRect,
  computeRegionCropRect,
  computeZoomViewport,
} from './studioMath';

export interface CanvasRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  nowMs: number;
  settings: StudioSettings;
  captureMode: CaptureMode;
  region: CaptureRegion;
  isSelectingRegion: boolean;
  screenVideo: HTMLVideoElement | null;
  hasLiveScreen: boolean;
  webcamVideo: HTMLVideoElement | null;
  hasLiveWebcam: boolean;
  customBgImage: HTMLImageElement | null;
  watermarkLogoImage: HTMLImageElement | null;
  zoomState: ZoomState;
  annotations: AnnotationItem[];
  activeAnnotation: AnnotationItem | null;
  laserPoints: LaserPoint[];
  ripples: ClickRipple[];
  keystrokes: KeystrokeItem[];
  pointerPos: Point2D | null;
  lowerThirdProgress: number; // 0..1 smooth slide animation
  countdownValue: number | null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function getActiveFontFamily(customFontName: string | null): string {
  const fallback =
    "'UKIJ Tuz', 'Alkatip Asliye', 'Alkatip Tor', 'Bahij TheSansArabic', 'Microsoft Uighur', system-ui, sans-serif";
  return customFontName ? `'${customFontName}', ${fallback}` : fallback;
}

function drawEmptyStudioBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070B14');
  bg.addColorStop(0.5, '#0B1220');
  bg.addColorStop(1, '#080D18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
  ctx.lineWidth = 1;
  const step = Math.max(48, Math.round(Math.min(w, h) / 14));
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: AnnotationItem,
  x0: number,
  y0: number,
  w: number,
  h: number
) {
  if (ann.points.length < 2) return;
  const scaleStroke = Math.max(1.5, (ann.strokeWidth * w) / 1280);

  ctx.save();
  ctx.strokeStyle = ann.color;
  ctx.fillStyle = ann.color;
  ctx.lineWidth = scaleStroke;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ann.tool === 'pen') {
    ctx.beginPath();
    ctx.moveTo(x0 + ann.points[0].x * w, y0 + ann.points[0].y * h);
    for (let i = 1; i < ann.points.length; i++) {
      ctx.lineTo(x0 + ann.points[i].x * w, y0 + ann.points[i].y * h);
    }
    ctx.stroke();
  } else if (ann.tool === 'rect') {
    const start = ann.points[0];
    const end = ann.points[ann.points.length - 1];
    const rx = x0 + Math.min(start.x, end.x) * w;
    const ry = y0 + Math.min(start.y, end.y) * h;
    const rw = Math.abs(end.x - start.x) * w;
    const rh = Math.abs(end.y - start.y) * h;
    ctx.fillStyle = `${ann.color}22`;
    drawRoundedRectPath(ctx, rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.stroke();
  } else if (ann.tool === 'arrow') {
    const start = ann.points[0];
    const end = ann.points[ann.points.length - 1];
    const sx = x0 + start.x * w;
    const sy = y0 + start.y * h;
    const ex = x0 + end.x * w;
    const ey = y0 + end.y * h;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    const angle = Math.atan2(ey - sy, ex - sx);
    const headLen = Math.max(14, scaleStroke * 4.2);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function renderStudioFrame(rc: CanvasRenderContext): void {
  const {
    ctx,
    width,
    height,
    nowMs,
    settings,
    captureMode,
    region,
    isSelectingRegion,
    screenVideo,
    hasLiveScreen,
    webcamVideo,
    hasLiveWebcam,
    customBgImage,
    watermarkLogoImage,
    zoomState,
    annotations,
    activeAnnotation,
    laserPoints,
    ripples,
    keystrokes,
    pointerPos,
    lowerThirdProgress,
    countdownValue,
  } = rc;

  const isWebcamOnly = captureMode === 'webcam-only';
  const hasReadyScreen =
    !isWebcamOnly &&
    hasLiveScreen &&
    Boolean(screenVideo && screenVideo.readyState >= 2 && screenVideo.videoWidth > 0 && screenVideo.videoHeight > 0);
  const hasReadyWebcam = Boolean(
    hasLiveWebcam && webcamVideo && webcamVideo.readyState >= 2 && webcamVideo.videoWidth > 0 && webcamVideo.videoHeight > 0
  );
  const hasActiveVisual = hasReadyScreen || (isWebcamOnly && hasReadyWebcam);

  ctx.clearRect(0, 0, width, height);

  // If no capture source is active yet, render a clean minimal dark studio backdrop
  // (No demo/test screen — the HTML Capture Source Launchpad sits above this canvas)
  if (!hasActiveVisual) {
    drawEmptyStudioBackdrop(ctx, width, height);
    return;
  }

  const fontFamily = getActiveFontFamily(settings.customFontName);
  const scaleRatio = Math.min(width, height) / 1080;

  // During Region Selection mode, render the full uncropped screen edge-to-edge without padding or zoom
  // so pointer coordinates on the overlay map 1:1 to exact screen pixels.
  if (isSelectingRegion && hasReadyScreen && screenVideo) {
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(screenVideo, 0, 0, screenVideo.videoWidth, screenVideo.videoHeight, 0, 0, width, height);
    return;
  }

  // 1. Background / Studio Frame Layer
  if (settings.frame.enabled) {
    if (customBgImage && customBgImage.complete && customBgImage.naturalWidth > 0) {
      const imgAspect = customBgImage.naturalWidth / customBgImage.naturalHeight;
      const canvasAspect = width / height;
      let dw = width;
      let dh = height;
      let dx = 0;
      let dy = 0;
      if (imgAspect > canvasAspect) {
        dw = height * imgAspect;
        dx = (width - dw) / 2;
      } else {
        dh = width / imgAspect;
        dy = (height - dh) / 2;
      }
      ctx.drawImage(customBgImage, dx, dy, dw, dh);
    } else {
      const preset =
        STUDIO_GRADIENTS.find((g) => g.id === settings.frame.gradientId) ?? STUDIO_GRADIENTS[0];
      const rad = (preset.angleDeg * Math.PI) / 180;
      const x1 = width / 2 - (Math.cos(rad) * width) / 2;
      const y1 = height / 2 - (Math.sin(rad) * height) / 2;
      const x2 = width / 2 + (Math.cos(rad) * width) / 2;
      const y2 = height / 2 + (Math.sin(rad) * height) / 2;
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, preset.stops[0]);
      grad.addColorStop(0.52, preset.stops[1]);
      grad.addColorStop(1, preset.stops[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    ctx.fillStyle = '#070A12';
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Compute Content Rect (with Studio Frame padding & rounded shadow)
  const pad = settings.frame.enabled ? Math.round(settings.frame.paddingPx * scaleRatio) : 0;
  const radius = settings.frame.enabled ? Math.round(settings.frame.borderRadiusPx * scaleRatio) : 0;
  const contentX = pad;
  const contentY = pad;
  const contentW = Math.max(100, width - pad * 2);
  const contentH = Math.max(100, height - pad * 2);

  // Fast layered drop shadow behind framed video (zero heavy Gaussian blur overhead)
  if (settings.frame.enabled && pad > 0) {
    ctx.save();
    drawRoundedRectPath(
      ctx,
      contentX - 2 * scaleRatio,
      contentY + 14 * scaleRatio,
      contentW + 4 * scaleRatio,
      contentH + 6 * scaleRatio,
      radius + 4 * scaleRatio
    );
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fill();

    drawRoundedRectPath(
      ctx,
      contentX,
      contentY + 8 * scaleRatio,
      contentW,
      contentH + 2 * scaleRatio,
      radius + 2 * scaleRatio
    );
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fill();
    ctx.restore();
  }

  // 3. Draw Clipped Content Area with Smooth Zoom & Pan
  ctx.save();
  if (radius > 0) {
    drawRoundedRectPath(ctx, contentX, contentY, contentW, contentH, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(contentX, contentY, contentW, contentH);
    ctx.clip();
  }

  const zoomView = computeZoomViewport(
    contentW,
    contentH,
    zoomState.currentScale,
    zoomState.currentX,
    zoomState.currentY
  );

  ctx.save();
  ctx.translate(contentX, contentY);
  ctx.scale(zoomState.currentScale, zoomState.currentScale);
  ctx.translate(-zoomView.x, -zoomView.y);

  ctx.fillStyle = '#050810';
  ctx.fillRect(0, 0, contentW, contentH);

  if (isWebcamOnly && hasReadyWebcam && webcamVideo) {
    // Cover-fit full-frame webcam feed inside the Studio Frame
    const camAspect = webcamVideo.videoWidth / webcamVideo.videoHeight;
    const boxAspect = contentW / contentH;
    let sx = 0;
    let sy = 0;
    let sw = webcamVideo.videoWidth;
    let sh = webcamVideo.videoHeight;
    if (camAspect > boxAspect) {
      sw = webcamVideo.videoHeight * boxAspect;
      sx = (webcamVideo.videoWidth - sw) / 2;
    } else {
      sh = webcamVideo.videoWidth / boxAspect;
      sy = (webcamVideo.videoHeight - sh) / 2;
    }

    if (settings.pip.mirror) {
      ctx.save();
      ctx.translate(contentW, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(webcamVideo, sx, sy, sw, sh, 0, 0, contentW, contentH);
      ctx.restore();
    } else {
      ctx.drawImage(webcamVideo, sx, sy, sw, sh, 0, 0, contentW, contentH);
    }
  } else if (hasReadyScreen && screenVideo) {
    // Apply exact custom crop region when enabled
    const crop = computeRegionCropRect(
      screenVideo.videoWidth,
      screenVideo.videoHeight,
      region
    );
    const cropAspect = crop.width / Math.max(1, crop.height);
    const targetAspect = contentW / contentH;
    let drawW = contentW;
    let drawH = contentH;
    let drawX = 0;
    let drawY = 0;
    if (cropAspect > targetAspect) {
      drawH = contentW / cropAspect;
      drawY = (contentH - drawH) / 2;
    } else {
      drawW = contentH * cropAspect;
      drawX = (contentW - drawW) / 2;
    }
    ctx.drawImage(
      screenVideo,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      drawX,
      drawY,
      drawW,
      drawH
    );
  }

  ctx.restore(); // end zoom transform

  // Subtle crisp inner glass stroke around framed screen
  if (settings.frame.enabled && radius > 0) {
    drawRoundedRectPath(ctx, contentX, contentY, contentW, contentH, radius);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = Math.max(1, 1.5 * scaleRatio);
    ctx.stroke();
  }
  ctx.restore(); // end clip

  // 4. Live Annotations Layer (baked in canvas coordinates)
  for (const ann of annotations) {
    drawAnnotation(ctx, ann, 0, 0, width, height);
  }
  if (activeAnnotation) {
    drawAnnotation(ctx, activeAnnotation, 0, 0, width, height);
  }

  // 5. Fading Laser Pointer Trail (~800ms lifetime)
  const laserLifetimeMs = 800;
  const freshLaser = laserPoints.filter((p) => nowMs - p.timestamp <= laserLifetimeMs);
  if (freshLaser.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < freshLaser.length; i++) {
      const p0 = freshLaser[i - 1];
      const p1 = freshLaser[i];
      const age = (nowMs - p1.timestamp) / laserLifetimeMs;
      const alpha = clamp(1 - age, 0, 1);
      ctx.beginPath();
      ctx.moveTo(p0.x * width, p0.y * height);
      ctx.lineTo(p1.x * width, p1.y * height);
      ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.55})`;
      ctx.lineWidth = Math.max(6, 14 * scaleRatio * alpha);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p0.x * width, p0.y * height);
      ctx.lineTo(p1.x * width, p1.y * height);
      ctx.strokeStyle = `rgba(253, 224, 71, ${alpha * 0.95})`;
      ctx.lineWidth = Math.max(2, 5 * scaleRatio * alpha);
      ctx.stroke();
    }
    const tip = freshLaser[freshLaser.length - 1];
    ctx.beginPath();
    ctx.arc(tip.x * width, tip.y * height, Math.max(8, 14 * scaleRatio), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tip.x * width, tip.y * height, Math.max(4, 7 * scaleRatio), 0, Math.PI * 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fill();
    ctx.restore();
  }

  // 6. Click Ripples Layer
  const rippleDurationMs = 650;
  for (const ripple of ripples) {
    const progress = (nowMs - ripple.startTime) / rippleDurationMs;
    if (progress < 0 || progress > 1) continue;
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const maxR = Math.max(28, 56 * scaleRatio);
    const r = 8 * scaleRatio + easeOut * maxR;
    const alpha = (1 - progress) * 0.85;

    ctx.save();
    ctx.beginPath();
    ctx.arc(ripple.x * width, ripple.y * height, r, 0, Math.PI * 2);
    ctx.strokeStyle = ripple.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(2, 3.5 * scaleRatio * (1 - progress * 0.5));
    ctx.stroke();
    ctx.restore();
  }

  // 7. Cursor Spotlight Layer
  if (settings.cursor.spotlightEnabled && pointerPos) {
    const px = pointerPos.x * width;
    const py = pointerPos.y * height;
    const spotR = Math.max(24, 42 * scaleRatio);
    ctx.save();
    const grad = ctx.createRadialGradient(px, py, spotR * 0.1, px, py, spotR);
    grad.addColorStop(0, `${settings.cursor.spotlightColor}55`);
    grad.addColorStop(0.65, `${settings.cursor.spotlightColor}22`);
    grad.addColorStop(1, `${settings.cursor.spotlightColor}00`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, spotR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, spotR * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = settings.cursor.spotlightColor;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1.5, 2.5 * scaleRatio);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Webcam Picture-in-Picture (PiP) — skipped in Webcam-Only mode to prevent duplication
  if (!isWebcamOnly && settings.pip.enabled && hasReadyWebcam && webcamVideo) {
    const pipBase = Math.min(width, height * (16 / 9));
    const pipW = Math.round((pipBase * settings.pip.sizePercent) / 100);
    const pipH =
      settings.pip.shape === 'circle'
        ? pipW
        : Math.round((pipW * 9) / 16);
    const margin = Math.round(32 * scaleRatio);
    const rect = computeCornerRect(width, height, pipW, pipH, settings.pip.corner, margin);

    ctx.save();
    if (settings.pip.glowBorder) {
      if (settings.pip.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
          rect.width / 2 + 8 * scaleRatio,
          0,
          Math.PI * 2
        );
      } else {
        drawRoundedRectPath(
          ctx,
          rect.x - 6 * scaleRatio,
          rect.y - 6 * scaleRatio,
          rect.width + 12 * scaleRatio,
          rect.height + 12 * scaleRatio,
          24 * scaleRatio
        );
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.fill();
    }

    if (settings.pip.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width / 2, 0, Math.PI * 2);
      ctx.closePath();
    } else {
      drawRoundedRectPath(ctx, rect.x, rect.y, rect.width, rect.height, 20 * scaleRatio);
    }

    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.save();
    ctx.clip();

    const camAspect = webcamVideo.videoWidth / webcamVideo.videoHeight;
    const boxAspect = rect.width / rect.height;
    let sx = 0;
    let sy = 0;
    let sw = webcamVideo.videoWidth;
    let sh = webcamVideo.videoHeight;
    if (camAspect > boxAspect) {
      sw = webcamVideo.videoHeight * boxAspect;
      sx = (webcamVideo.videoWidth - sw) / 2;
    } else {
      sh = webcamVideo.videoWidth / boxAspect;
      sy = (webcamVideo.videoHeight - sh) / 2;
    }

    if (settings.pip.mirror) {
      ctx.translate(rect.x + rect.width, rect.y);
      ctx.scale(-1, 1);
      ctx.drawImage(webcamVideo, sx, sy, sw, sh, 0, 0, rect.width, rect.height);
    } else {
      ctx.drawImage(webcamVideo, sx, sy, sw, sh, rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();

    ctx.strokeStyle = settings.pip.glowBorder ? '#38BDF8' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(2, 3.5 * scaleRatio);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Custom Watermark & Brand Overlay
  if (settings.watermark.enabled) {
    const margin = Math.round(30 * scaleRatio);
    ctx.save();
    ctx.globalAlpha = clamp(settings.watermark.opacity, 10, 100) / 100;

    if (
      settings.watermark.mode === 'image' &&
      watermarkLogoImage &&
      watermarkLogoImage.complete &&
      watermarkLogoImage.naturalWidth > 0
    ) {
      const baseH = 54 * scaleRatio * settings.watermark.scale;
      const ratio = watermarkLogoImage.naturalWidth / watermarkLogoImage.naturalHeight;
      const logoW = baseH * ratio;
      const rect = computeCornerRect(width, height, logoW, baseH, settings.watermark.corner, margin);
      ctx.drawImage(watermarkLogoImage, rect.x, rect.y, rect.width, rect.height);
    } else if (settings.watermark.text.trim()) {
      const fontSize = Math.round(24 * scaleRatio * settings.watermark.scale);
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
      const metrics = ctx.measureText(settings.watermark.text);
      const padX = Math.round(16 * scaleRatio);
      const padY = Math.round(10 * scaleRatio);
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + padY * 2;
      const rect = computeCornerRect(width, height, boxW, boxH, settings.watermark.corner, margin);

      drawRoundedRectPath(ctx, rect.x, rect.y, rect.width, rect.height, 10 * scaleRatio);
      ctx.fillStyle = 'rgba(11, 15, 25, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.direction = settings.language === 'ug' ? 'rtl' : 'ltr';
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(settings.watermark.text, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
    }
    ctx.restore();
  }

  // 10. Animated Lower-Third Presenter Banner (RTL/LTR aware)
  if (lowerThirdProgress > 0.005) {
    const eased = 1 - Math.pow(1 - clamp(lowerThirdProgress, 0, 1), 3);
    const isRtl = settings.language === 'ug';
    const marginX = Math.round(44 * scaleRatio);
    const marginBottom = Math.round(42 * scaleRatio);
    const titleFontSize = Math.round(30 * scaleRatio);
    const subFontSize = Math.round(19 * scaleRatio);

    ctx.save();
    ctx.font = `700 ${titleFontSize}px ${fontFamily}`;
    const titleW = ctx.measureText(settings.lowerThird.title || ' ').width;
    ctx.font = `400 ${subFontSize}px ${fontFamily}`;
    const subW = ctx.measureText(settings.lowerThird.subtitle || ' ').width;

    const innerPadX = Math.round(28 * scaleRatio);
    const accentW = Math.round(6 * scaleRatio);
    const bannerW = Math.min(width * 0.76, Math.max(titleW, subW) + innerPadX * 2 + accentW + 14 * scaleRatio);
    const bannerH = Math.round(96 * scaleRatio);

    const restX = isRtl ? width - bannerW - marginX : marginX;
    const offscreenShift = (bannerW + marginX * 2) * (1 - eased) * (isRtl ? 1 : -1);
    const bx = restX + offscreenShift;
    const by = height - bannerH - marginBottom;

    ctx.globalAlpha = eased;
    drawRoundedRectPath(ctx, bx, by + 6 * scaleRatio, bannerW, bannerH, 14 * scaleRatio);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fill();

    drawRoundedRectPath(ctx, bx, by, bannerW, bannerH, 14 * scaleRatio);
    ctx.fillStyle = 'rgba(13, 19, 34, 0.90)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = Math.max(1, 1.5 * scaleRatio);
    ctx.stroke();

    const accentX = isRtl ? bx + bannerW - accentW - 8 * scaleRatio : bx + 8 * scaleRatio;
    drawRoundedRectPath(
      ctx,
      accentX,
      by + 14 * scaleRatio,
      accentW,
      bannerH - 28 * scaleRatio,
      4 * scaleRatio
    );
    ctx.fillStyle = settings.lowerThird.accentColor || '#38BDF8';
    ctx.fill();

    const textX = isRtl ? accentX - 18 * scaleRatio : accentX + accentW + 18 * scaleRatio;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${titleFontSize}px ${fontFamily}`;
    ctx.fillText(settings.lowerThird.title, textX, by + 18 * scaleRatio);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `400 ${subFontSize}px ${fontFamily}`;
    ctx.fillText(settings.lowerThird.subtitle, textX, by + 56 * scaleRatio);
    ctx.restore();
  }

  // 11. Live Keystroke HUD Overlay (~1600ms lifetime, auto-shifted above Lower-Third if active)
  if (settings.cursor.keystrokeHudEnabled && keystrokes.length > 0) {
    const keyLifetimeMs = 1600;
    const activeKeys = keystrokes.filter((k) => nowMs - k.timestamp <= keyLifetimeMs).slice(-3);
    if (activeKeys.length > 0) {
      ctx.save();
      ctx.direction = 'ltr';
      const fontSize = Math.max(16, Math.round(24 * scaleRatio));
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const padX = Math.round(18 * scaleRatio);
      const boxH = Math.round(46 * scaleRatio);
      const gap = Math.round(12 * scaleRatio);

      const measured = activeKeys.map((k) => ({
        item: k,
        w: ctx.measureText(k.label).width + padX * 2,
      }));
      const totalW = measured.reduce((acc, m) => acc + m.w, 0) + gap * (measured.length - 1);
      let cursorX = (width - totalW) / 2;
      const bottomOffset = lowerThirdProgress > 0.1 ? 156 * scaleRatio : 52 * scaleRatio;
      const boxY = height - boxH - bottomOffset;

      for (const entry of measured) {
        const age = nowMs - entry.item.timestamp;
        const alpha = age > keyLifetimeMs - 400 ? clamp((keyLifetimeMs - age) / 400, 0, 1) : 1;

        ctx.globalAlpha = alpha;
        drawRoundedRectPath(ctx, cursorX, boxY, entry.w, boxH, 10 * scaleRatio);
        ctx.fillStyle = 'rgba(11, 17, 30, 0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = Math.max(1.5, 2 * scaleRatio);
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(entry.item.label, cursorX + entry.w / 2, boxY + boxH / 2 + 1);

        cursorX += entry.w + gap;
      }
      ctx.restore();
    }
  }

  // 12. Countdown Overlay (not recorded because countdown precedes MediaRecorder.start)
  if (countdownValue !== null && countdownValue > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 18, 0.62)';
    ctx.fillRect(0, 0, width, height);

    const circleR = Math.round(92 * scaleRatio);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, circleR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = Math.max(3, 5 * scaleRatio);
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(96 * scaleRatio)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(countdownValue), width / 2, height / 2 + 4 * scaleRatio);
    ctx.restore();
  }
}
