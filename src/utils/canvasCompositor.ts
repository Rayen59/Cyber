import {
  HorizontalFramingMode,
  ShieldStyle,
  SpecialEffectsConfig,
  VideoGradeMode,
} from '../types/broadcast';

export const HACKER_MASK_IMG_SRC = '/src/assets/images/cyber_hacker_mask_1797596319965.jpg';
export const CYBER_SHIELD_IMG_SRC = '/src/assets/images/cyber_shield_emblem_1797596321783.jpg';

export interface CompositorFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  video: HTMLVideoElement | null;
  hasVideo: boolean;
  videoGrade: VideoGradeMode;
  horizontalMode: HorizontalFramingMode;
  fx: SpecialEffectsConfig;
  isExporting: boolean;
  isIntroPhase: boolean;
  introProgress: number; // 0.0 to 1.0 during cinematic intro
  introTagline: string;
  isShieldActive: boolean;
  shieldReason: string;
  shieldStyle: ShieldStyle;
  shieldHeadline: string;
  shieldSubline: string;
  showRecCorner: boolean;
  bottomTickerText: string;
  currentTimeSeconds: number;
  tickMs: number;
  transitionAlpha: number;
  maskImage: HTMLImageElement | null;
  shieldImage: HTMLImageElement | null;
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
  }
  return [mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  zoomScale = 1
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstRatio = width / Math.max(1, height);
  let drawW = width;
  let drawH = height;

  if (imgRatio > dstRatio) {
    drawH = height * zoomScale;
    drawW = drawH * imgRatio;
  } else {
    drawW = width * zoomScale;
    drawH = drawW / imgRatio;
  }
  const drawX = (width - drawW) / 2;
  const drawY = (height - drawH) / 2;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number
) {
  const srcRatio = video.videoWidth / Math.max(1, video.videoHeight);
  const dstRatio = width / Math.max(1, height);
  let drawW = width;
  let drawH = height;

  if (srcRatio > dstRatio) {
    drawH = height;
    drawW = drawH * srcRatio;
  } else {
    drawW = width;
    drawH = drawW / srcRatio;
  }
  const drawX = (width - drawW) / 2;
  const drawY = (height - drawH) / 2;
  ctx.drawImage(video, drawX, drawY, drawW, drawH);
}

/**
 * Draws the strict top-left white bold CYBER.MK channel bug.
 * Confined strictly to the top-left corner so it never covers or obstructs the screen center.
 */
