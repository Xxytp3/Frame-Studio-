import type { CollageOptions } from '../../types/collage';
import { COLLAGE_GRIDS } from '../../types/collage';
import type { ExifInfo } from '../../types/photo';
import { ASPECT_RATIOS } from '../../types/template';
import {
  clamp,
  drawCoverRounded,
  drawHairline,
  fillRoundRect,
  isLightColor,
  roundRectPath,
  setFont,
  setLetterSpacing,
  strokeRoundRect,
  truncateText,
} from './utils';

export interface CollageRenderInput {
  width: number;
  height: number;
  options: CollageOptions;
  /** One image per slot; null renders a placeholder cell. */
  images: (CanvasImageSource | null)[];
  exif: ExifInfo;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Width / height of the collage for the selected aspect. */
export function collageAspect(options: CollageOptions): number {
  const ar = options.aspect;
  if (ar === 'original') return 0.8;
  return ASPECT_RATIOS[ar] ?? 0.8;
}

function drawPlaceholder(
  ctx: CanvasRenderingContext2D,
  W: number,
  rect: Rect,
  radius: number,
  lightBg: boolean,
): void {
  const tint = lightBg ? 'rgba(0, 0, 0, 0.045)' : 'rgba(255, 255, 255, 0.05)';
  const stroke = lightBg ? 'rgba(0, 0, 0, 0.24)' : 'rgba(255, 255, 255, 0.24)';
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, tint);

  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.setLineDash([W * 0.012, W * 0.01]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1, W * 0.002);
  ctx.stroke();
  ctx.restore();

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const plus = Math.min(rect.w, rect.h) * 0.11;
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, W * 0.0035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - plus, cy);
  ctx.lineTo(cx + plus, cy);
  ctx.moveTo(cx, cy - plus);
  ctx.lineTo(cx, cy + plus);
  ctx.stroke();
  ctx.restore();
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  W: number,
  rect: Rect,
  image: CanvasImageSource | null,
  radius: number,
  lightBg: boolean,
): void {
  const r = Math.min(radius, Math.min(rect.w, rect.h) / 2);
  if (image) {
    drawCoverRounded(ctx, image, rect.x, rect.y, rect.w, rect.h, r);
  } else {
    drawPlaceholder(ctx, W, rect, r, lightBg);
  }
}

