import { ShieldStyle, VideoGradeMode } from '../types/broadcast';

export interface CompositorFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  video: HTMLVideoElement | null;
  hasVideo: boolean;
  videoGrade: VideoGradeMode;
  isExporting: boolean;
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
  ctx.font = `900 ${fontSize}px "Archivo", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
  ctx.shadowBlur = Math.max(5, Math.round(fontSize * 0.28));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CYBER.MK', padX, padY);

  const metrics = ctx.measureText('CYBER.MK');
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(
    padX,
    padY + fontSize + 3,
    Math.round(metrics.width * 0.44),
    Math.max(2, Math.round(fontSize * 0.1))
  );
  ctx.restore();
}

/**
 * Draws minimal top-right timecode indicator strictly in the corner when enabled.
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

  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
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
  const barH = Math.max(26, Math.min(38, Math.round(minDim * 0.05)));
  const fontSize = Math.max(11, Math.min(16, Math.round(barH * 0.44)));

  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 5, 0.86)';
  ctx.fillRect(0, height - barH, width, barH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(0, height - barH, width, 1);

  ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(trimmed.toUpperCase(), Math.max(14, width * 0.025), height - barH / 2, width * 0.94);
  ctx.restore();
}

/**
 * Draws subtle TV corner frame brackets strictly on the outer perimeter (0% center coverage).
 */
function drawOuterTvBrackets(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const minDim = Math.min(width, height);
  const pad = Math.max(10, Math.round(minDim * 0.016));
  const len = Math.max(14, Math.round(minDim * 0.028));

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  // Bottom-left and bottom-right outer edge markers only (top corners hold logo & REC)
  ctx.beginPath();
  ctx.moveTo(pad, height - pad - len);
  ctx.lineTo(pad, height - pad);
  ctx.lineTo(pad + len, height - pad);
  ctx.moveTo(width - pad - len, height - pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.lineTo(width - pad, height - pad - len);
  ctx.stroke();
  ctx.restore();
}

function drawCyberCrestEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tickMs: number
) {
  const angle = (tickMs / 1000) * 0.55;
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
  ctx.rotate(-angle * 1.3);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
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

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, radius * 0.04);
  ctx.beginPath();
  ctx.moveTo(-hexR * 0.38, hexR * 0.38);
  ctx.lineTo(hexR * 0.38, -hexR * 0.38);
  ctx.stroke();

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

  const barCount = 8;
  const stripW = Math.min(width * 0.55, 420);
  const barW = stripW / barCount;
  const barH = 12;
  const startX = (width - stripW) / 2;
  const barY = height - 56;
  for (let i = 0; i < barCount; i++) {
    const shade = Math.round((i / (barCount - 1)) * 255);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(startX + i * barW, barY, barW, barH);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(startX, barY, stripW, barH);

  const scanY = ((tickMs / 18) % (height + 120)) - 60;
  const grad = ctx.createLinearGradient(0, scanY - 35, 0, scanY + 35);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, scanY - 35, width, 70);
  ctx.restore();
}

function drawCryptColumns(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number
) {
  ctx.save();
  const colFont = Math.max(11, Math.round(Math.min(width, height) * 0.015));
  ctx.font = `700 ${colFont}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  const chars = '0123456789ABCDEF#*/';
  const colCount = Math.max(8, Math.floor(width / (colFont * 4.5)));
  const rows = Math.floor(height / (colFont * 1.6));
  const stepPhase = Math.floor(tickMs / 140);

  for (let c = 0; c < colCount; c++) {
    const x = ((c + 0.5) * width) / colCount;
    if (x > width * 0.2 && x < width * 0.8) continue;
    for (let r = 0; r < rows; r++) {
      const idx = (c * 13 + r * 7 + stepPhase) % chars.length;
      const y = (r + 1) * colFont * 1.6;
      ctx.fillText(chars[idx], x, y);
    }
  }
  ctx.restore();
}

