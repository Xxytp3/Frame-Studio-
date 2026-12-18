import type { AspectRatio } from './template';

export type CollageGridKey = '2' | '3' | '4' | '6' | '9' | 'film';

export interface CollageGrid {
  key: CollageGridKey;
  label: string;
  /** Short label for the grid selector. */
  short: string;
  cols: number;
  rows: number;
  /** [col, row, colSpan, rowSpan] per cell. Unused for the film strip. */
  cells: [number, number, number, number][];
  /** Number of photo slots. */
  slots: number;
  defaultAspect: AspectRatio;
  film?: boolean;
}

export const COLLAGE_GRIDS: Record<CollageGridKey, CollageGrid> = {
  '2': {
    key: '2',
    label: '2 Photos',
    short: '2',
    cols: 1,
    rows: 2,
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
    ],
    slots: 2,
    defaultAspect: '4:5',
  },
  '3': {
    key: '3',
    label: '3 Photos',
    short: '3',
    cols: 2,
    rows: 2,
    cells: [
      [0, 0, 2, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
    ],
    slots: 3,
    defaultAspect: '4:5',
  },
  '4': {
    key: '4',
    label: '4 Photos',
    short: '4',
    cols: 2,
    rows: 2,
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
    ],
    slots: 4,
    defaultAspect: '4:5',
  },
  '6': {
    key: '6',
    label: '6 Photos',
    short: '6',
    cols: 2,
    rows: 3,
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
      [0, 2, 1, 1],
      [1, 2, 1, 1],
    ],
    slots: 6,
    defaultAspect: '4:5',
  },
  '9': {
    key: '9',
    label: '9 Photos',
    short: '9',
    cols: 3,
    rows: 3,
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [2, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
      [2, 1, 1, 1],
      [0, 2, 1, 1],
      [1, 2, 1, 1],
      [2, 2, 1, 1],
    ],
    slots: 9,
    defaultAspect: '4:5',
  },
  film: {
    key: 'film',
    label: '35mm Film Strip',
    short: '35mm',
    cols: 4,
    rows: 1,
    cells: [],
    slots: 4,
    defaultAspect: '16:9',
    film: true,
  },
};

export const COLLAGE_GRID_ORDER: CollageGridKey[] = ['2', '3', '4', '6', '9', 'film'];

export interface CollageOptions {
  grid: CollageGridKey;
  aspect: AspectRatio;
  /** Outer margin around the layout, fraction of frame width. */
  outerPadding: number;
  /** Gap between photos, fraction of frame width. */
  innerGap: number;
  /** Corner radius of photos, fraction of frame width. */
  cornerRadius: number;
  background: string;
  footerEnabled: boolean;
  showDivider: boolean;
  /** Empty = auto from EXIF. */
  footerTitle: string;
  footerSubtitle: string;
}

export const DEFAULT_COLLAGE_OPTIONS: CollageOptions = {
  grid: '4',
  aspect: '4:5',
  outerPadding: 0.05,
  innerGap: 0.018,
  cornerRadius: 0.018,
  background: '#0B0B0D',
  footerEnabled: true,
  showDivider: true,
  footerTitle: '',
  footerSubtitle: '',
};
