import type { ExifInfo } from '../../types/photo';
import type { FrameTemplate } from '../../types/template';
import { ASPECT_RATIOS } from '../../types/template';
import {
  clamp,
  drawBlurredBackdrop,
  drawCoverRounded,
  drawHairline,
  fillRoundRect,
  isLightColor,
  isTransparent,
  roundRectPath,
  setFont,
  setLetterSpacing,
  strokeRoundRect,
  truncateText,
  withAlpha,
} from './utils';

export interface FrameRenderInput {
  /** Output size in pixels. The renderer is resolution independent: every value scales from width. */
  width: number;
  height: number;
  template: FrameTemplate;
  /** Resolved EXIF (photo values + user overrides). Empty strings are skipped. */
  exif: ExifInfo;
  image: CanvasImageSource | null;
  logoImage?: CanvasImageSource | null;
}

/** Width / height of the frame for a template and a photo. */
export function frameAspect(template: FrameTemplate, photoAspect: number): number {
  const ar = template.layout.aspectRatio;
  if (ar === 'original') return photoAspect > 0 && Number.isFinite(photoAspect) ? photoAspect : 1.5;
  return ASPECT_RATIOS[ar] ?? 1.5;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ExifLines {
  primary: string;
  tagItems: string[];
}

function formatTag(
  tag: { key: keyof ExifInfo; label?: string },
  exif: ExifInfo,
): string | null {
  const value = (exif[tag.key] ?? '').trim();
  if (!value) return null;
  const label = (tag.label ?? '').trim();
  return label ? `${label} ${value}` : value;
}

function buildExifLines(t: FrameTemplate, exif: ExifInfo): ExifLines {
  const enabled = t.exifBar.tags.filter((tag) => tag.enabled);
  const items: { key: keyof ExifInfo; text: string }[] = [];
  for (const tag of enabled) {
    const text = formatTag(tag, exif);
    if (text) items.push({ key: tag.key, text });
  }

  const title = t.exifBar.showTitle ? t.exifBar.title.trim() : '';
  if (title) {
    return { primary: title, tagItems: items.map((i) => i.text) };
  }

  const camera = items.find((i) => i.key === 'camera');
  if (camera) {
    return { primary: camera.text, tagItems: items.filter((i) => i !== camera).map((i) => i.text) };
  }
  if (items.length > 0) {
    return { primary: items[0].text, tagItems: items.slice(1).map((i) => i.text) };
  }
  return { primary: t.name, tagItems: [] };
}

function headerText(t: FrameTemplate, exif: ExifInfo): string {
  return t.header.text
    .replace(/\{title\}/gi, t.exifBar.title || t.name)
    .replace(/\{camera\}/gi, exif.camera || '')
    .replace(/\{lens\}/gi, exif.lens || '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ------------------------------------------------------------------ */
/* Backdrop                                                            */
/* ------------------------------------------------------------------ */

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: FrameTemplate,
  image: CanvasImageSource | null,
): void {
  const b = t.backdrop;
  ctx.save();

  if (b.mode === 'blur' || b.mode === 'glass') {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, 0, W, H);
    if (image) {
      const strength = clamp(b.blurAmount, 0, 100) / 100;
      const blurPx = b.mode === 'glass' ? strength * 0.055 * W + 0.004 * W : strength * 0.07 * W;
      drawBlurredBackdrop(ctx, image, W, H, blurPx);
    }
    if (b.mode === 'glass') {
      ctx.fillStyle = withAlpha(b.color, 0.34);
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = `rgba(0, 0, 0, ${clamp(b.dim, 0, 0.85)})`;
    ctx.fillRect(0, 0, W, H);
  } else if (b.mode === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, b.color);
    g.addColorStop(1, b.colorSecondary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

function drawSwatchBand(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  bandH: number,
  t: FrameTemplate,
): void {
  const colors = t.backdrop.swatches;
  const count = 5;
  const segW = W / count;
  const y = H - bandH;
  ctx.save();
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i] ?? t.backdrop.color;
    // Small overlap avoids hairline seams between color segments.
    ctx.fillRect(Math.floor(segW * i), y, Math.ceil(segW) + 1, bandH);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

function drawHeader(
  ctx: CanvasRenderingContext2D,
  W: number,
  rect: Rect,
  t: FrameTemplate,
  text: string,
): void {
  if (!text) return;
  const typo = t.typography;
  ctx.save();
  ctx.textAlign = 'left';

  if (t.header.style === 'masthead') {
    const px = rect.h * 0.92;
    setFont(ctx, px, 800, typo.font);
    setLetterSpacing(ctx, px * clamp(typo.letterSpacing * 0.2, 0, 0.025));
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = t.header.color || typo.textColor;
    const fitted = truncateText(ctx, text, rect.w);
    ctx.fillText(fitted, rect.x, rect.y + rect.h * 0.97);
  } else {
    const px = Math.max(rect.h * 0.6, W * 0.019);
    const label = typo.uppercase ? text.toUpperCase() : text;
    setFont(ctx, px, 600, typo.font);
    setLetterSpacing(ctx, px * clamp(typo.letterSpacing * 1.7, 0, 0.4));
    const midY = rect.y + rect.h / 2;
    const dotR = px * 0.26;
    ctx.beginPath();
    ctx.arc(rect.x + dotR + px * 0.06, midY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = typo.accent;
    ctx.fill();
    const textX = rect.x + dotR * 2 + px * 0.55;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.header.color || typo.mutedColor;
    ctx.fillText(truncateText(ctx, label, rect.w - (textX - rect.x)), textX, midY + px * 0.04);
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Logo                                                                */
/* ------------------------------------------------------------------ */

function drawLogo(
  ctx: CanvasRenderingContext2D,
  W: number,
  photoRect: Rect,
  t: FrameTemplate,
  logoImage: CanvasImageSource | null,
): void {
  const logo = t.logo;
  if (logo.placement === 'none') return;
  const text = logo.text.trim();
  if (!logoImage && !text) return;

  const typo = t.typography;
  const px = clamp(logo.size, 0.008, 0.1) * W;
  const margin = Math.max(W * 0.03, photoRect.w * 0.026);

  let contentW = 0;
  let contentH = px;
  let label = '';
  let badgeExtra = 0;

  if (logoImage) {
    contentH = px * 2;
    const img = logoImage as CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
    const iw = Number(img.naturalWidth || img.width || 1) || 1;
    const ih = Number(img.naturalHeight || img.height || 1) || 1;
    contentW = contentH * (iw / ih);
  } else {
    label = typo.uppercase ? text.toUpperCase() : text;
    ctx.save();
    setFont(ctx, px, 700, typo.font);
    setLetterSpacing(ctx, px * clamp(typo.letterSpacing, 0, 0.3));
    contentW = ctx.measureText(label).width;
    if (logo.badge) {
      badgeExtra = px * 0.62;
      contentW += badgeExtra;
    }
    ctx.restore();
  }

  contentW = Math.min(contentW, photoRect.w - margin * 2);
  let x = photoRect.x + margin;
  if (logo.placement === 'top-right' || logo.placement === 'bottom-right') {
    x = photoRect.x + photoRect.w - margin - contentW;
  } else if (logo.placement === 'bottom-center') {
    x = photoRect.x + (photoRect.w - contentW) / 2;
  }
  const y = logo.placement.startsWith('top') ? photoRect.y + margin : photoRect.y + photoRect.h - margin - contentH;

  ctx.save();
  ctx.globalAlpha = clamp(logo.opacity, 0, 1);
  const light = isLightColor(logo.color);
  if (light) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = W * 0.012;
    ctx.shadowOffsetY = W * 0.002;
  }

  if (logoImage) {
    ctx.drawImage(logoImage, x, y, contentW, contentH);
  } else {
    setFont(ctx, px, 700, typo.font);
    setLetterSpacing(ctx, px * clamp(typo.letterSpacing, 0, 0.3));
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = logo.color;
    const midY = y + contentH / 2;

    if (logo.badge) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = W * 0.008;
      ctx.beginPath();
      ctx.arc(x + px * 0.2, midY, px * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = typo.accent;
      ctx.fill();
      ctx.restore();
    }
    ctx.fillText(truncateText(ctx, label, contentW - badgeExtra), x + badgeExtra, midY + px * 0.04);
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* EXIF bar / card / overlay                                           */
/* ------------------------------------------------------------------ */

function drawExif(
  ctx: CanvasRenderingContext2D,
  W: number,
  t: FrameTemplate,
  exif: ExifInfo,
  photoRect: Rect,
  barRect: Rect,
  photoRadius: number,
): void {
  const bar = t.exifBar;
  if (!bar.enabled || bar.layout === 'none') return;

  const typo = t.typography;
  const upper = (s: string) => (typo.uppercase ? s.toUpperCase() : s);
  const lines = buildExifLines(t, exif);
  const hairline = isLightColor(typo.textColor) ? 'rgba(255, 255, 255, 0.2)' : 'rgba(17, 17, 19, 0.16)';
  const lineW = Math.max(1, W * 0.0011);

  ctx.save();

  /* ---------------- Overlay: frosted card on the photo ---------------- */
  if (bar.layout === 'overlay') {
    const inset = W * 0.03;
    const cardH = Math.min(W * 0.125, photoRect.h * 0.36);
    const cardX = photoRect.x + inset;
    const cardW = photoRect.w - inset * 2;
    const cardY = photoRect.y + photoRect.h - inset - cardH;
    const cardRadius = clamp(Math.min(cardH * 0.2, W * 0.02), W * 0.008, Math.max(W * 0.008, photoRadius * 0.8));

    const cardBg = isTransparent(bar.background) ? 'rgba(11, 11, 13, 0.56)' : bar.background;
    fillRoundRect(ctx, cardX, cardY, cardW, cardH, cardRadius, cardBg);
    strokeRoundRect(ctx, cardX, cardY, cardW, cardH, cardRadius, 'rgba(255, 255, 255, 0.16)', lineW);

    const padX = W * 0.026;
    const maxW = cardW - padX * 2;
    const fg = bar.foreground || typo.textColor;
    const primaryPx = Math.max(cardH * 0.24, W * 0.027);
    const secPx = Math.max(W * 0.0165, primaryPx * 0.56);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    setFont(ctx, primaryPx, 600, typo.font);
    setLetterSpacing(ctx, primaryPx * 0.01);
    const primary = truncateText(ctx, lines.primary, maxW);
    const primaryH = primaryPx * 1.14;

    let secondary = '';
    if (lines.tagItems.length > 0) {
      setFont(ctx, secPx, 500, typo.font);
      setLetterSpacing(ctx, secPx * clamp(typo.letterSpacing, 0, 0.3));
      secondary = truncateText(ctx, upper(lines.tagItems.join(' · ')), maxW);
    }
    const gap = secondary ? primaryPx * 0.32 : 0;
    const secH = secondary ? secPx * 1.15 : 0;
    const total = primaryH + gap + secH;
    const top = cardY + (cardH - total) / 2;

    setFont(ctx, primaryPx, 600, typo.font);
    setLetterSpacing(ctx, primaryPx * 0.01);
    ctx.fillStyle = fg;
    ctx.fillText(primary, cardX + padX, top + primaryH / 2);

    if (secondary) {
      setFont(ctx, secPx, 500, typo.font);
      setLetterSpacing(ctx, secPx * clamp(typo.letterSpacing, 0, 0.3));
      ctx.fillStyle = withAlpha(fg, 0.72);
      ctx.fillText(secondary, cardX + padX, top + primaryH + gap + secH / 2);
    }
    ctx.restore();
    return;
  }

  /* ---------------- Bar: compact footer under the photo ---------------- */
  if (bar.layout === 'bar') {
    if (!isTransparent(bar.background)) {
      fillRoundRect(ctx, barRect.x, barRect.y, barRect.w, barRect.h, W * 0.014, bar.background);
    }
    if (bar.showDivider) {
      drawHairline(ctx, barRect.x, barRect.y, barRect.x + barRect.w, hairline, lineW);
    }

    const primaryPx = Math.max(W * 0.027, barRect.h * 0.3);
    const secPx = Math.max(W * 0.017, primaryPx * 0.62);
    const primaryH = primaryPx * 1.16;
    const secH = secPx * 1.18;
    const gap = primaryPx * 0.34;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    setFont(ctx, primaryPx, 600, typo.font);
    setLetterSpacing(ctx, primaryPx * 0.01);
    const primary = truncateText(ctx, lines.primary, barRect.w);

    let secondary = '';
    if (lines.tagItems.length > 0) {
      setFont(ctx, secPx, 500, typo.font);
      setLetterSpacing(ctx, secPx * clamp(typo.letterSpacing, 0, 0.3));
      secondary = truncateText(ctx, upper(lines.tagItems.join(' · ')), barRect.w);
    }

    const total = primaryH + (secondary ? gap + secH : 0);
    const top = barRect.y + (barRect.h - total) / 2 + (bar.showDivider ? W * 0.004 : 0);

    setFont(ctx, primaryPx, 600, typo.font);
    setLetterSpacing(ctx, primaryPx * 0.01);
    ctx.fillStyle = typo.textColor;
    ctx.fillText(primary, barRect.x, top + primaryH / 2);

    if (secondary) {
      setFont(ctx, secPx, 500, typo.font);
      setLetterSpacing(ctx, secPx * clamp(typo.letterSpacing, 0, 0.3));
      ctx.fillStyle = typo.mutedColor;
      ctx.fillText(secondary, barRect.x, top + primaryH + gap + secH / 2);
    }
    ctx.restore();
    return;
  }

  /* ---------------- Card: tall editorial block under the photo ---------------- */
  if (!isTransparent(bar.background)) {
    fillRoundRect(ctx, barRect.x, barRect.y, barRect.w, barRect.h, W * 0.018, bar.background);
  }

  const titlePx = Math.max(W * 0.04, barRect.h * 0.27);
  const tagPx = Math.max(W * 0.018, titlePx * 0.46);
  const titleH = titlePx * 1.14;
  const dividerGap = bar.showDivider ? W * 0.022 : W * 0.012;
  const tagLineH = tagPx * 1.55;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  setFont(ctx, titlePx, 700, typo.font);
  setLetterSpacing(ctx, titlePx * 0.01);
  const title = truncateText(ctx, lines.primary, barRect.w);

  let tagLines: string[] = [];
  if (lines.tagItems.length > 0) {
    setFont(ctx, tagPx, 500, typo.font);
    setLetterSpacing(ctx, tagPx * clamp(typo.letterSpacing, 0, 0.3));
    const tokens = lines.tagItems.map(upper);
    const sep = ' · ';
    let current = '';
    for (let i = 0; i < tokens.length; i++) {
      const candidate = current ? current + sep + tokens[i] : tokens[i];
      if (!current || ctx.measureText(candidate).width <= barRect.w) {
        current = candidate;
      } else {
        tagLines.push(current);
        current = tokens[i];
        if (tagLines.length === 1) {
          // Put every remaining tag on the second line and let it truncate.
          const rest = tokens.slice(i).join(sep);
          tagLines.push(truncateText(ctx, rest, barRect.w));
          current = '';
          break;
        }
      }
    }
    if (current) tagLines.push(truncateText(ctx, current, barRect.w));
    tagLines = tagLines.slice(0, 2);
  }

  const tagsH = tagLines.length * tagLineH;
  const total = titleH + dividerGap + tagsH;
  const top = barRect.y + Math.max(0, (barRect.h - total) / 2);

  setFont(ctx, titlePx, 700, typo.font);
  setLetterSpacing(ctx, titlePx * 0.01);
  ctx.fillStyle = typo.textColor;
  ctx.fillText(title, barRect.x, top + titleH / 2);

  if (bar.showDivider) {
    drawHairline(ctx, barRect.x, top + titleH + dividerGap * 0.32, barRect.x + barRect.w, hairline, lineW);
  }

  if (tagLines.length > 0) {
    setFont(ctx, tagPx, 500, typo.font);
    setLetterSpacing(ctx, tagPx * clamp(typo.letterSpacing, 0, 0.3));
    ctx.fillStyle = typo.mutedColor;
    tagLines.forEach((line, i) => {
      ctx.fillText(line, barRect.x, top + titleH + dividerGap + i * tagLineH + tagLineH / 2);
    });
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Main render                                                         */
/* ------------------------------------------------------------------ */

export function renderFrame(ctx: CanvasRenderingContext2D, input: FrameRenderInput): void {
  const { width: W, height: H, template: t, exif, image } = input;
  if (W <= 0 || H <= 0) return;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // 1. Backdrop
  drawBackdrop(ctx, W, H, t, image);

  // 2. Geometry (all vertical rhythm scales from the frame width)
  const p = clamp(t.layout.padding, 0, 0.25) * W;
  const swatchOn = t.backdrop.mode === 'swatches';
  const swatchH = swatchOn ? clamp(t.backdrop.swatchHeight, 0.03, 0.3) * W : 0;

  const headerStr = t.header.enabled ? headerText(t, exif) : '';
  const masthead = t.header.style === 'masthead';
  const headerH = headerStr ? (masthead ? 0.155 : 0.045) * W : 0;
  const headerTop = p * 0.55;
  const photoTop = headerStr ? headerTop + headerH + p * 0.62 : p;

  const contentBottom = H - (swatchOn ? swatchH + p * 0.7 : p);

  const barOn = t.exifBar.enabled && t.exifBar.layout !== 'none';
  let barH = 0;
  let barGap = 0;
  if (barOn && t.exifBar.layout === 'bar') {
    barH = 0.095 * W;
    barGap = p * 0.5;
  } else if (barOn && t.exifBar.layout === 'card') {
    barH = 0.148 * W;
    barGap = p * 0.7;
  }

  const barRect: Rect = { x: p, y: contentBottom - barH, w: W - p * 2, h: barH };
  const photoBottom = barOn && t.exifBar.layout !== 'overlay' ? barRect.y - barGap : contentBottom;
  const photoRect: Rect = {
    x: p,
    y: photoTop,
    w: W - p * 2,
    h: Math.max(1, photoBottom - photoTop),
  };
  const photoRadius = clamp(t.layout.cornerRadius, 0, 0.25) * W;
  const radius = Math.min(photoRadius, Math.min(photoRect.w, photoRect.h) / 2);

  // 3. Swatch band
  if (swatchOn) drawSwatchBand(ctx, W, H, swatchH, t);

  // 4. Header
  if (headerStr) {
    drawHeader(ctx, W, { x: p, y: headerTop, w: W - p * 2, h: headerH }, t, headerStr);
  }

  // 5. Photo
  if (image) {
    drawCoverRounded(ctx, image, photoRect.x, photoRect.y, photoRect.w, photoRect.h, radius);
  } else {
    ctx.save();
    roundRectPath(ctx, photoRect.x, photoRect.y, photoRect.w, photoRect.h, radius);
    ctx.fillStyle = isLightColor(t.backdrop.color) ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.restore();
  }

  // 6. Logo (drawn over the photo)
  drawLogo(ctx, W, photoRect, t, input.logoImage ?? null);

  // 7. EXIF
  drawExif(ctx, W, t, exif, photoRect, barRect, radius);

  ctx.restore();
}
