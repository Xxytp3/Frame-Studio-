import exifr from 'exifr';
import type { ExifInfo, ExifOverrides } from '../types/photo';
import { EMPTY_EXIF } from '../types/photo';
import type { ExifFieldKey } from '../types/template';

const FIELD_KEYS: ExifFieldKey[] = ['camera', 'lens', 'focal', 'aperture', 'shutter', 'iso', 'date', 'location'];

/** Raw EXIF record as returned by exifr (all fields optional). */
type RawExif = Record<string, unknown>;

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function formatNumber(n: number, digits = 1): string {
  return Number(n.toFixed(digits)).toString();
}

function formatShutter(seconds: number): string {
  if (seconds <= 0) return '';
  if (seconds >= 1) return `${formatNumber(seconds, 1)}s`;
  return `1/${Math.round(1 / seconds)}s`;
}

function formatDate(v: unknown): string {
  let d: Date | null = null;
  if (v instanceof Date) d = v;
  else if (typeof v === 'string') {
    const parsed = new Date(v.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3'));
    if (!Number.isNaN(parsed.getTime())) d = parsed;
  }
  if (!d) return str(v);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

function formatLocation(lat: number | null, lon: number | null): string {
  if (lat === null || lon === null) return '';
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns} ${Math.abs(lon).toFixed(2)}°${ew}`;
}

function formatCamera(make: string, model: string): string {
  const mk = make.trim();
  const md = model.trim();
  if (!mk && !md) return '';
  if (!mk) return md;
  if (!md) return mk;
  const firstWord = mk.split(/\s+/)[0].toLowerCase();
  return md.toLowerCase().startsWith(firstWord) ? md : `${mk} ${md}`;
}

/** Normalize a raw exifr record into the Frame Studio display format. */
export function normalizeExif(raw: RawExif): ExifInfo {
  const make = str(raw.Make);
  const model = str(raw.Model);
  const lens = str(raw.LensModel) || str(raw.Lens) || str(raw.LensMake);

  const focalNum = num(raw.FocalLength);
  const focal = focalNum !== null ? `${Math.round(focalNum)}mm` : str(raw.FocalLength);

  const fNum = num(raw.FNumber) ?? num(raw.ApertureValue);
  const aperture = fNum !== null ? `f/${formatNumber(fNum, 1)}` : '';

  const exposure = num(raw.ExposureTime);
  const shutter = exposure !== null ? formatShutter(exposure) : '';

  const isoNum = num(raw.ISO) ?? num(raw.ISOSpeedRatings);
  const iso = isoNum !== null ? `ISO ${Math.round(isoNum)}` : '';

  const date = formatDate(raw.DateTimeOriginal ?? raw.CreateDate ?? raw.ModifyDate);
  const location = formatLocation(num(raw.latitude), num(raw.longitude));

  return {
    camera: formatCamera(make, model),
    lens,
    focal,
    aperture,
    shutter,
    iso,
    date,
    location: location || '',
  };
}

/** Read EXIF from a picked file. Returns empty fields when the photo has no metadata. */
export async function readExif(file: File): Promise<ExifInfo> {
  try {
    const raw = (await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      iptc: false,
      xmp: false,
      icc: false,
      jfif: false,
      ihdr: false,
      makerNote: false,
      mergeOutput: true,
    })) as RawExif | undefined;
    if (!raw) return { ...EMPTY_EXIF };
    return normalizeExif(raw);
  } catch {
    return { ...EMPTY_EXIF };
  }
}

/** Merge user overrides (non-empty) on top of base photo EXIF. */
export function resolveExif(base: ExifInfo | undefined, overrides: ExifOverrides): ExifInfo {
  const out: ExifInfo = { ...EMPTY_EXIF };
  for (const key of FIELD_KEYS) {
    const over = (overrides[key] ?? '').trim();
    out[key] = over || base?.[key] || '';
  }
  return out;
}

/** True when the user has at least one active override. */
export function hasOverrides(overrides: ExifOverrides): boolean {
  return FIELD_KEYS.some((k) => (overrides[k] ?? '').trim() !== '');
}

export const EXIF_FIELD_KEYS = FIELD_KEYS;
