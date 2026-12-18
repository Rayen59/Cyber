import { ShieldStyle } from '../types/broadcast';

export interface CompositorFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  video: HTMLVideoElement | null;
  isLive: boolean;
  isRecording: boolean;
  isShieldActive: boolean;
  shieldReason: string;
  shieldStyle: ShieldStyle;
  shieldHeadline: string;
  shieldSubline: string;
  showRecCorner: boolean;
  elapsedSeconds: number;
  tickMs: number;
  transitionAlpha: number;
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

/**
 * Draws the strict top-left white bold CYBER.MK channel bug.
 * Confined strictly to the top-left corner so it never covers or obstructs the screen center.
 */
function drawChannelCornerLogo(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const minDim = Math.min(width, height);
  const padX = Math.max(16, Math.round(width * 0.024));
  const padY = Math.max(14, Math.round(height * 0.026));
  const fontSize = Math.max(16, Math.min(34, Math.round(minDim * 0.034)));

  ctx.save();
  ctx.font = `900 ${fontSize}px "Archivo", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  // Crisp shadow strictly behind the white letters for 100% legibility on light or dark apps
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.25));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CYBER.MK', padX, padY);

  // Thin crisp underline accent strictly hugging the wordmark
  const metrics = ctx.measureText('CYBER.MK');
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(padX, padY + fontSize + 3, Math.round(metrics.width * 0.42), Math.max(2, Math.round(fontSize * 0.1)));
  ctx.restore();
}

/**
 * Draws minimal top-right REC timecode indicator strictly in the corner when enabled.
 */
function drawRecCorner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedSeconds: number,
  isRecording: boolean,
  tickMs: number
) {
  const minDim = Math.min(width, height);
  const padX = Math.max(16, Math.round(width * 0.024));
  const padY = Math.max(14, Math.round(height * 0.026));
  const fontSize = Math.max(12, Math.min(20, Math.round(minDim * 0.02)));

  ctx.save();
  ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'right';

  const label = isRecording
    ? `REC ${formatTimecode(elapsedSeconds)}`
    : `LIVE ${formatTimecode(elapsedSeconds)}`;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, width - padX, padY);

  if (isRecording && Math.floor(tickMs / 650) % 2 === 0) {
    const textWidth = ctx.measureText(label).width;
    const squareSize = Math.max(6, Math.round(fontSize * 0.45));
    ctx.fillRect(
      width - padX - textWidth - squareSize - 8,
      padY + Math.round((fontSize - squareSize) / 2),
      squareSize,
      squareSize
    );
  }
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

  // Outer dashed calibration ring
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Counter-rotating inner precision ring
  ctx.save();
  ctx.rotate(-angle * 1.3);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([36, 18, 6, 18]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Hexagonal cyber shield frame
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

  // Inner sharp geometric cyber eye / lock aperture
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

  // Central slash / encrypted core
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
  // Precision retro grid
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

  // Concentric broadcast calibration circles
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

  // Classic grayscale calibration strip along bottom margin
  const barCount = 8;
  const stripW = Math.min(width * 0.55, 420);
  const barW = stripW / barCount;
  const barH = 12;
  const startX = (width - stripW) / 2;
  const barY = height - 48;
  for (let i = 0; i < barCount; i++) {
    const shade = Math.round((i / (barCount - 1)) * 255);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(startX + i * barW, barY, barW, barH);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(startX, barY, stripW, barH);

  // Moving horizontal sync sweep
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
    // Leave central zone clear for ultra-legible shield headline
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
  const baseY = height * 0.82;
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

  // Pure obsidian black studio background
  ctx.fillStyle = '#040404';
  ctx.fillRect(0, 0, width, height);

  // Subtle retro CRT horizontal scanlines ONLY on the shield screen (never over live apps)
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

  // Outer broadcast corner brackets
  ctx.save();
  const bracketPad = Math.max(18, Math.round(minDim * 0.032));
  const bracketLen = Math.max(20, Math.round(minDim * 0.045));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;

  // Bottom-left & bottom-right brackets (top-left reserved for CYBER.MK)
  ctx.beginPath();
  ctx.moveTo(bracketPad, height - bracketPad - bracketLen);
  ctx.lineTo(bracketPad, height - bracketPad);
  ctx.lineTo(bracketPad + bracketLen, height - bracketPad);
  ctx.moveTo(width - bracketPad - bracketLen, height - bracketPad);
  ctx.lineTo(width - bracketPad, height - bracketPad);
  ctx.lineTo(width - bracketPad, height - bracketPad - bracketLen);
  ctx.stroke();
  ctx.restore();

  // Central geometric vector emblem
  const emblemR = Math.max(46, Math.min(115, minDim * 0.13));
  const emblemY = height * 0.36;
  drawCyberCrestEmblem(ctx, width / 2, emblemY, emblemR, tickMs);

  // Bold architectural broadcast typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const brandSize = Math.max(14, Math.min(22, Math.round(minDim * 0.024)));
  ctx.font = `700 ${brandSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText('CYBER.MK · BOUCLIER DE DIFFUSION', width / 2, emblemY + emblemR * 1.48);

  const headSize = Math.max(22, Math.min(54, Math.round(width * 0.044)));
  ctx.font = `900 ${headSize}px "Archivo", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(shieldHeadline.toUpperCase(), width / 2, emblemY + emblemR * 1.95, width * 0.86);

  const subSize = Math.max(12, Math.min(20, Math.round(width * 0.019)));
  ctx.font = `700 ${subSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText(shieldSubline, width / 2, emblemY + emblemR * 2.38, width * 0.84);

  if (shieldReason) {
    const reasonSize = Math.max(11, Math.min(15, Math.round(width * 0.015)));
    ctx.font = `400 ${reasonSize}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fillText(shieldReason, width / 2, emblemY + emblemR * 2.75, width * 0.8);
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText('CHAÎNE EN VEILLE · PRÊT POUR PARTAGE D\'ÉCRAN', width / 2, height * 0.53, width * 0.85);

  const hintSize = Math.max(11, Math.min(14, Math.round(minDim * 0.019)));
  ctx.font = `400 ${hintSize}px "Space Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillText(
    'CHOISISSEZ VOS APPLICATIONS AUTORISÉES PUIS LANCEZ LE DIRECT',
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
    isLive,
    isRecording,
    isShieldActive,
    showRecCorner,
    elapsedSeconds,
    tickMs,
    transitionAlpha,
  } = options;

  if (!isLive) {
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
    // Draw live screen capture completely unobstructed across the full frame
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

    ctx.drawImage(video, drawX, drawY, drawW, drawH);
  } else {
    drawHackingShieldScreen(ctx, {
      ...options,
      shieldReason: 'INITIALISATION DU SIGNAL VIDÉO...',
    });
  }

  // Brief retro broadcast horizontal sync flash on shield toggle transitions
  if (transitionAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, transitionAlpha * 0.45)})`;
    const bandY = ((tickMs * 1.7) % height);
    ctx.fillRect(0, bandY, width, Math.max(8, height * 0.04));
    ctx.restore();
  }

  // Always draw CYBER.MK strictly in top-left corner in crisp bold white
  drawChannelCornerLogo(ctx, width, height);

  if (showRecCorner) {
    drawRecCorner(ctx, width, height, elapsedSeconds, isRecording, tickMs);
  }
}