function drawChannelCornerLogo(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const minDim = Math.min(width, height);
  const padX = Math.max(16, Math.round(width * 0.025));
  const padY = Math.max(14, Math.round(height * 0.026));
  const fontSize = Math.max(16, Math.min(34, Math.round(minDim * 0.036)));

  ctx.save();
  const markSize = Math.max(6, Math.round(fontSize * 0.34));
  const markX = padX + markSize;
  const markY = padY + Math.round(fontSize * 0.46);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = Math.max(5, Math.round(fontSize * 0.3));

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.8, fontSize * 0.09);
  ctx.beginPath();
  ctx.moveTo(markX, markY - markSize);
  ctx.lineTo(markX + markSize, markY);
  ctx.lineTo(markX, markY + markSize);
  ctx.lineTo(markX - markSize, markY);
  ctx.closePath();
  ctx.stroke();

  const textX = padX + markSize * 2 + Math.max(6, Math.round(fontSize * 0.25));
  ctx.font = `900 ${fontSize}px "Archivo", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CYBER.MK', textX, padY);

  const metrics = ctx.measureText('CYBER.MK');
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(
    textX,
    padY + fontSize + 3,
    Math.round(metrics.width * 0.48),
    Math.max(2, Math.round(fontSize * 0.1))
  );
  ctx.restore();
}

/**
 * Draws minimal top-right REC timecode strictly in the corner when enabled.
 */
function drawRecCorner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  currentTimeSeconds: number,
  isExporting: boolean,
  tickMs: number
) {
  const minDim = Math.min(width, height);
  const padX = Math.max(16, Math.round(width * 0.025));
  const padY = Math.max(14, Math.round(height * 0.026));
  const fontSize = Math.max(12, Math.min(20, Math.round(minDim * 0.021)));

  ctx.save();
  ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'right';

  const label = `REC ${formatTimecode(currentTimeSeconds)}`;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, width - padX, padY);

  if (!isExporting || Math.floor(tickMs / 550) % 2 === 0) {
    const textWidth = ctx.measureText(label).width;
    const squareSize = Math.max(6, Math.round(fontSize * 0.46));
    ctx.fillRect(
      width - padX - textWidth - squareSize - 8,
      padY + Math.round((fontSize - squareSize) / 2),
      squareSize,
      squareSize
    );
  }
  ctx.restore();
}

/**
 * Draws optional slim bottom-edge ticker strictly at the bottom border without covering video content.
 */
function drawBottomEdgeTicker(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string
) {
  const trimmed = text.trim();
  if (!trimmed) return;
  const minDim = Math.min(width, height);
  const barH = Math.max(24, Math.min(36, Math.round(minDim * 0.046)));
  const fontSize = Math.max(10, Math.min(15, Math.round(barH * 0.44)));

  ctx.save();
  ctx.fillStyle = 'rgba(4, 4, 4, 0.9)';
  ctx.fillRect(0, height - barH, width, barH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(0, height - barH, width, 1);

  ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(trimmed.toUpperCase(), Math.max(14, width * 0.025), height - barH / 2, width * 0.94);
  ctx.restore();
}

/**
 * Draws subtle wing telemetry inside horizontal 16:9 sidebars when a portrait video is centered.
 */
function drawHorizontalSideWings(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  drawX: number,
  drawW: number,
  tickMs: number
) {
  if (drawX < 40) return;

  ctx.save();
  // Crisp framing rails on left and right edges of centered video
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(drawX, 0);
  ctx.lineTo(drawX, height);
  ctx.moveTo(drawX + drawW, 0);
  ctx.lineTo(drawX + drawW, height);
  ctx.stroke();

  // Technical step notches inside sidebars
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  const notchStep = 36;
  for (let y = notchStep; y < height; y += notchStep) {
    const isMajor = (y / notchStep) % 3 === 0;
    const len = isMajor ? 18 : 8;
    ctx.beginPath();
    ctx.moveTo(drawX - len, y);
    ctx.lineTo(drawX, y);
    ctx.moveTo(drawX + drawW, y);
    ctx.lineTo(drawX + drawW + len, y);
    ctx.stroke();
  }

  // Animated radar equalizer bars inside bottom-left & bottom-right sidebars
  const barCount = 8;
  const wingMidLeft = drawX * 0.5;
  const wingMidRight = drawX + drawW + (width - (drawX + drawW)) * 0.5;
  const maxBarW = Math.min(drawX * 0.52, 90);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let i = 0; i < barCount; i++) {
    const y = height * 0.52 + i * 14;
    const valL = (Math.sin(tickMs * 0.006 + i * 0.9) * 0.5 + 0.5) * maxBarW;
    const valR = (Math.cos(tickMs * 0.007 + i * 1.1) * 0.5 + 0.5) * maxBarW;
    ctx.fillRect(wingMidLeft - valL / 2, y, valL, 4);
    ctx.fillRect(wingMidRight - valR / 2, y, valR, 4);
  }
  ctx.restore();
}

/**
 * Outer-perimeter Cyber TV frame (brackets + subtle edge vignette) — 0% center obstruction.
 */
function drawCyberPerimeterFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: VideoGradeMode,
  tickMs: number
) {
  const minDim = Math.min(width, height);
  const pad = Math.max(10, Math.round(minDim * 0.016));
  const len = Math.max(16, Math.round(minDim * 0.032));

  ctx.save();
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    minDim * 0.38,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, style === 'retro-crt' ? 'rgba(0, 0, 0, 0.56)' : 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  if (style === 'retro-crt') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1);
    }
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, height - pad - len);
  ctx.lineTo(pad, height - pad);
  ctx.lineTo(pad + len, height - pad);
  ctx.moveTo(width - pad - len, height - pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.lineTo(width - pad, height - pad - len);
  ctx.stroke();

  if (style === 'cyber-hud') {
    const pulseY = pad + ((tickMs * 0.08) % Math.max(40, height - pad * 2 - 20));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(pad - 2, pulseY, 4, 18);
    ctx.fillRect(width - pad - 2, height - pulseY - 18, 4, 18);
  }
  ctx.restore();
}

/**
 * Pro Special Effects Layer (Edge Telemetry, Optical Scan Beam, Glitch Pulses, Matrix Edges, Cinema Grain).
 * Engineered to keep the screen center crisp & completely readable.
 */
function drawProSpecialEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fx: SpecialEffectsConfig,
  tickMs: number,
  hasTicker: boolean
) {
  const minDim = Math.min(width, height);
  const pad = Math.max(12, Math.round(minDim * 0.02));
  const bottomOffset = hasTicker ? 42 : pad;

  // 1. Matrix Hex Columns strictly along outer 13% margins
  if (fx.matrixSides) {
    drawCryptColumns(ctx, width, height, tickMs, 0.2, 0.14);
  }

  // 2. Optical Cyber Radar Scan Beam (smooth laser sweep across screen)
  if (fx.scanBeam) {
    ctx.save();
    const cycleY = ((tickMs * 0.18) % (height + 160)) - 80;
    const beamGrad = ctx.createLinearGradient(0, cycleY - 40, 0, cycleY + 12);
    beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    beamGrad.addColorStop(0.78, 'rgba(255, 255, 255, 0.09)');
    beamGrad.addColorStop(0.95, 'rgba(255, 255, 255, 0.34)');
    beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, cycleY - 40, width, 52);
    ctx.restore();
  }

  // 3. Rhythmic Broadcast Glitch Pulses (perimeter bursts & micro VHS tear streaks)
  if (fx.glitchPulse) {
    const slot = Math.floor(tickMs / 110);
    const hash = (slot * 9301 + 49297) % 233280;
    const trigger = (hash / 233280) > 0.78;
    if (trigger) {
      ctx.save();
      const sliceY = ((hash * 7) % Math.max(100, height - 40)) + 10;
      const sliceH = 2 + (hash % 7);
      // Edge-biased glitch streak
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(0, sliceY, width * 0.18, sliceH);
      ctx.fillRect(width * 0.82, (sliceY + 90) % height, width * 0.18, sliceH);

      // Subtle full-width single hairline static flash
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(0, sliceY, width, 1.5);
      ctx.restore();
    }
  }

  // 4. Pro Edge Telemetry & Live Spectrum Bars
  if (fx.edgeTelemetry) {
    ctx.save();
    const fontSize = Math.max(9, Math.round(minDim * 0.014));
    ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.74)';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';

    const bps = 4120 + Math.round(Math.sin(tickMs * 0.004) * 340);
    ctx.fillText(`SYS 16:9 · FLUX ${bps} KB/S · CRYPT`, pad + 12, height - bottomOffset);

    // Compact live spectrum bars strictly in bottom-right corner
    const bars = 12;
    const barW = 3;
    const barGap = 3;
    const totalW = bars * (barW + barGap);
    const startX = width - pad - 12 - totalW;
    const baseY = height - bottomOffset;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < bars; i++) {
      const h = 4 + Math.round((Math.sin(tickMs * 0.012 + i * 0.85) * 0.5 + 0.5) * 18);
      ctx.fillRect(startX + i * (barW + barGap), baseY - h, barW, h);
    }
    ctx.restore();
  }

  // 5. Cinema Film Grain & Anamorphic Border Frame
  if (fx.cinemaGrain) {
    ctx.save();
    const seed = Math.floor(tickMs / 45);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let i = 0; i < 48; i++) {
      const gx = ((seed * 73 + i * 1973) % 997) / 997 * width;
      const gy = ((seed * 41 + i * 3571) % 991) / 991 * height;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let i = 0; i < 36; i++) {
      const gx = ((seed * 53 + i * 2713) % 983) / 983 * width;
      const gy = ((seed * 29 + i * 4211) % 977) / 977 * height;
      ctx.fillRect(gx, gy, 2, 2);
    }
    ctx.restore();
  }
}

function drawProceduralHackerMask(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleR: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  ctx.fillStyle = '#080808';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(2, scaleR * 0.028);
  ctx.beginPath();
  ctx.moveTo(0, -scaleR * 1.15);
  ctx.bezierCurveTo(scaleR * 0.95, -scaleR * 1.05, scaleR * 1.05, 0, scaleR * 0.78, scaleR * 0.95);
  ctx.lineTo(0, scaleR * 1.12);
  ctx.lineTo(-scaleR * 0.78, scaleR * 0.95);
  ctx.bezierCurveTo(-scaleR * 1.05, 0, -scaleR * 0.95, -scaleR * 1.05, 0, -scaleR * 1.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#121212';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, scaleR * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, -scaleR * 0.72);
  ctx.lineTo(scaleR * 0.56, -scaleR * 0.35);
  ctx.lineTo(scaleR * 0.44, scaleR * 0.42);
  ctx.lineTo(0, scaleR * 0.78);
  ctx.lineTo(-scaleR * 0.44, scaleR * 0.42);
  ctx.lineTo(-scaleR * 0.56, -scaleR * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 16;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * scaleR * 0.11, -scaleR * 0.12);
    ctx.lineTo(dir * scaleR * 0.41, -scaleR * 0.24);
    ctx.lineTo(dir * scaleR * 0.34, -scaleR * 0.03);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.moveTo(0, -scaleR * 0.62);
  ctx.lineTo(0, scaleR * 0.35);
  ctx.moveTo(-scaleR * 0.18, scaleR * 0.48);
  ctx.lineTo(scaleR * 0.18, scaleR * 0.48);
  ctx.stroke();

  ctx.restore();
}

function drawOscilloscopeBar(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number,
  yRatio = 0.84
) {
  ctx.save();
  const waveW = Math.min(width * 0.5, 440);
  const startX = (width - waveW) / 2;
  const baseY = height * yRatio;
  const amp = Math.max(7, Math.min(18, height * 0.016));

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const samples = 52;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = startX + t * waveW;
    const envelope = Math.sin(t * Math.PI);
    const y =
      baseY +
      Math.sin(t * 15 + tickMs * 0.009) * amp * envelope +
      Math.cos(t * 29 - tickMs * 0.014) * (amp * 0.42) * envelope;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCryptColumns(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number,
  opacity = 0.16,
  marginPct = 0.18
) {
  ctx.save();
  const colFont = Math.max(11, Math.round(Math.min(width, height) * 0.016));
  ctx.font = `700 ${colFont}px "Space Mono", monospace`;
  ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
  const chars = '0123456789ABCDEF#*/';
  const colCount = Math.max(10, Math.floor(width / (colFont * 4.2)));
  const rows = Math.floor(height / (colFont * 1.6));
  const stepPhase = Math.floor(tickMs / 115);

  for (let c = 0; c < colCount; c++) {
    const x = ((c + 0.5) * width) / colCount;
    if (x > width * marginPct && x < width * (1 - marginPct)) continue;
    for (let r = 0; r < rows; r++) {
      const idx = (c * 13 + r * 7 + stepPhase) % chars.length;
      const y = (r + 1) * colFont * 1.6;
      ctx.fillText(chars[idx], x, y);
    }
  }
  ctx.restore();
}

function scrambleTitle(target: string, decodeRatio: number, tickMs: number): string {
  if (decodeRatio >= 1) return target;
  const glyphs = 'X01#$@%&*';
  const settled = Math.floor(decodeRatio * target.length);
  const step = Math.floor(tickMs / 65);
  return target
    .split('')
    .map((ch, idx) => {
      if (idx < settled || ch === '.') return ch;
      return glyphs[(idx * 5 + step) % glyphs.length];
    })
    .join('');
}

/**
 * Renders the dramatic multi-phase Cinematic Hacker Mask Intro (0.0 -> 1.0 progress).
 */
function drawCinematicHackerIntro(
  ctx: CanvasRenderingContext2D,
  options: CompositorFrameOptions
) {
  const { width, height, introProgress, introTagline, tickMs, maskImage } = options;
  const minDim = Math.min(width, height);
  const p = Math.max(0, Math.min(1, introProgress));

  ctx.fillStyle = '#030303';
  ctx.fillRect(0, 0, width, height);

  // Phase 1 (0.0 -> 0.16): CRT horizontal beam expansion
  if (p < 0.16) {
    const beamT = p / 0.16;
    const beamH = Math.max(2, height * Math.pow(beamT, 2.2));
    const beamW = width * Math.min(1, beamT * 2.2);
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.95 - beamT * 0.65})`;
    ctx.fillRect((width - beamW) / 2, (height - beamH) / 2, beamW, Math.min(4, beamH));
    ctx.restore();
  }

  // Mask backdrop zoom-in push (0.1 -> 0.95)
  const maskReveal = Math.max(0, Math.min(1, (p - 0.1) / 0.35));
  const outroFade = p > 0.88 ? Math.max(0, 1 - (p - 0.88) / 0.12) : 1;
  const maskAlpha = maskReveal * outroFade;

  if (maskAlpha > 0.01) {
    const zoom = 1.15 - p * 0.13;
    ctx.save();
    ctx.globalAlpha = maskAlpha;

    if (maskImage && maskImage.complete && maskImage.naturalWidth > 0) {
      drawImageCover(ctx, maskImage, width, height, zoom);
    } else {
      drawProceduralHackerMask(ctx, width / 2, height * 0.43, minDim * 0.25 * zoom, maskAlpha);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(3, 3, 3, 0.42)');
    grad.addColorStop(0.5, 'rgba(3, 3, 3, 0.18)');
    grad.addColorStop(0.82, 'rgba(3, 3, 3, 0.86)');
    grad.addColorStop(1, 'rgba(3, 3, 3, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Laser target sweep across the mask
  if (p > 0.18 && p < 0.88) {
    const sweepY = ((p - 0.18) / 0.7) * height;
    ctx.save();
    const g = ctx.createLinearGradient(0, sweepY - 28, 0, sweepY + 4);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.9, 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, sweepY - 28, width, 32);
    ctx.restore();
  }

  // Rotating vector HUD rings around the hacker mask
  if (p > 0.18) {
    const ringAlpha = Math.min(1, (p - 0.18) / 0.25) * outroFade;
    ctx.save();
    ctx.globalAlpha = ringAlpha * 0.56;
    ctx.translate(width / 2, height * 0.44);

    const r1 = minDim * 0.38;
    ctx.save();
    ctx.rotate(p * 1.6);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([18, 14, 4, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, r1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-p * 2.3);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1;
    ctx.setLineDash([40, 26]);
    ctx.beginPath();
    ctx.arc(0, 0, r1 * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  drawCryptColumns(ctx, width, height, tickMs, 0.2 * outroFade, 0.18);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();

  // Brief analog glitch slice bursts around 0.22 and 0.62
  if ((p > 0.2 && p < 0.26) || (p > 0.58 && p < 0.65)) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    const sliceY = ((tickMs * 2.9) % (height * 0.8)) + height * 0.1;
    ctx.fillRect(0, sliceY, width, Math.max(4, height * 0.025));
    ctx.restore();
  }

  // Monumental CYBER.MK decode title reveal (0.36 -> 0.96)
  if (p > 0.36) {
    const textT = Math.min(1, (p - 0.36) / 0.22) * outroFade;
    const decodeRatio = Math.min(1, (p - 0.36) / 0.26);
    const titleStr = scrambleTitle('CYBER.MK', decodeRatio, tickMs);

    ctx.save();
    ctx.globalAlpha = textT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const titleSize = Math.max(32, Math.min(72, Math.round(width * 0.064)));
    ctx.font = `900 ${titleSize}px "Archivo", sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(titleStr, width / 2, height * 0.72);

    const subSize = Math.max(11, Math.min(18, Math.round(width * 0.017)));
    ctx.font = `700 ${subSize}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillText(
      (introTagline || 'TRANSMISSION CHIFFRÉE · ACCÈS INITIALISÉ').toUpperCase(),
      width / 2,
      height * 0.805,
      width * 0.88
    );
    ctx.restore();
  }

  drawOscilloscopeBar(ctx, width, height, tickMs, 0.9);
  drawChannelCornerLogo(ctx, width, height);

  // Final shutter wipe flash at transition into horizontal user video (p > 0.92)
  if (p > 0.92) {
    const flash = Math.sin(((p - 0.92) / 0.08) * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.58})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawCyberCrestEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tickMs: number
) {
  const angle = (tickMs / 1000) * 0.65;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.rotate(-angle * 1.35);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([36, 18, 6, 18]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, radius * 0.045);
  ctx.beginPath();
  const hexR = radius * 0.72;
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = Math.cos(a) * hexR;
    const y = Math.sin(a) * hexR;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.stroke();

  const eyeW = hexR * 0.62;
  const eyeH = hexR * 0.34;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, radius * 0.035);
  ctx.beginPath();
  ctx.moveTo(-eyeW, 0);
  ctx.quadraticCurveTo(0, -eyeH * 1.35, eyeW, 0);
  ctx.quadraticCurveTo(0, eyeH * 1.35, -eyeW, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, hexR * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRetroTestcardBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number
) {
  ctx.save();
  const step = Math.max(36, Math.round(Math.min(width, height) / 14));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = (width % step) / 2; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = (height % step) / 2; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.min(width, height) * 0.44;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  for (const factor of [1, 0.78, 0.56]) {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * factor, 0, Math.PI * 2);
    ctx.stroke();
  }

  const scanY = ((tickMs / 18) % (height + 120)) - 60;
  const grad = ctx.createLinearGradient(0, scanY - 35, 0, scanY + 35);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.07)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, scanY - 35, width, 70);
  ctx.restore();
}

