import {
  AnnotationItem,
  ClickRipple,
  LaserPoint,
  Point2D,
  STUDIO_GRADIENTS,
  StudioSettings,
  ZoomState,
} from '../types/studio';
import { clamp, computeCornerRect, computeZoomViewport } from './studioMath';

export interface CanvasRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  nowMs: number;
  settings: StudioSettings;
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

/**
 * Draws a rich, realistic Studio Preview Scene when no live screen is shared yet,
 * so users can immediately test Smooth Zoom, Pan, Ripples, Laser, Annotations,
 * Watermarks, Lower-Thirds, and even record a real demonstration clip.
 */
function drawStudioDemoScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  language: 'ug' | 'en',
  fontFamily: string
) {
  // Rich dark editor-style background
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#090E1A');
  bgGrad.addColorStop(1, '#111827');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle Uyghur geometric octagonal lattice watermark motif (very low opacity)
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
  ctx.lineWidth = 1;
  const step = Math.round(w * 0.08);
  for (let gx = 0; gx < w + step; gx += step) {
    for (let gy = 0; gy < h + step; gy += step) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - step * 0.25);
      ctx.lineTo(gx + step * 0.25, gy);
      ctx.lineTo(gx, gy + step * 0.25);
      ctx.lineTo(gx - step * 0.25, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Simulated desktop application window chrome
  const padX = w * 0.055;
  const padY = h * 0.065;
  const winW = w - padX * 2;
  const winH = h - padY * 2;
  const headerH = Math.max(36, h * 0.055);

  ctx.save();
  drawRoundedRectPath(ctx, padX, padY, winW, winH, 14);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top bar of simulated IDE/presentation window
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#162033';
  ctx.fillRect(padX, padY, winW, headerH);

  // Window traffic dots
  const dotY = padY + headerH / 2;
  const dotColors = ['#EF4444', '#F59E0B', '#10B981'];
  dotColors.forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(padX + 24 + i * 20, dotY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Window title
  ctx.direction = language === 'ug' ? 'rtl' : 'ltr';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 ${Math.round(h * 0.02)}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    language === 'ug'
      ? 'ProScreen Studio Pro — دەرسلىك سىن سىناق كۆزنىكى'
      : 'ProScreen Studio Pro — Interactive Studio Preview Canvas',
    padX + winW / 2,
    dotY
  );

  // Split preview workspace inside simulated window
  const contentTop = padY + headerH + h * 0.04;
  const leftColX = padX + winW * 0.05;
  const leftColW = winW * 0.48;
  const rightColX = padX + winW * 0.56;
  const rightColW = winW * 0.39;

  // Code card simulation (left) — always LTR for code syntax
  drawRoundedRectPath(ctx, leftColX, contentTop, leftColW, winH * 0.72, 12);
  ctx.fillStyle = '#0B1220';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.stroke();

  const codeLines = [
    { color: '#38BDF8', text: 'const studio = createProScreenPipeline({' },
    { color: '#94A3B8', text: '  resolution: "1920x1080",' },
    { color: '#94A3B8', text: '  fps: 60,' },
    { color: '#34D399', text: '  offlineOnly: true,' },
    { color: '#FBBF24', text: '  smoothZoom: { spring: 10.5, scale: 2.0 },' },
    { color: '#F472B6', text: '  audioMixer: ["system", "microphone"],' },
    { color: '#38BDF8', text: '});' },
    { color: '#64748B', text: '' },
    { color: '#E2E8F0', text: '// UyghurAI · Zero-Telemetry Local Engine' },
    { color: '#34D399', text: 'studio.startCapture();' },
  ];

  ctx.direction = 'ltr';
  ctx.font = `400 ${Math.round(h * 0.022)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  codeLines.forEach((line, idx) => {
    const ly = contentTop + h * 0.045 + idx * (h * 0.048);
    ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.fillText(String(idx + 1).padStart(2, '0'), leftColX + 18, ly);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, leftColX + 54, ly);
  });

  // Live animated waveform & tutorial card (right)
  ctx.direction = language === 'ug' ? 'rtl' : 'ltr';
  drawRoundedRectPath(ctx, rightColX, contentTop, rightColW, winH * 0.34, 12);
  ctx.fillStyle = '#131D31';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = `600 ${Math.round(h * 0.028)}px ${fontFamily}`;
  ctx.textAlign = language === 'ug' ? 'right' : 'left';
  const headingX = language === 'ug' ? rightColX + rightColW - 24 : rightColX + 24;
  ctx.fillText(
    language === 'ug' ? 'ئېكراننى تاللاڭ ياكى بۇ يەردە سىناڭ' : 'Share Screen or Test Effects Live',
    headingX,
    contentTop + 24
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = `400 ${Math.round(h * 0.019)}px ${fontFamily}`;
  ctx.fillText(
    language === 'ug'
      ? 'سىلىق چوڭايتىش (Alt+Z) · لازېر · سىزىش · لېنتا'
      : 'Smooth Zoom (Alt+Z) · Laser · Annotations · Lower-Third',
    headingX,
    contentTop + 68
  );

  // Subtle animated signal wave inside right card
  const waveY = contentTop + winH * 0.24;
  const t = nowMs * 0.0025;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const px = rightColX + 24 + ((rightColW - 48) * i) / 40;
    const py = waveY + Math.sin(i * 0.45 + t) * (h * 0.022) * Math.sin((i / 40) * Math.PI);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bottom-right cultural & feature info card
  const card2Y = contentTop + winH * 0.38;
  drawRoundedRectPath(ctx, rightColX, card2Y, rightColW, winH * 0.34, 12);
  ctx.fillStyle = '#131D31';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = `600 ${Math.round(h * 0.024)}px ${fontFamily}`;
  ctx.textAlign = language === 'ug' ? 'right' : 'left';
  ctx.fillText(
    language === 'ug' ? 'زېرەك يۇمشاق دېتال گۇرۇپپىسى' : 'UyghurAI Studio Engine',
    headingX,
    card2Y + 28
  );

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `400 ${Math.round(h * 0.021)}px ${fontFamily}`;
  ctx.fillText(
    language === 'ug'
      ? '«بىلىم بىلەن كىشى ئۇلۇغلۇق تاپىدۇ.»'
      : '"Through knowledge, one attains greatness."',
    headingX,
    card2Y + 74
  );

  ctx.fillStyle = '#64748B';
  ctx.font = `400 ${Math.round(h * 0.017)}px ${fontFamily}`;
  ctx.fillText(
    language === 'ug' ? 'قۇتادغۇبىلىك · %100 تورسىز ۋە بىخەتەر' : 'Qutadghu Bilig · 100% Client-Side Offline',
    headingX,
    card2Y + 114
  );

  ctx.restore();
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
    pointerPos,
    lowerThirdProgress,
    countdownValue,
  } = rc;

  const fontFamily = getActiveFontFamily(settings.customFontName);

  // 1. Background / Studio Frame Layer
  ctx.clearRect(0, 0, width, height);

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
  const scaleRatio = width / 1920;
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

  // Apply zoom transform cleanly
  ctx.save();
  ctx.translate(contentX, contentY);
  ctx.scale(zoomState.currentScale, zoomState.currentScale);
  ctx.translate(-zoomView.x, -zoomView.y);

  if (
    hasLiveScreen &&
    screenVideo &&
    screenVideo.readyState >= 2 &&
    screenVideo.videoWidth > 0 &&
    screenVideo.videoHeight > 0
  ) {
    // Letterbox-fit preserving aspect ratio
    const vidAspect = screenVideo.videoWidth / screenVideo.videoHeight;
    const targetAspect = contentW / contentH;
    let drawW = contentW;
    let drawH = contentH;
    let drawX = 0;
    let drawY = 0;
    if (vidAspect > targetAspect) {
      drawH = contentW / vidAspect;
      drawY = (contentH - drawH) / 2;
    } else {
      drawW = contentH * vidAspect;
      drawX = (contentW - drawW) / 2;
    }
    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, contentW, contentH);
    ctx.drawImage(screenVideo, drawX, drawY, drawW, drawH);
  } else {
    drawStudioDemoScene(ctx, contentW, contentH, nowMs, settings.language, fontFamily);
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
      // Outer crimson-gold glow
      ctx.beginPath();
      ctx.moveTo(p0.x * width, p0.y * height);
      ctx.lineTo(p1.x * width, p1.y * height);
      ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.55})`;
      ctx.lineWidth = Math.max(6, 14 * scaleRatio * alpha);
      ctx.stroke();
      // Inner hot gold-white core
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

  // 8. Webcam Picture-in-Picture (PiP)
  if (
    settings.pip.enabled &&
    hasLiveWebcam &&
    webcamVideo &&
    webcamVideo.readyState >= 2 &&
    webcamVideo.videoWidth > 0
  ) {
    const pipW = Math.round((width * settings.pip.sizePercent) / 100);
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

    // Cover-fit webcam stream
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

    // Crisp rim border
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

    // Accent strip (inside clipped rounded box on the reading-start edge)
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

    // Main title & subtitle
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

  // 11. Countdown Overlay (not recorded because countdown precedes MediaRecorder.start)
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

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(96 * scaleRatio)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(countdownValue), width / 2, height / 2 + 4 * scaleRatio);
    ctx.restore();
  }
}
