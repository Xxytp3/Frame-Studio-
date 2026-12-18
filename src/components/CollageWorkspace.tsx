import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, MutableRefObject } from 'react';
import { Check, Film, ImagePlus, Plus, Sparkles, X } from 'lucide-react';
import { COLLAGE_GRIDS, COLLAGE_GRID_ORDER, DEFAULT_COLLAGE_OPTIONS } from '../types/collage';
import type { CollageGridKey, CollageOptions } from '../types/collage';
import { ASPECT_RATIOS } from '../types/template';
import type { AspectRatio } from '../types/template';
import type { ExifInfo, PhotoAsset } from '../types/photo';
import { EMPTY_EXIF } from '../types/photo';
import { readExif, resolveExif } from '../lib/exif';
import { exportCanvas, exportDimensions } from '../lib/export';
import { fileToDataUrl, loadImage } from '../lib/images';
import { extractPalette } from '../lib/palette';
import { collageAspect, renderCollage } from '../lib/render/collage';
import { createSamplePhoto } from '../lib/sample';
import type { AppSettings, ExportTarget } from '../lib/storage';
import { ZoomCanvas } from './ZoomCanvas';
import { ColorRow, GhostButton, PrimaryButton, Segmented, SliderRow, TextInput, Toggle } from './ui';
import type { FrameExportFn } from './FrameWorkspace';

interface CollageWorkspaceProps {
  visible: boolean;
  settings: AppSettings;
  notify: (message: string) => void;
  exportRef: MutableRefObject<FrameExportFn | null>;
}

const COLLAGE_ASPECTS: { value: AspectRatio; label: string }[] = [
  { value: '4:5', label: '4:5' },
  { value: '1:1', label: '1:1' },
  { value: '3:2', label: '3:2' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '3:4', label: '3:4' },
];

const GRID_OPTIONS: { value: CollageGridKey; label: string }[] = COLLAGE_GRID_ORDER.map((key) => ({
  value: key,
  label: COLLAGE_GRIDS[key].short,
}));

const BG_PRESETS = ['#0B0B0D', '#141417', '#F5F5F7', '#EDEAE3'];

