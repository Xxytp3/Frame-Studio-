import type { FontKey } from '../../types/template';

/** System font stacks. No web fonts are loaded, so the app stays fully offline. */
export const FONT_STACKS: Record<FontKey, string> = {
  sans: '"Inter", "Helvetica Neue", "Roboto", system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
  serif: '"Playfair Display", Georgia, "Noto Serif", "Times New Roman", serif',
  mono: '"JetBrains Mono", "Roboto Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
  condensed: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Impact, sans-serif',
};

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Rounded rectangle path with a manual fallback when ctx.roundRect is missing. */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = clamp(radius, 0, Math.min(Math.abs(w), Math.abs(h)) / 2);
  ctx.beginPath();
  if (r <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  const anyCtx = ctx as CanvasRenderingContext2D & {
    roundRect?: (x: number, y: number, w: number, h: number, radii: number) => void;
  };
  if (typeof anyCtx.roundRect === 'function') {
    anyCtx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, lineWidth);
  ctx.stroke();
  ctx.restore();
}

export function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Convert a hex or rgb()/rgba() color to rgba() with the given alpha. */
export function withAlpha(color: string, alpha: number): string {
  const a = clamp(alpha, 0, 1);
  const rgb = hexToRgb(color);
  if (rgb) return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
  const m = color.trim().match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const parts = m[1].split(',').map((s) => s.trim());
    if (parts.length >= 3) return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${a})`;
  }
  return color;
}

export function isLightColor(color: string): boolean {
  const rgb = hexToRgb(color);
  if (rgb) return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 150;
  const m = color.trim().match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const p = m[1].split(',').map((s) => parseFloat(s));
    if (p.length >= 3) return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2] > 150;
  }
  return false;
}

export function isTransparent(color?: string): boolean {
  if (!color) return true;
  const c = color.trim().toLowerCase();
  return c === '' || c === 'transparent' || c === 'none';
}

export function setFont(
  ctx: CanvasRenderingContext2D,
  px: number,
  weight: number | string,
  font: FontKey,
): void {
  ctx.font = `${weight} ${Math.max(1, px)}px ${FONT_STACKS[font] ?? FONT_STACKS.sans}`;
}

/** Canvas letterSpacing is supported in modern Chromium WebViews; ignore when unavailable. */
export function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number): void {
  const anyCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in anyCtx) anyCtx.letterSpacing = `${Math.max(0, px)}px`;
}

/** Cut text with an ellipsis so it fits the given width. Font and letter spacing must be set. */
export function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (maxWidth <= 0) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  if (ctx.measureText(ellipsis).width > maxWidth) return '';
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(text.slice(0, mid).trimEnd() + ellipsis).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo).trimEnd() + ellipsis;
}

/** Greedy word wrap into lines that fit maxWidth. Font must be set before calling. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || current === '') {
      current = next;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.length > 0) {
    // Make sure the last line fits; truncate when words remain or the line is too wide.
    const joined = lines.join(' ');
    const lastIndex = lines.length - 1;
    const allFit = joined.replace(/\s+/g, ' ').trim().length >= text.replace(/\s+/g, ' ').trim().length;
    if (!allFit) {
      lines[lastIndex] = truncateText(ctx, `${lines[lastIndex]} …`, maxWidth);
    } else {
      lines[lastIndex] = truncateText(ctx, lines[lastIndex], maxWidth);
    }
  }
  return lines;
}

type AnyImage = CanvasImageSource & {
  naturalWidth?: number;
  naturalHeight?: number;
  width?: number | SVGAnimatedLength;
  height?: number | SVGAnimatedLength;
};

function imageSize(img: CanvasImageSource): { w: number; h: number } {
  const anyImg = img as AnyImage;
  const w = Number(anyImg.naturalWidth || anyImg.width || 1);
  const h = Number(anyImg.naturalHeight || anyImg.height || 1);
  return { w: w > 0 ? w : 1, h: h > 0 ? h : 1 };
}

/** Draw the image with object-fit: cover inside the rect. */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const { w: iw, h: ih } = imageSize(img);
  const scale = Math.max(w / iw, h / ih);
  const sw = Math.min(iw, w / scale);
  const sh = Math.min(ih, h / scale);
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  if (sw <= 0 || sh <= 0 || w <= 0 || h <= 0) return;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Draw the image with object-fit: cover clipped to a rounded rect. */
export function drawCoverRounded(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  drawCover(ctx, img, x, y, w, h);
  ctx.restore();
}

/** Draw the image with object-fit: cover blurred across the whole canvas, overscanned to hide edges. */
export function drawBlurredBackdrop(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  W: number,
  H: number,
  blurPx: number,
): void {
  ctx.save();
  const over = blurPx * 2.4 + W * 0.01;
  const filterCtx = ctx as CanvasRenderingContext2D & { filter?: string };
  if (typeof filterCtx.filter === 'string') {
    filterCtx.filter = `blur(${Math.max(0, blurPx)}px)`;
  }
  drawCover(ctx, img, -over, -over, W + over * 2, H + over * 2);
  if (typeof filterCtx.filter === 'string') filterCtx.filter = 'none';
  ctx.restore();
}

export function drawHairline(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string,
  width: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y + width / 2);
  ctx.lineTo(x2, y + width / 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, width);
  ctx.stroke();
  ctx.restore();
}
