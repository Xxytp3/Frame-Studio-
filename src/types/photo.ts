import type { ExifFieldKey } from './template';

/** Normalized EXIF values. Empty string means "not available". */
export type ExifInfo = Record<ExifFieldKey, string>;

/** Per-field text overrides typed by the user. An empty value falls back to the photo EXIF. */
export type ExifOverrides = Partial<Record<ExifFieldKey, string>>;

export interface PhotoAsset {
  id: string;
  name: string;
  /** Data URL (kept in memory only; never uploaded). */
  dataUrl: string;
  width: number;
  height: number;
  exif: ExifInfo;
  /** Five dominant colors extracted with ColorThief (hex). */
  palette: string[];
}

export const EMPTY_EXIF: ExifInfo = {
  camera: '',
  lens: '',
  focal: '',
  aperture: '',
  shutter: '',
  iso: '',
  date: '',
  location: '',
};

export const FALLBACK_PALETTE = ['#1B2440', '#F0A35E', '#C96A3B', '#6E4A3A', '#E9D8B8'];
