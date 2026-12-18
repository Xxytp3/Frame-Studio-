import ColorThief from 'colorthief';
import { FALLBACK_PALETTE } from '../types/photo';

type RGB = [number, number, number];

function rgbToHex([r, g, b]: RGB): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** Normalize 5 colors: pad by cycling when the photo has fewer distinct colors. */
export function normalizePalette(colors: string[]): string[] {
  const list = colors.filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 5);
  if (list.length === 0) return [...FALLBACK_PALETTE];
  while (list.length < 5) {
    const add = list[list.length % Math.max(1, list.length)];
    list.push(add === list[list.length - 1] ? list[(list.length + 1) % list.length] : add);
  }
  return list.slice(0, 5);
}

/** Extract up to five dominant colors from a loaded image with ColorThief. Never throws. */
export function extractPalette(img: HTMLImageElement | HTMLCanvasElement, count = 5): string[] {
  try {
    const Thief = (ColorThief as unknown as { default?: typeof ColorThief }).default ?? ColorThief;
    const thief = new Thief();
    const raw = thief.getPalette(img as HTMLImageElement, count) as RGB[];
    if (!Array.isArray(raw) || raw.length === 0) return [...FALLBACK_PALETTE];
    return normalizePalette(raw.map(rgbToHex));
  } catch {
    return [...FALLBACK_PALETTE];
  }
}
