/**
 * Frame Studio parametric template schema.
 * Every visual decision of a single-photo frame is described by a FrameTemplate.
 * The canvas renderer (src/lib/render/frame.ts) is the only consumer of this schema.
 */

export type TemplateCategory = 'Classic EXIF' | 'Camera & Film' | 'Magazine' | 'Colorwalk' | 'Minimalist';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Classic EXIF',
  'Camera & Film',
  'Magazine',
  'Colorwalk',
  'Minimalist',
];

export type AspectRatio = 'original' | '4:5' | '1:1' | '3:2' | '2:3' | '16:9' | '9:16' | '3:4';

/** Width / height for every fixed aspect ratio. */
export const ASPECT_RATIOS: Record<Exclude<AspectRatio, 'original'>, number> = {
  '4:5': 0.8,
  '1:1': 1,
  '3:2': 1.5,
  '2:3': 2 / 3,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
  '3:4': 0.75,
};

export const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: 'original', label: 'Original' },
  { value: '4:5', label: '4:5' },
  { value: '1:1', label: '1:1' },
  { value: '3:2', label: '3:2' },
  { value: '2:3', label: '2:3' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '3:4', label: '3:4' },
];

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export interface FrameLayout {
  aspectRatio: AspectRatio;
  /** Outer margin around the photo, as a fraction of the frame width (0 - 0.25). */
  padding: number;
  /** Corner radius of the photo, as a fraction of the frame width (0 - 0.2). */
  cornerRadius: number;
}

/* ------------------------------------------------------------------ */
/* Backdrop                                                            */
/* ------------------------------------------------------------------ */

export type BackdropMode = 'solid' | 'gradient' | 'blur' | 'glass' | 'swatches';

export interface FrameBackdrop {
  mode: BackdropMode;
  /** Solid fill, gradient start, glass tint, or swatch-card base color. */
  color: string;
  /** Gradient end color (used when mode is 'gradient'). */
  colorSecondary: string;
  /** Blur strength 0 - 100 (used when mode is 'blur' or 'glass'). */
  blurAmount: number;
  /** Darkening overlay on top of the backdrop photo, 0 - 0.8. */
  dim: number;
  /** Exactly five colors for the Colorwalk bar (mode 'swatches'). */
  swatches: string[];
  /** Height of the swatch bar, as a fraction of the frame width (0.03 - 0.3). */
  swatchHeight: number;
}

/* ------------------------------------------------------------------ */
/* Typography                                                          */
/* ------------------------------------------------------------------ */

export type FontKey = 'sans' | 'serif' | 'mono' | 'condensed';

export const FONT_OPTIONS: { value: FontKey; label: string }[] = [
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
  { value: 'condensed', label: 'Condensed' },
];

export interface FrameTypography {
  font: FontKey;
  /** Accent color for dots, rules and highlights. */
  accent: string;
  /** Primary text color (titles, mastheads). */
  textColor: string;
  /** Secondary text color (EXIF tags, labels). */
  mutedColor: string;
  /** Uppercase all secondary labels, tags and logo text. */
  uppercase: boolean;
  /** Letter spacing for secondary text, in em (0 - 0.25). */
  letterSpacing: number;
}

/* ------------------------------------------------------------------ */
/* Logo                                                                */
/* ------------------------------------------------------------------ */

export type LogoPlacement =
  | 'none'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'bottom-center';

export const LOGO_PLACEMENT_OPTIONS: { value: LogoPlacement; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'top-left', label: 'Top L' },
  { value: 'top-right', label: 'Top R' },
  { value: 'bottom-left', label: 'Bottom L' },
  { value: 'bottom-right', label: 'Bottom R' },
  { value: 'bottom-center', label: 'Bottom C' },
];

export interface FrameLogo {
  placement: LogoPlacement;
  /** Brand text, rendered when no image is set. */
  text: string;
  /** Optional uploaded logo image as a data URL. Draws instead of text when present. */
  imageDataUrl: string | null;
  /** Logo text size (or image height), as a fraction of the frame width (0.01 - 0.08). */
  size: number;
  /** 0 - 1 */
  opacity: number;
  color: string;
  /** Draw a small amber dot before the brand text. */
  badge: boolean;
}

/* ------------------------------------------------------------------ */
/* EXIF bar                                                            */
/* ------------------------------------------------------------------ */

export type ExifFieldKey = 'camera' | 'lens' | 'focal' | 'aperture' | 'shutter' | 'iso' | 'date' | 'location';

export const EXIF_FIELDS: { key: ExifFieldKey; label: string; placeholder: string }[] = [
  { key: 'camera', label: 'Camera', placeholder: 'e.g. SONY ILCE-7M4' },
  { key: 'lens', label: 'Lens', placeholder: 'e.g. FE 35mm F1.4 GM' },
  { key: 'focal', label: 'Focal Length', placeholder: 'e.g. 35mm' },
  { key: 'aperture', label: 'Aperture', placeholder: 'e.g. f/1.8' },
  { key: 'shutter', label: 'Shutter', placeholder: 'e.g. 1/250s' },
  { key: 'iso', label: 'ISO', placeholder: 'e.g. ISO 100' },
  { key: 'date', label: 'Date', placeholder: 'e.g. 2026.11.02' },
  { key: 'location', label: 'Location', placeholder: 'e.g. Osaka, Japan' },
];

export interface ExifTagConfig {
  key: ExifFieldKey;
  enabled: boolean;
  /** Optional label prefix drawn before the value, e.g. "SHOT ON". */
  label?: string;
}

export type ExifBarLayout = 'bar' | 'card' | 'overlay' | 'none';

export const EXIF_BAR_LAYOUT_OPTIONS: { value: ExifBarLayout; label: string }[] = [
  { value: 'none', label: 'Off' },
  { value: 'bar', label: 'Bar' },
  { value: 'card', label: 'Card' },
  { value: 'overlay', label: 'Overlay' },
];

export interface FrameExifBar {
  enabled: boolean;
  /** 'bar' = compact footer, 'card' = tall editorial block, 'overlay' = glass card over the photo. */
  layout: ExifBarLayout;
  tags: ExifTagConfig[];
  /** Title line. Empty title falls back to the camera name. */
  title: string;
  showTitle: boolean;
  showDivider: boolean;
  /** 'transparent' or any CSS color. For overlay layout, the glass card fill. */
  background: string;
  /** Text color used by the overlay layout. */
  foreground: string;
}

/* ------------------------------------------------------------------ */
/* Header (above the photo)                                            */
/* ------------------------------------------------------------------ */

export interface FrameHeader {
  enabled: boolean;
  /** Supports {title}, {camera}, {lens} placeholders. */
  text: string;
  style: 'masthead' | 'label';
  color: string;
}

/* ------------------------------------------------------------------ */
/* Template                                                             */
/* ------------------------------------------------------------------ */

export interface FrameTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  /** Built-in starter templates cannot be deleted. */
  builtIn?: boolean;
  /** Epoch ms for user-saved templates. */
  createdAt?: number;
  layout: FrameLayout;
  backdrop: FrameBackdrop;
  typography: FrameTypography;
  logo: FrameLogo;
  exifBar: FrameExifBar;
  header: FrameHeader;
}

/** Deep clone of a template (plain JSON data only). */
export function cloneTemplate(template: FrameTemplate): FrameTemplate {
  return JSON.parse(JSON.stringify(template)) as FrameTemplate;
}