function drawHackingShieldScreen(
  ctx: CanvasRenderingContext2D,
  options: CompositorFrameOptions
) {
  const {
    width,
    height,
    shieldStyle,
    shieldHeadline,
    shieldSubline,
    shieldReason,
    tickMs,
    shieldImage,
  } = options;
  const minDim = Math.min(width, height);

  ctx.fillStyle = '#040404';
  ctx.fillRect(0, 0, width, height);

  if (shieldImage && shieldImage.complete && shieldImage.naturalWidth > 0 && shieldStyle !== 'retro-testcard') {
    ctx.save();
    ctx.globalAlpha = 0.42;
    drawImageCover(ctx, shieldImage, width, height, 1.03);
    ctx.restore();

    const scrim = ctx.createRadialGradient(
      width / 2,
      height / 2,
      minDim * 0.1,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.65
    );
    scrim.addColorStop(0, 'rgba(4, 4, 4, 0.55)');
    scrim.addColorStop(1, 'rgba(4, 4, 4, 0.94)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  if (shieldStyle === 'retro-testcard') {
    drawRetroTestcardBackground(ctx, width, height, tickMs);
  } else if (shieldStyle === 'crypt-terminal') {
    drawCryptColumns(ctx, width, height, tickMs, 0.22);
  } else {
    drawRetroTestcardBackground(ctx, width, height, tickMs);
    drawCryptColumns(ctx, width, height, tickMs, 0.16);
  }

  drawCyberPerimeterFrame(ctx, width, height, 'retro-crt', tickMs);

  const emblemR = Math.max(42, Math.min(104, minDim * 0.12));
  const emblemY = height * 0.34;
  drawCyberCrestEmblem(ctx, width / 2, emblemY, emblemR, tickMs);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const brandSize = Math.max(13, Math.min(20, Math.round(minDim * 0.023)));
  ctx.font = `700 ${brandSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText('CYBER.MK · BOUCLIER DE DIFFUSION', width / 2, emblemY + emblemR * 1.48);

  const headSize = Math.max(20, Math.min(52, Math.round(width * 0.044)));
  ctx.font = `900 ${headSize}px "Archivo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(shieldHeadline.toUpperCase(), width / 2, emblemY + emblemR * 1.95, width * 0.86);

  const subSize = Math.max(11, Math.min(19, Math.round(width * 0.019)));
  ctx.font = `700 ${subSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.fillText(shieldSubline, width / 2, emblemY + emblemR * 2.38, width * 0.84);

  if (shieldReason) {
    const reasonSize = Math.max(10, Math.min(14, Math.round(width * 0.014)));
    ctx.font = `400 ${reasonSize}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fillText(shieldReason, width / 2, emblemY + emblemR * 2.74, width * 0.8);
  }
  ctx.restore();

  drawOscilloscopeBar(ctx, width, height, tickMs, 0.85);
}

