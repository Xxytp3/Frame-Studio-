import type { ExifInfo, PhotoAsset } from '../types/photo';
import { FALLBACK_PALETTE } from '../types/photo';
import { extractPalette, normalizePalette } from './palette';

export const SAMPLE_EXIF: ExifInfo = {
  camera: 'SONY ILCE-7M4',
  lens: 'FE 35mm F1.4 GM',
  focal: '35mm',
  aperture: 'f/1.8',
  shutter: '1/250s',
  iso: 'ISO 100',
  date: '2026.11.02',
  location: 'Osaka, Japan',
};

const SAMPLE_PALETTE = ['#1B2440', '#F0A35E', '#C96A3B', '#6E4A3A', '#E9D8B8'];

let cachedSample: PhotoAsset | null = null;

/** Deterministic PRNG so the generated sample photo looks the same on each launch. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  baseY: number,
  amp: number,
  color: string,
  seed: number,
  freq: number,
): void {
  const rand = mulberry32(seed);
  const phase = rand() * 10;
  const phase2 = rand() * 10;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) {
    const t = x / W;
    const y =
      baseY +
      Math.sin(t * Math.PI * freq + phase) * amp +
      Math.sin(t * Math.PI * freq * 2.7 + phase2) * amp * 0.35 +
      Math.sin(t * Math.PI * freq * 7.3 + phase * 2) * amp * 0.08;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/**
 * Build a local placeholder landscape ("dusk over Osaka bay") on a canvas.
 * It needs no network and no bundled binary, and gives Colorwalk real colors to sample.
 */
export async function createSamplePhoto(): Promise<PhotoAsset> {
  if (cachedSample) return cachedSample;

  const W = 1600;
  const H = 1067;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available.');

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, '#141B36');
  sky.addColorStop(0.38, '#3B3A63');
  sky.addColorStop(0.66, '#B9643F');
  sky.addColorStop(0.88, '#F0A35E');
  sky.addColorStop(1, '#F6D2A0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun
  const sunX = W * 0.66;
  const sunY = H * 0.55;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, W * 0.42);
  glow.addColorStop(0, 'rgba(255, 236, 190, 0.95)');
  glow.addColorStop(0.12, 'rgba(255, 196, 120, 0.75)');
  glow.addColorStop(0.4, 'rgba(240, 140, 80, 0.24)');
  glow.addColorStop(1, 'rgba(240, 140, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.beginPath();
  ctx.arc(sunX, sunY, W * 0.052, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE7B8';
  ctx.fill();

  // Soft clouds
  const rand = mulberry32(7);
  for (let i = 0; i < 9; i++) {
    const cx = rand() * W;
    const cy = H * (0.12 + rand() * 0.32);
    const cw = W * (0.14 + rand() * 0.22);
    const ch = H * (0.012 + rand() * 0.016);
    const g = ctx.createLinearGradient(cx - cw, 0, cx + cw, 0);
    g.addColorStop(0, 'rgba(255, 200, 160, 0)');
    g.addColorStop(0.5, `rgba(255, 205, 170, ${0.1 + rand() * 0.12})`);
    g.addColorStop(1, 'rgba(255, 200, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered mountain / skyline ridges
  const horizon = H * 0.66;
  drawRidge(ctx, W, H, horizon - H * 0.035, H * 0.075, '#4B3350', 11, 2.2);
  drawRidge(ctx, W, H, horizon - H * 0.01, H * 0.06, '#33263F', 23, 3.1);
  drawRidge(ctx, W, H, horizon + H * 0.02, H * 0.035, '#241C30', 37, 4.3);

  // Water
  const waterTop = H * 0.7;
  const water = ctx.createLinearGradient(0, waterTop, 0, H);
  water.addColorStop(0, '#2A2340');
  water.addColorStop(0.35, '#1D1F3A');
  water.addColorStop(1, '#0E1226');
  ctx.fillStyle = water;
  ctx.fillRect(0, waterTop, W, H - waterTop);

  // Sun reflection
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = waterTop + t * (H - waterTop);
    const spread = W * (0.02 + t * 0.13);
    const alpha = (1 - t) * 0.55;
    const w = spread * (0.35 + rand() * 0.4);
    ctx.fillStyle = `rgba(255, 190, 120, ${alpha * (0.35 + rand() * 0.65)})`;
    ctx.beginPath();
    ctx.ellipse(sunX + (rand() - 0.5) * spread, y, w, H * 0.005, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant lights on the shoreline
  for (let i = 0; i < 24; i++) {
    const x = W * (0.04 + rand() * 0.42);
    const y = waterTop + H * (0.01 + rand() * 0.055);
    ctx.fillStyle = `rgba(255, 210, 140, ${0.35 + rand() * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Film grain
  const grain = mulberry32(99);
  for (let i = 0; i < 9000; i++) {
    const x = grain() * W;
    const y = grain() * H;
    const a = grain() * 0.07;
    ctx.fillStyle = grain() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Vignette
  const vignette = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, W * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(5,5,12,0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const extracted = extractPalette(canvas, 5);
  const palette = normalizePalette(extracted.length ? extracted : SAMPLE_PALETTE);

  cachedSample = {
    id: 'sample-dusk',
    name: 'sample-dusk.jpg',
    dataUrl,
    width: W,
    height: H,
    exif: { ...SAMPLE_EXIF },
    palette: palette.every((c) => FALLBACK_PALETTE.includes(c)) ? SAMPLE_PALETTE : palette,
  };
  return cachedSample;
}