export function CollageWorkspace({
  visible,
  settings,
  notify,
  exportRef,
}: CollageWorkspaceProps) {
  const [options, setOptions] = useState<CollageOptions>(() => ({
    ...DEFAULT_COLLAGE_OPTIONS,
    grid: '4',
    aspect: COLLAGE_GRIDS['4'].defaultAspect,
  }));
  const [assets, setAssets] = useState<(PhotoAsset | null)[]>(() =>
    Array.from({ length: COLLAGE_GRIDS['4'].slots }, () => null),
  );
  const [images, setImages] = useState<(HTMLImageElement | null)[]>(() =>
    Array.from({ length: COLLAGE_GRIDS['4'].slots }, () => null),
  );
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fileRef = useRef<HTMLInputElement>(null);
  const activeCellRef = useRef<number | null>(null);
  const sampleRef = useRef<PhotoAsset | null>(null);
  const sampleImageRef = useRef<HTMLImageElement | null>(null);

  /* ---------------- Load sample and pre-fill all slots ---------------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const sample = await createSamplePhoto();
        const img = await loadImage(sample.dataUrl);
        if (!alive) return;
        sampleRef.current = sample;
        sampleImageRef.current = img;
        setAssets((prev) => prev.map(() => sample));
        setImages((prev) => prev.map(() => img));
      } catch (err) {
        if (alive) notify(err instanceof Error ? err.message : 'Could not build the sample photo.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [notify]);

  const patchOptions = useCallback((patch: Partial<CollageOptions>) => {
    setOptions((o) => ({ ...o, ...patch }));
  }, []);

  /* ---------------- Grid switching ---------------- */
  const changeGrid = (key: CollageGridKey) => {
    const grid = COLLAGE_GRIDS[key];
    setOptions((o) => ({ ...o, grid: key, aspect: grid.defaultAspect }));
    setAssets((prev) => Array.from({ length: grid.slots }, (_, i) => prev[i] ?? null));
    setImages((prev) => Array.from({ length: grid.slots }, (_, i) => prev[i] ?? null));
    setActiveCell(null);
    activeCellRef.current = null;
  };

  /* ---------------- Photo slots ---------------- */
  const openPickerFor = (index: number) => {
    activeCellRef.current = index;
    setActiveCell(index);
    fileRef.current?.click();
  };

  const clearSlot = (index: number) => {
    setAssets((prev) => prev.map((a, i) => (i === index ? null : a)));
    setImages((prev) => prev.map((im, i) => (i === index ? null : im)));
  };

  const onPickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const index = activeCellRef.current;
    if (!file || index === null) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImage(dataUrl);
      const exif = await readExif(file);
      const palette = extractPalette(img, 5);
      const asset: PhotoAsset = {
        id: `collage-${Date.now().toString(36)}`,
        name: file.name,
        dataUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
        exif,
        palette,
      };
      setAssets((prev) => prev.map((a, i) => (i === index ? asset : a)));
      setImages((prev) => prev.map((im, i) => (i === index ? img : im)));
      const anyExif = Object.values(exif).some(Boolean);
      notify(
        `Slot ${index + 1} set${anyExif && exif.camera ? ` · ${exif.camera}` : ' · no EXIF found'}`,
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load this photo.');
    }
  };

  const autoFillSample = () => {
    const sample = sampleRef.current;
    const img = sampleImageRef.current;
    if (!sample || !img) return;
    setAssets((prev) => prev.map((a) => a ?? sample));
    setImages((prev) => prev.map((im) => im ?? img));
    notify('Empty slots filled with the sample photo.');
  };

  const emptySlots = useMemo(() => images.filter((im) => !im).length, [images]);

  /* ---------------- EXIF footer source: first photo with data ---------------- */
  const firstAsset = useMemo(() => assets.find((a) => a !== null) ?? null, [assets]);
  const footerExif: ExifInfo = useMemo(
    () => (firstAsset ? resolveExif(firstAsset.exif, {}) : { ...EMPTY_EXIF }),
    [firstAsset],
  );

  const aspect = collageAspect(options);
  const grid = COLLAGE_GRIDS[options.grid];
  const slotCount = grid.slots;

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      renderCollage(ctx, { width: w, height: h, options, images, exif: footerExif });
    },
    [options, images, footerExif],
  );

  /* ---------------- Export ---------------- */
  const doExport = useCallback(
    async (target: ExportTarget): Promise<string> => {
      const exportAspect = target === '4:5' ? 0.8 : collageAspect(options);
      const { w, h } = exportDimensions(target, exportAspect);
      return exportCanvas({
        width: w,
        height: h,
        format: settings.exportFormat,
        name: `framestudio-collage-${options.grid}-${target === '4:5' ? '4x5' : target}`,
        draw: (ctx) =>
          renderCollage(ctx, { width: w, height: h, options, images, exif: footerExif }),
      });
    },
    [options, images, footerExif, settings.exportFormat],
  );

  useEffect(() => {
    exportRef.current = doExport;
    return () => {
      exportRef.current = null;
    };
  }, [doExport, exportRef]);

  return (
    <section className={visible ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
      {/* Canvas stage */}
      <ZoomCanvas aspect={aspect} draw={draw} inset={{ top: 56, right: 16, bottom: 56, left: 16 }}>
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <PrimaryButton
              onClick={() => openPickerFor(Math.max(0, images.findIndex((im) => !im)))}
              className="!px-3 !py-1.5"
            >
              <ImagePlus size={14} /> Pick Photo
            </PrimaryButton>
            <GhostButton onClick={autoFillSample} disabled={loading || emptySlots === 0}>
              <Sparkles size={13} /> Fill Sample
            </GhostButton>
          </div>
          <span className="flex items-center gap-1 rounded-full border border-line bg-drawer/85 px-2 py-1 text-[10px] text-faint backdrop-blur">
            {grid.film && <Film size={11} />}
            {grid.label}
          </span>
        </div>
      </ZoomCanvas>

      {/* Controls */}
      <div className="flex h-[min(42vh,340px)] shrink-0 flex-col border-t border-line bg-drawer">
        <div className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {/* Grid */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
              Grid
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GRID_OPTIONS.map((g) => {
                const on = options.grid === g.value;
                const gd = COLLAGE_GRIDS[g.value];
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => changeGrid(g.value)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                      on
                        ? 'border-amber/70 bg-amber/15 text-amber-soft'
                        : 'border-line bg-card text-muted active:bg-raised'
                    }`}
                  >
                    {gd.film && <Film size={12} />}
                    {gd.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo slots */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                Photos
              </p>
              <p className="text-[10px] text-faint">Tap a slot to choose a photo</p>
            </div>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {Array.from({ length: slotCount }, (_, i) => {
                const asset = assets[i] ?? null;
                const on = activeCell === i;
                return (
                  <div key={i} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => openPickerFor(i)}
                      aria-label={`Choose photo for slot ${i + 1}`}
                      className={`relative flex h-[68px] w-16 items-center justify-center overflow-hidden rounded-xl border transition ${
                        on
                          ? 'border-amber ring-1 ring-amber/50'
                          : 'border-line active:bg-raised'
                      } bg-oled`}
                    >
                      {asset ? (
                        <img
                          src={asset.dataUrl}
                          alt=""
                          className="h-full w-full object-cover"
                          draggable={false}
                        />
                      ) : (
                        <Plus size={18} className="text-faint" />
                      )}
                      <span className="absolute bottom-1 left-1 rounded bg-oled/80 px-1 font-mono text-[9px] text-ink/80">
                        {i + 1}
                      </span>
                      {asset && (
                        <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber text-oled">
                          <Check size={9} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                    {asset && (
                      <button
                        type="button"
                        aria-label={`Clear slot ${i + 1}`}
                        onClick={() => clearSlot(i)}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-line bg-drawer text-muted active:bg-raised"
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Aspect */}
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
              Frame ratio
            </p>
            <Segmented
              options={COLLAGE_ASPECTS}
              value={options.aspect === 'original' ? '4:5' : options.aspect}
              onChange={(v) => patchOptions({ aspect: v })}
            />
            <p className="mt-1.5 text-[10px] text-faint">
              Current shape {ASPECT_RATIOS[options.aspect === 'original' ? '4:5' : options.aspect].toFixed(2)} : 1 ·
              4:5 Social export always produces 1080 × 1350.
            </p>
          </div>

          {/* Spacing */}
          <div className="space-y-1">
            <SliderRow
              label="Outer spacing"
              value={options.outerPadding}
              min={0}
              max={0.1}
              step={0.005}
              onChange={(v) => patchOptions({ outerPadding: v })}
              format={(v) => `${Math.round(v * 100)}% of width`}
            />
            <SliderRow
              label="Inner gap"
              value={options.innerGap}
              min={0}
              max={0.05}
              step={0.002}
              onChange={(v) => patchOptions({ innerGap: v })}
              format={(v) => `${(v * 100).toFixed(1)}% of width`}
            />
            <SliderRow
              label="Corner radius"
              value={options.cornerRadius}
              min={0}
              max={0.08}
              step={0.002}
              onChange={(v) => patchOptions({ cornerRadius: v })}
              format={(v) => `${(v * 100).toFixed(1)}%`}
            />
          </div>

          <ColorRow
            label="Background"
            value={options.background}
            presets={BG_PRESETS}
            onChange={(v) => patchOptions({ background: v })}
          />

          {/* Unified EXIF footer */}
          <div className="space-y-2.5 rounded-xl border border-line bg-card p-2.5">
            <Toggle
              label="EXIF footer bar"
              hint="Uses the EXIF of the first photo that has data."
              checked={options.footerEnabled}
              onChange={(v) => patchOptions({ footerEnabled: v })}
            />
            {options.footerEnabled && (
              <>
                <Toggle
                  label="Divider rule"
                  checked={options.showDivider}
                  onChange={(v) => patchOptions({ showDivider: v })}
                />
                <TextInput
                  label="Title override"
                  value={options.footerTitle}
                  placeholder={
                    [footerExif.camera, footerExif.lens].filter(Boolean).join(' · ') ||
                    'e.g. Osaka, Late Autumn'
                  }
                  onChange={(v) => patchOptions({ footerTitle: v })}
                />
                <TextInput
                  label="Tags override"
                  value={options.footerSubtitle}
                  placeholder={
                    [
                      footerExif.focal,
                      footerExif.aperture,
                      footerExif.shutter,
                      footerExif.iso,
                      footerExif.date,
                      footerExif.location,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'e.g. 35mm · f/1.8 · 1/250s · ISO 100'
                  }
                  onChange={(v) => patchOptions({ footerSubtitle: v })}
                />
              </>
            )}
          </div>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
    </section>
  );
}