function drawOscilloscopeBar(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tickMs: number
) {
  ctx.save();
  const waveW = Math.min(width * 0.52, 460);
  const startX = (width - waveW) / 2;
  const baseY = height * 0.8;
  const amp = Math.max(8, Math.min(20, height * 0.018));

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const samples = 48;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = startX + t * waveW;
    const envelope = Math.sin(t * Math.PI);
    const y =
      baseY +
      Math.sin(t * 14 + tickMs * 0.008) * amp * envelope +
      Math.cos(t * 27 - tickMs * 0.013) * (amp * 0.45) * envelope;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHackingShieldScreen(
  ctx: CanvasRenderingContext2D,
  options: CompositorFrameOptions
) {
  const { width, height, shieldStyle, shieldHeadline, shieldSubline, shieldReason, tickMs } = options;
  const minDim = Math.min(width, height);

  ctx.fillStyle = '#040404';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }
  ctx.restore();

  if (shieldStyle === 'retro-testcard') {
    drawRetroTestcardBackground(ctx, width, height, tickMs);
  } else if (shieldStyle === 'crypt-terminal') {
    drawCryptColumns(ctx, width, height, tickMs);
  } else {
    drawRetroTestcardBackground(ctx, width, height, tickMs);
    drawCryptColumns(ctx, width, height, tickMs);
  }

  drawOuterTvBrackets(ctx, width, height);

  const emblemR = Math.max(44, Math.min(110, minDim * 0.125));
  const emblemY = height * 0.35;
  drawCyberCrestEmblem(ctx, width / 2, emblemY, emblemR, tickMs);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const brandSize = Math.max(13, Math.min(20, Math.round(minDim * 0.023)));
  ctx.font = `700 ${brandSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText('CYBER.MK · BOUCLIER DE DIFFUSION', width / 2, emblemY + emblemR * 1.48);

  const headSize = Math.max(20, Math.min(52, Math.round(width * 0.044)));
  ctx.font = `900 ${headSize}px "Archivo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(shieldHeadline.toUpperCase(), width / 2, emblemY + emblemR * 1.95, width * 0.86);

  const subSize = Math.max(11, Math.min(19, Math.round(width * 0.019)));
  ctx.font = `700 ${subSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText(shieldSubline, width / 2, emblemY + emblemR * 2.38, width * 0.84);

  if (shieldReason) {
    const reasonSize = Math.max(10, Math.min(14, Math.round(width * 0.014)));
    ctx.font = `400 ${reasonSize}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillText(shieldReason, width / 2, emblemY + emblemR * 2.74, width * 0.8);
  }
  ctx.restore();

  drawOscilloscopeBar(ctx, width, height, tickMs);
}

function drawStandbyScreen(ctx: CanvasRenderingContext2D, width: number, height: number, tickMs: number) {
  const minDim = Math.min(width, height);
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, width, height);

  drawRetroTestcardBackground(ctx, width, height, tickMs);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const titleSize = Math.max(28, Math.min(64, Math.round(width * 0.06)));
  ctx.font = `900 ${titleSize}px "Archivo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CYBER.MK', width / 2, height * 0.44);

  const subSize = Math.max(12, Math.min(18, Math.round(width * 0.018)));
  ctx.font = `700 ${subSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
  ctx.fillText('IMPORTEZ UNE VIDÉO DE VOTRE GALERIE', width / 2, height * 0.53, width * 0.85);

  const hintSize = Math.max(11, Math.min(14, Math.round(minDim * 0.019)));
  ctx.font = `400 ${hintSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.fillText(
    'TRANSFORMATION NOIR & BLANC · BOUCLIER HACKING · EXPORT CONTINU',
    width / 2,
    height * 0.6,
    width * 0.85
  );
  ctx.restore();

  drawOscilloscopeBar(ctx, width, height, tickMs);
}

export function renderBroadcastFrame(options: CompositorFrameOptions) {
  const {
    ctx,
    width,
    height,
    video,
    hasVideo,
    videoGrade,
    isExporting,
    isShieldActive,
    showRecCorner,
    bottomTickerText,
    currentTimeSeconds,
    tickMs,
    transitionAlpha,
  } = options;

  if (!hasVideo) {
    if (isShieldActive) {
      drawHackingShieldScreen(ctx, options);
    } else {
      drawStandbyScreen(ctx, width, height, tickMs);
    }
    drawChannelCornerLogo(ctx, width, height);
    return;
  }

  if (isShieldActive) {
    drawHackingShieldScreen(ctx, options);
  } else if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    const srcRatio = video.videoWidth / video.videoHeight;
    const dstRatio = width / height;
    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;

    if (Math.abs(srcRatio - dstRatio) > 0.01) {
      if (srcRatio > dstRatio) {
        drawW = width;
        drawH = width / srcRatio;
        drawY = (height - drawH) / 2;
      } else {
        drawH = height;
        drawW = height * srcRatio;
        drawX = (width - drawW) / 2;
      }
    }

    ctx.save();
    if ('filter' in ctx) {
      if (videoGrade === 'bw-contrast') {
        ctx.filter = 'grayscale(100%) contrast(1.24) brightness(1.03)';
      } else if (videoGrade === 'retro-crt') {
        ctx.filter = 'grayscale(100%) contrast(1.38) brightness(0.96)';
      } else {
        ctx.filter = 'none';
      }
    }
    ctx.drawImage(video, drawX, drawY, drawW, drawH);
    ctx.restore();

    if (videoGrade === 'retro-crt') {
      drawOuterTvBrackets(ctx, width, height);
    }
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
