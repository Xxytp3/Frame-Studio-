import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { ExportFormat, ExportTarget } from './storage';

export const EXPORT_TARGETS: { value: ExportTarget; label: string; detail: string }[] = [
  { value: '2k', label: '2K', detail: '2048 px long side' },
  { value: '4k', label: '4K', detail: '4096 px long side' },
  { value: '4:5', label: '4:5 Social', detail: '1080 × 1350' },
];

export function targetLabel(target: ExportTarget): string {
  return EXPORT_TARGETS.find((t) => t.value === target)?.label ?? target;
}

/**
 * Pixel size for an export.
 * '4:5' always produces the 1080x1350 social canvas; 2K and 4K keep the frame aspect.
 */
export function exportDimensions(target: ExportTarget, aspect: number): { w: number; h: number } {
  if (target === '4:5') return { w: 1080, h: 1350 };
  const long = target === '4k' ? 4096 : 2048;
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  if (safeAspect >= 1) return { w: long, h: Math.max(1, Math.round(long / safeAspect)) };
  return { w: Math.max(1, Math.round(long * safeAspect)), h: long };
}

function safeFileName(name: string): string {
  return name.replace(/[^a-z0-9-_]+/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'frame';
}

export interface ExportCanvasOptions {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  format: ExportFormat;
  /** File name without extension. */
  name: string;
}

/** Render a canvas at full resolution and save it (web download) or share it (Android). */
export async function exportCanvas(opts: ExportCanvasOptions): Promise<string> {
  const { width, height, draw, format } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available.');

  draw(ctx);

  const ext = format === 'png' ? 'png' : 'jpg';
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'png' ? undefined : 0.93;
  const filename = `${safeFileName(opts.name)}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    const dataUrl = canvas.toDataURL(mime, quality);
    const base64 = dataUrl.split(',')[1] ?? '';
    const written = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: 'Frame Studio',
      text: 'Made with Frame Studio',
      url: written.uri,
      files: [written.uri],
      dialogTitle: 'Share your frame',
    });
    return `Exported ${filename} (${width}×${height})`;
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  if (!blob) throw new Error('The image could not be encoded.');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return `Saved ${filename} (${width}×${height})`;
}

/** Save arbitrary binary data to the device (download on web, share sheet on Android). */
export async function saveBlob(blob: Blob, filename: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('The file could not be read.'));
      reader.readAsDataURL(blob);
    });
    const base64 = dataUrl.split(',')[1] ?? '';
    const written = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: 'Frame Studio',
      text: filename,
      url: written.uri,
      files: [written.uri],
      dialogTitle: 'Share file',
    });
    return `Exported ${filename}`;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return `Saved ${filename}`;
}

export { safeFileName };