function drawFilmStrip(
  ctx: CanvasRenderingContext2D,
  W: number,
  area: Rect,
  images: (CanvasImageSource | null)[],
  o: CollageOptions,
  radius: number,
): void {
  const stripRadius = Math.min(radius * 0.8 + W * 0.006, area.h * 0.12);
  fillRoundRect(ctx, area.x, area.y, area.w, area.h, stripRadius, '#161619');
  strokeRoundRect(ctx, area.x, area.y, area.w, area.h, stripRadius, 'rgba(255, 255, 255, 0.08)', Math.max(1, W * 0.0012));

  // Sprocket holes cut through the film base (drawn with the frame background color)
  const bandH = area.h * 0.135;
  const holesCount = 14;
  const innerX = area.x + area.w * 0.022;
  const innerW = area.w * 0.956;
  const pitch = innerW / holesCount;
  const holeW = pitch * 0.56;
  const holeH = bandH * 0.46;
  const holeR = holeH * 0.26;
  const topCy = area.y + bandH * 0.5;
  const bottomCy = area.y + area.h - bandH * 0.5;
  ctx.save();
  for (let i = 0; i < holesCount; i++) {
    const hx = innerX + pitch * i + (pitch - holeW) / 2;
    fillRoundRect(ctx, hx, topCy - holeH / 2, holeW, holeH, holeR, o.background);
    fillRoundRect(ctx, hx, bottomCy - holeH / 2, holeW, holeH, holeR, o.background);
  }
  ctx.restore();

  // Edge markings sit in the gap between the sprocket bands and the frames
  const bandGap = area.h * 0.05;
  const markPx = Math.min(W * 0.0145, bandGap * 0.62);
  ctx.save();
  setFont(ctx, markPx, 600, 'mono');
  setLetterSpacing(ctx, markPx * 0.22);
  ctx.fillStyle = 'rgba(245, 165, 36, 0.9)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('FRAME STUDIO 400', innerX, area.y + bandH + bandGap * 0.48);
  ctx.textAlign = 'right';
  ctx.fillText('35MM · 36 EXP', innerX + innerW, area.y + area.h - bandH - bandGap * 0.48);
  ctx.restore();

  // Four portrait frames inside the strip
  const count = 4;
  const framesX = area.x + area.w * 0.032;
  const framesW = area.w - area.w * 0.064;
  const framesY = area.y + bandH + bandGap;
  const framesH = area.h - bandH * 2 - bandGap * 2;
  const frameGap = area.w * 0.014;

  let cellH = framesH;
  let cellW = cellH * 0.8;
  if (cellW * count + frameGap * (count - 1) > framesW) {
    cellW = (framesW - frameGap * (count - 1)) / count;
    cellH = Math.min(framesH, cellW / 0.8);
  }
  const rowW = cellW * count + frameGap * (count - 1);
  const startX = framesX + (framesW - rowW) / 2;
  const cellY = framesY + (framesH - cellH) / 2;
  const cellRadius = Math.min(radius * 0.45, cellW * 0.06);

  for (let i = 0; i < count; i++) {
    const rect: Rect = { x: startX + i * (cellW + frameGap), y: cellY, w: cellW, h: cellH };
    const img = images[i] ?? null;
    if (img) {
      drawCoverRounded(ctx, img, rect.x, rect.y, rect.w, rect.h, cellRadius);
    } else {
      // Film cells are always dark, even on a light page background.
      drawPlaceholder(ctx, W, rect, cellRadius, false);
    }
  }
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  W: number,
  rect: Rect,
  o: CollageOptions,
  exif: ExifInfo,
  lightBg: boolean,
): void {
  const fg = lightBg ? '#141417' : '#F5F5F7';
  const muted = lightBg ? 'rgba(20, 20, 23, 0.62)' : 'rgba(245, 245, 247, 0.62)';
  const hairline = lightBg ? 'rgba(20, 20, 23, 0.16)' : 'rgba(245, 245, 247, 0.18)';
  const upper = (s: string) => s.toUpperCase();

  const autoTitle = [exif.camera, exif.lens].filter(Boolean).join(' · ');
  const primaryRaw = o.footerTitle.trim() || autoTitle || 'Frame Studio';
  const autoSub = [exif.focal, exif.aperture, exif.shutter, exif.iso, exif.date, exif.location]
    .filter(Boolean)
    .join(' · ');
  const secondaryRaw = o.footerSubtitle.trim() || autoSub;

  ctx.save();
  if (o.showDivider) {
    drawHairline(ctx, rect.x, rect.y, rect.x + rect.w, hairline, Math.max(1, W * 0.0012));
  }

  const primaryPx = Math.max(W * 0.028, rect.h * 0.3);
  const secPx = Math.max(W * 0.0175, primaryPx * 0.6);
  const primaryH = primaryPx * 1.16;
  const secH = secPx * 1.18;
  const gap = primaryPx * 0.32;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  setFont(ctx, secPx, 500, 'sans');
  setLetterSpacing(ctx, secPx * 0.08);
  const secondary = secondaryRaw ? truncateText(ctx, upper(secondaryRaw), rect.w) : '';

  const total = primaryH + (secondary ? gap + secH : 0);
  const top = rect.y + (rect.h - total) / 2;

  // Amber marker + title
  const dotR = primaryPx * 0.17;
  const dotX = rect.x + dotR;
  const dotY = top + primaryH / 2;
  ctx.beginPath();
  ctx.arc(dotX, dotY, dotR, 0, Math.PI * 2);
  ctx.fillStyle = '#F5A524';
  ctx.fill();

  const textX = rect.x + dotR * 2 + primaryPx * 0.42;
  const maxW = rect.w - (textX - rect.x);
  setFont(ctx, primaryPx, 600, 'sans');
  setLetterSpacing(ctx, primaryPx * 0.01);
  ctx.fillStyle = fg;
  ctx.fillText(truncateText(ctx, primaryRaw, maxW), textX, top + primaryH / 2);

  if (secondary) {
    setFont(ctx, secPx, 500, 'sans');
    setLetterSpacing(ctx, secPx * 0.08);
    ctx.fillStyle = muted;
    ctx.fillText(secondary, textX, top + primaryH + gap + secH / 2);
  }
  ctx.restore();
}

export function renderCollage(ctx: CanvasRenderingContext2D, input: CollageRenderInput): void {
  const { width: W, height: H, options: o, images, exif } = input;
  if (W <= 0 || H <= 0) return;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = o.background;
  ctx.fillRect(0, 0, W, H);

  const lightBg = isLightColor(o.background);
  const p = clamp(o.outerPadding, 0, 0.15) * W;
  const gap = clamp(o.innerGap, 0, 0.08) * W;
  const radius = clamp(o.cornerRadius, 0, 0.1) * W;

  const footerH = o.footerEnabled ? 0.1 * W : 0;
  const footerGap = o.footerEnabled ? Math.max(p * 0.5, gap) : 0;

  const area: Rect = {
    x: p,
    y: p,
    w: W - p * 2,
    h: Math.max(1, H - p * 2 - footerH - footerGap),
  };

  const grid = COLLAGE_GRIDS[o.grid];
  if (grid.film) {
    drawFilmStrip(ctx, W, area, images, o, radius);
  } else {
    const cellW = (area.w - gap * (grid.cols - 1)) / grid.cols;
    const cellH = (area.h - gap * (grid.rows - 1)) / grid.rows;
    grid.cells.forEach(([c, r, cs, rs], i) => {
      const rect: Rect = {
        x: area.x + c * (cellW + gap),
        y: area.y + r * (cellH + gap),
        w: cellW * cs + gap * (cs - 1),
        h: cellH * rs + gap * (rs - 1),
      };
      drawCell(ctx, W, rect, images[i] ?? null, radius, lightBg);
    });
  }

  if (o.footerEnabled) {
    const footerRect: Rect = {
      x: p,
      y: H - p - footerH + (o.showDivider ? footerH * 0.12 : 0),
      w: W - p * 2,
      h: footerH - (o.showDivider ? footerH * 0.12 : 0),
    };
    drawFooter(ctx, W, footerRect, o, exif, lightBg);
  }

  ctx.restore();
}