function drawStandbyScreen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number,
  maskImage: HTMLImageElement | null
) {
  const minDim = Math.min(width, height);
  ctx.fillStyle = '#040404';
  ctx.fillRect(0, 0, width, height);

  if (maskImage && maskImage.complete && maskImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawImageCover(ctx, maskImage, width, height, 1.02);
    ctx.restore();

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(4,4,4,0.45)');
    grad.addColorStop(0.55, 'rgba(4,4,4,0.65)');
    grad.addColorStop(1, 'rgba(4,4,4,0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    drawRetroTestcardBackground(ctx, width, height, tickMs);
  }

  drawCyberPerimeterFrame(ctx, width, height, 'cyber-hud', tickMs);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const titleSize = Math.max(28, Math.min(64, Math.round(width * 0.06)));
  ctx.font = `900 ${titleSize}px "Archivo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CYBER.MK', width / 2, height * 0.65);

  const subSize = Math.max(12, Math.min(18, Math.round(width * 0.017)));
  ctx.font = `700 ${subSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillText('FORMAT TV HORIZONTAL 16:9 · EFFETS PRO PRÊTS', width / 2, height * 0.74, width * 0.86);

  const hintSize = Math.max(10, Math.min(14, Math.round(minDim * 0.018)));
  ctx.font = `400 ${hintSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText(
    'IMPORTEZ UNE VIDÉO DE VOTRE GALERIE POUR APPLIQUER LE DESIGN CYBER.MK',
    width / 2,
    height * 0.81,
    width * 0.86
  );
  ctx.restore();

  drawOscilloscopeBar(ctx, width, height, tickMs, 0.9);
}

export function renderBroadcastFrame(options: CompositorFrameOptions) {
  const {
    ctx,
    width,
    height,
    video,
    hasVideo,
    videoGrade,
    horizontalMode,
    fx,
    isExporting,
    isIntroPhase,
    isShieldActive,
    showRecCorner,
    bottomTickerText,
    currentTimeSeconds,
    tickMs,
    transitionAlpha,
    maskImage,
  } = options;

  if (isIntroPhase) {
    drawCinematicHackerIntro(ctx, options);
    if (showRecCorner) {
      drawRecCorner(ctx, width, height, currentTimeSeconds, isExporting, tickMs);
    }
    return;
  }

  if (!hasVideo) {
    if (isShieldActive) {
      drawHackingShieldScreen(ctx, options);
    } else {
      drawStandbyScreen(ctx, width, height, tickMs, maskImage);
    }
    drawProSpecialEffects(ctx, width, height, fx, tickMs, false);
    drawChannelCornerLogo(ctx, width, height);
    return;
  }

  if (isShieldActive) {
    drawHackingShieldScreen(ctx, options);
  } else if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    ctx.fillStyle = '#040404';
    ctx.fillRect(0, 0, width, height);

    const srcRatio = video.videoWidth / video.videoHeight;
    const dstRatio = width / height;
    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;

    if (horizontalMode === 'fill-16-9') {
      drawVideoCover(ctx, video, width, height);
    } else {
      // Horizontal 16:9 TV broadcast framing with atmospheric wings when source is portrait/square
      if (Math.abs(srcRatio - dstRatio) > 0.01) {
        if (srcRatio > dstRatio) {
          drawW = width;
          drawH = width / srcRatio;
          drawY = (height - drawH) / 2;
        } else {
          drawH = height;
          drawW = height * srcRatio;
          drawX = (width - drawW) / 2;

          // Atmospheric dimmed full-width background mirror under sidebars
          ctx.save();
          ctx.globalAlpha = 0.22;
          drawVideoCover(ctx, video, width, height);
          ctx.restore();

          ctx.fillStyle = 'rgba(4, 4, 4, 0.72)';
          ctx.fillRect(0, 0, width, height);
        }
      }

      ctx.drawImage(video, drawX, drawY, drawW, drawH);

      if (drawX > 40) {
        drawHorizontalSideWings(ctx, width, height, drawX, drawW, tickMs);
      }
    }

    if (videoGrade !== 'original') {
      ctx.save();
      // GPU-accelerated cross-browser grayscale (works on iOS Safari & all Android browsers)
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Contrast boost pass for stark monochrome Cyber Noir / TV look
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle =
        videoGrade === 'retro-crt' ? 'rgba(0, 0, 0, 0.36)' : 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      drawCyberPerimeterFrame(ctx, width, height, videoGrade, tickMs);
    }

    drawProSpecialEffects(
      ctx,
      width,
      height,
      fx,
      tickMs,
      bottomTickerText.trim().length > 0
    );
  } else {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, width, height);
  }

  if (transitionAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, transitionAlpha * 0.45)})`;
    const bandY = (tickMs * 1.7) % height;
    ctx.fillRect(0, bandY, width, Math.max(8, height * 0.04));
    ctx.restore();
  }

  // Strictly corner-confined white bold CYBER.MK bug + optional REC & bottom-edge ticker
  drawChannelCornerLogo(ctx, width, height);

  if (showRecCorner) {
    drawRecCorner(ctx, width, height, currentTimeSeconds, isExporting, tickMs);
  }

  if (bottomTickerText.trim().length > 0 && !isShieldActive) {
    drawBottomEdgeTicker(ctx, width, height, bottomTickerText);
  }
}
