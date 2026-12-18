import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, MutableRefObject, ReactNode } from 'react';
import {
  Check,
  Frame as FrameIcon,
  ImagePlus,
  LayoutTemplate,
  Palette,
  Save,
  Sparkles,
  Stamp,
  Type,
  X,
} from 'lucide-react';
import { CATEGORY_FILTERS, STARTER_TEMPLATES } from '../data/presets';
import type { CategoryFilter } from '../data/presets';
import { hasOverrides, readExif, resolveExif } from '../lib/exif';
import { exportCanvas, exportDimensions } from '../lib/export';
import { fileToDataUrl, loadImage } from '../lib/images';
import { LOGO_ASSETS } from '../data/logos';
import { extractPalette } from '../lib/palette';
import { frameAspect, renderFrame } from '../lib/render/frame';
import { createSamplePhoto } from '../lib/sample';
import { cloneTemplate } from '../types/template';
import type {
  AspectRatio,
  BackdropMode,
  ExifBarLayout,
  ExifFieldKey,
  FontKey,
  FrameBackdrop,
  FrameExifBar,
  FrameHeader,
  FrameLayout,
  FrameLogo,
  FrameTemplate,
  FrameTypography,
  LogoPlacement,
} from '../types/template';
import {
  ASPECT_OPTIONS,
  EXIF_BAR_LAYOUT_OPTIONS,
  EXIF_FIELDS,
  FONT_OPTIONS,
  LOGO_PLACEMENT_OPTIONS,
} from '../types/template';
import type { ExifOverrides, PhotoAsset } from '../types/photo';
import type { AppSettings, ExportTarget } from '../lib/storage';
import { ZoomCanvas } from './ZoomCanvas';
import {
  ColorRow,
  GhostButton,
  PrimaryButton,
  Segmented,
  SheetTabs,
  SliderRow,
  TextInput,
  Toggle,
} from './ui';

type SheetTab = 'templates' | 'layout' | 'style' | 'exif' | 'logo';
export type FrameExportFn = (target: ExportTarget) => Promise<string>;

interface FrameWorkspaceProps {
  visible: boolean;
  settings: AppSettings;
  savedTemplates: FrameTemplate[];
  onSaveTemplate: (template: FrameTemplate) => void;
  notify: (message: string) => void;
  exportRef: MutableRefObject<FrameExportFn | null>;
  applyRef: MutableRefObject<((template: FrameTemplate) => void) | null>;
}

const BACKDROP_MODE_OPTIONS: { value: BackdropMode; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'blur', label: 'Blur' },
  { value: 'glass', label: 'Glass' },
  { value: 'swatches', label: 'Swatches' },
];

const SHEET_TABS: { value: SheetTab; label: string; icon: ReactNode }[] = [
  { value: 'templates', label: 'Templates', icon: <LayoutTemplate size={14} /> },
  { value: 'layout', label: 'Layout', icon: <FrameIcon size={14} /> },
  { value: 'style', label: 'Style & Color', icon: <Palette size={14} /> },
  { value: 'exif', label: 'EXIF & Text', icon: <Type size={14} /> },
  { value: 'logo', label: 'Logo', icon: <Stamp size={14} /> },
];

const ASPECT_SEGMENT: { value: AspectRatio; label: string }[] = ASPECT_OPTIONS.map((o) => ({
  value: o.value,
  label: o.label,
}));

export function FrameWorkspace({
  visible,
  settings,
  savedTemplates,
  onSaveTemplate,
  notify,
  exportRef,
  applyRef,
}: FrameWorkspaceProps) {
  const [photo, setPhoto] = useState<PhotoAsset | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(true);
  const [template, setTemplate] = useState<FrameTemplate>(() => cloneTemplate(STARTER_TEMPLATES[0]));
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);
  const [overrides, setOverrides] = useState<ExifOverrides>({});
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [sheetTab, setSheetTab] = useState<SheetTab>('templates');

  const fileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  /* ---------------- Load the local sample photo on mount ---------------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const sample = await createSamplePhoto();
        const img = await loadImage(sample.dataUrl);
        if (!alive) return;
        setPhoto(sample);
        setImage(img);
      } catch (err) {
        if (alive) notify(err instanceof Error ? err.message : 'Could not build the sample photo.');
      } finally {
        if (alive) setLoadingPhoto(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [notify]);

  /* ---------------- Template patch helpers ---------------- */
  const patchLayout = useCallback((patch: Partial<FrameLayout>) => {
    setTemplate((t) => ({ ...t, layout: { ...t.layout, ...patch } }));
  }, []);
  const patchBackdrop = useCallback((patch: Partial<FrameBackdrop>) => {
    setTemplate((t) => ({ ...t, backdrop: { ...t.backdrop, ...patch } }));
  }, []);
  const patchTypography = useCallback((patch: Partial<FrameTypography>) => {
    setTemplate((t) => ({ ...t, typography: { ...t.typography, ...patch } }));
  }, []);
  const patchLogo = useCallback((patch: Partial<FrameLogo>) => {
    setTemplate((t) => ({ ...t, logo: { ...t.logo, ...patch } }));
  }, []);
  const patchExifBar = useCallback((patch: Partial<FrameExifBar>) => {
    setTemplate((t) => ({ ...t, exifBar: { ...t.exifBar, ...patch } }));
  }, []);
  const patchHeader = useCallback((patch: Partial<FrameHeader>) => {
    setTemplate((t) => ({ ...t, header: { ...t.header, ...patch } }));
  }, []);

  const toggleTag = useCallback((key: ExifFieldKey, enabled: boolean) => {
    setTemplate((t) => ({
      ...t,
      exifBar: {
        ...t.exifBar,
        tags: t.exifBar.tags.map((tag) => (tag.key === key ? { ...tag, enabled } : tag)),
      },
    }));
  }, []);

  /* ---------------- Apply a template (from pills, Studio, or cards) ---------------- */
  const applyTemplate = useCallback(
    (incoming: FrameTemplate) => {
      const next = cloneTemplate(incoming);
      // Colorwalk templates always start from the colors of the current photo.
      if (next.backdrop.mode === 'swatches' && next.builtIn && photo) {
        next.backdrop.swatches = [...photo.palette];
      }
      setTemplate(next);
      setOverrides({});
      const url = next.logo.imageDataUrl;
      if (url) {
        loadImage(url)
          .then((img) => setLogoImage(img))
          .catch(() => setLogoImage(null));
      } else {
        setLogoImage(null);
      }
    },
    [photo],
  );

  useEffect(() => {
    applyRef.current = (tpl: FrameTemplate) => applyTemplate(tpl);
    return () => {
      applyRef.current = null;
    };
  }, [applyRef, applyTemplate]);

  /* ---------------- Photo picking ---------------- */
  const nextFrameForPalette = useCallback((palette: string[]) => {
    setTemplate((t) =>
      t.backdrop.mode === 'swatches' ? { ...t, backdrop: { ...t.backdrop, swatches: palette } } : t,
    );
  }, []);

  const onPickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoadingPhoto(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImage(dataUrl);
      const exif = await readExif(file);
      const palette = extractPalette(img, 5);
      const asset: PhotoAsset = {
        id: `photo-${Date.now().toString(36)}`,
        name: file.name,
        dataUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
        exif,
        palette,
      };
      setPhoto(asset);
      setImage(img);
      setOverrides({});
      nextFrameForPalette(palette);
      const anyExif = Object.values(exif).some(Boolean);
      notify(
        anyExif
          ? `Photo loaded${exif.camera ? ` · ${exif.camera}` : ''}`
          : 'Photo loaded · no EXIF data found, type values by hand in EXIF & Text.',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load this photo.');
    } finally {
      setLoadingPhoto(false);
    }
  };

  const loadSample = async () => {
    setLoadingPhoto(true);
    try {
      const sample = await createSamplePhoto();
      const img = await loadImage(sample.dataUrl);
      setPhoto(sample);
      setImage(img);
      setOverrides({});
      nextFrameForPalette(sample.palette);
      notify('Sample photo loaded with mock EXIF.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load the sample photo.');
    } finally {
      setLoadingPhoto(false);
    }
  };

  /* ---------------- Logo image upload ---------------- */
  const onPickLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImage(dataUrl);
      setLogoImage(img);
      patchLogo({
        imageDataUrl: dataUrl,
        placement: template.logo.placement === 'none' ? 'top-right' : template.logo.placement,
      });
      notify('Logo image added to this template.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load the logo image.');
    }
  };

  const onPickBundledLogo = async (file: string) => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}logos/${file}`);
      let svg = await res.text();
      const head = svg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
      const vb = head.match(/viewBox="[\s,]*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/i);
      if (vb && !/\swidth=/i.test(head)) {
        svg = svg.replace(/<svg\b/i, `<svg width="${vb[1]}" height="${vb[2]}"`);
      }
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      const img = await loadImage(dataUrl);
      setLogoImage(img);
      patchLogo({
        imageDataUrl: dataUrl,
        placement: template.logo.placement === 'none' ? 'top-right' : template.logo.placement,
      });
    } catch {
      notify('Could not load that logo.');
    }
  };

  /* ---------------- Resolved EXIF + canvas draw ---------------- */
  const resolvedExif = useMemo(() => resolveExif(photo?.exif, overrides), [photo, overrides]);
  const photoAspect = photo ? photo.width / Math.max(1, photo.height) : 1.5;
  const aspect = frameAspect(template, photoAspect);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      if (!image) {
        ctx.fillStyle = '#141417';
        ctx.fillRect(0, 0, w, h);
        return;
      }
      renderFrame(ctx, {
        width: w,
        height: h,
        template,
        exif: resolvedExif,
        image,
        logoImage,
      });
    },
    [image, template, resolvedExif, logoImage],
  );

  /* ---------------- Export ---------------- */
  const doExport = useCallback(
    async (target: ExportTarget): Promise<string> => {
      if (!image || !photo) throw new Error('The photo is still loading.');
      const exportAspect = target === '4:5' ? 0.8 : aspect;
      const { w, h } = exportDimensions(target, exportAspect);
      return exportCanvas({
        width: w,
        height: h,
        format: settings.exportFormat,
        name: `framestudio-${template.id}-${target === '4:5' ? '4x5' : target}`,
        draw: (ctx) =>
          renderFrame(ctx, {
            width: w,
            height: h,
            template,
            exif: resolvedExif,
            image,
            logoImage,
          }),
      });
    },
    [image, photo, aspect, settings.exportFormat, template, resolvedExif, logoImage],
  );

  useEffect(() => {
    exportRef.current = doExport;
    return () => {
      exportRef.current = null;
    };
  }, [doExport, exportRef]);

  /* ---------------- Save to My Studio ---------------- */
  const saveCurrent = () => {
    const name = template.name.includes('Custom') ? template.name : `${template.name} Custom`;
    const saved: FrameTemplate = {
      ...cloneTemplate(template),
      id: `my-${Date.now().toString(36)}`,
      name,
      builtIn: false,
      createdAt: Date.now(),
    };
    onSaveTemplate(saved);
    setCategory('My Templates');
    setSheetTab('templates');
  };

  /* ---------------- Template list ---------------- */
  const allTemplates = useMemo(() => [...STARTER_TEMPLATES, ...savedTemplates], [savedTemplates]);
  const filteredTemplates = useMemo(() => {
    if (category === 'All') return allTemplates;
    if (category === 'My Templates') return savedTemplates;
    return allTemplates.filter((t) => t.category === category);
  }, [allTemplates, savedTemplates, category]);

  const anyExif = photo ? Object.values(photo.exif).some(Boolean) : false;
  const backdrop = template.backdrop;

  const setBackdropMode = (mode: BackdropMode) => {
    setTemplate((t) => ({
      ...t,
      backdrop: {
        ...t.backdrop,
        mode,
        swatches: mode === 'swatches' && photo ? [...photo.palette] : t.backdrop.swatches,
      },
    }));
  };

  const barLayoutValue: ExifBarLayout = template.exifBar.enabled ? template.exifBar.layout : 'none';
  const setBarLayout = (v: ExifBarLayout) => {
    if (v === 'none') patchExifBar({ enabled: false });
    else patchExifBar({ enabled: true, layout: v });
  };

  const pullPalette = () => {
    if (!photo) return;
    patchBackdrop({ swatches: [...photo.palette] });
    notify('Palette pulled from the photo.');
  };

  return (
    <section className={visible ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
      {/* Category pills */}
      <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-line/70 bg-oled px-3 py-2">
        {CATEGORY_FILTERS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
              category === c
                ? 'border-amber/70 bg-amber/15 text-amber-soft'
                : 'border-line bg-drawer text-muted active:bg-raised'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Canvas stage */}
      <ZoomCanvas aspect={aspect} draw={draw} inset={{ top: 56, right: 16, bottom: 56, left: 16 }}>
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <PrimaryButton onClick={() => fileRef.current?.click()} className="!px-3 !py-1.5">
              <ImagePlus size={14} /> Pick Photo
            </PrimaryButton>
            <GhostButton onClick={loadSample} disabled={loadingPhoto}>
              <Sparkles size={13} /> Sample
            </GhostButton>
          </div>
          <span className="rounded-full border border-line bg-drawer/85 px-2 py-1 text-[10px] text-faint backdrop-blur">
            {loadingPhoto ? 'Loading…' : photo ? (anyExif ? 'EXIF' : 'No EXIF') : 'No photo'}
          </span>
        </div>
      </ZoomCanvas>

      {/* Bottom sheet controls */}
      <div className="flex h-[min(42vh,340px)] shrink-0 flex-col border-t border-line bg-drawer">
        <SheetTabs tabs={SHEET_TABS} active={sheetTab} onChange={setSheetTab} />

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {/* ------------------------------ Templates ------------------------------ */}
          {sheetTab === 'templates' && (
            <>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[11px] text-faint">
                  {filteredTemplates.length} template{filteredTemplates.length === 1 ? '' : 's'}
                  {category !== 'All' ? ` · ${category}` : ''}
                </p>
                <PrimaryButton onClick={saveCurrent} className="!py-1.5">
                  <Save size={13} /> Save to My Studio
                </PrimaryButton>
              </div>

              {filteredTemplates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-card/60 px-4 py-6 text-center">
                  <p className="text-[13px] font-medium text-ink">No templates here yet</p>
                  <p className="mx-auto mt-1 max-w-[260px] text-[11px] leading-relaxed text-faint">
                    Open a starter template, change its padding, colors or EXIF, then tap “Save to My
                    Studio” to keep your own version.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredTemplates.map((t) => {
                    const active = t.id === template.id && !t.builtIn === !template.builtIn;
                    const flatColor =
                      t.backdrop.mode === 'solid' ||
                      t.backdrop.mode === 'swatches' ||
                      t.backdrop.mode === 'gradient';
                    return (
                      <button
                        key={`${t.builtIn ? 'builtin' : 'saved'}-${t.id}`}
                        type="button"
                        onClick={() => applyTemplate(t)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                          active
                            ? 'border-amber/70 bg-amber/[0.07]'
                            : 'border-line bg-card active:bg-raised'
                        }`}
                      >
                        <span
                          className="relative block h-12 w-10 shrink-0 overflow-hidden rounded-md border border-white/10"
                          style={{ background: flatColor ? t.backdrop.color : '#1D1D22' }}
                        >
                          {photo && !flatColor && (
                            <img
                              src={photo.dataUrl}
                              alt=""
                              className="absolute inset-0 h-full w-full object-cover opacity-60"
                              draggable={false}
                            />
                          )}
                          {photo && (
                            <img
                              src={photo.dataUrl}
                              alt=""
                              className="absolute left-1/2 top-1/2 h-[60%] w-[72%] -translate-x-1/2 -translate-y-1/2 object-cover"
                              style={{ borderRadius: Math.max(1, t.layout.cornerRadius * 90) }}
                              draggable={false}
                            />
                          )}
                          {t.backdrop.mode === 'swatches' && (
                            <span className="absolute inset-x-0 bottom-0 flex h-[13%]">
                              {t.backdrop.swatches.slice(0, 5).map((c, i) => (
                                <span key={i} className="flex-1" style={{ background: c }} />
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1">
                            <span className="truncate text-[12px] font-semibold text-ink">{t.name}</span>
                            {active && <Check size={12} className="shrink-0 text-amber" />}
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] uppercase tracking-wider text-faint">
                            {t.category}
                            {t.builtIn ? '' : ' · Saved'}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ------------------------------ Layout ------------------------------ */}
          {sheetTab === 'layout' && (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  Frame ratio
                </p>
                <Segmented
                  options={ASPECT_SEGMENT}
                  value={template.layout.aspectRatio}
                  onChange={(v) => patchLayout({ aspectRatio: v })}
                />
                {template.layout.aspectRatio === 'original' && (
                  <p className="mt-1.5 text-[10px] text-faint">
                    Keeps the photo’s own shape. 4:5 Social export always crops to 1080 × 1350.
                  </p>
                )}
              </div>

              <SliderRow
                label="Padding"
                value={template.layout.padding}
                min={0}
                max={0.2}
                step={0.005}
                onChange={(v) => patchLayout({ padding: v })}
                format={(v) => `${Math.round(v * 100)}% of width`}
              />
              <SliderRow
                label="Corner radius"
                value={template.layout.cornerRadius}
                min={0}
                max={0.15}
                step={0.005}
                onChange={(v) => patchLayout({ cornerRadius: v })}
                format={(v) => `${(v * 100).toFixed(1)}%`}
              />

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  EXIF block
                </p>
                <Segmented
                  options={EXIF_BAR_LAYOUT_OPTIONS}
                  value={barLayoutValue}
                  onChange={setBarLayout}
                />
                <p className="mt-1.5 text-[10px] leading-relaxed text-faint">
                  Bar = compact footer · Card = tall editorial block · Overlay = glass card on the
                  photo.
                </p>
              </div>
            </div>
          )}

          {/* ------------------------------ Style & Color ------------------------------ */}
          {sheetTab === 'style' && (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  Backdrop
                </p>
                <Segmented
                  options={BACKDROP_MODE_OPTIONS}
                  value={backdrop.mode}
                  onChange={setBackdropMode}
                />
              </div>

              <div className="space-y-2.5">
                <ColorRow
                  label={
                    backdrop.mode === 'glass'
                      ? 'Tint color'
                      : backdrop.mode === 'blur'
                        ? 'Base color'
                        : 'Background'
                  }
                  value={backdrop.color}
                  onChange={(v) => patchBackdrop({ color: v })}
                />
                {backdrop.mode === 'gradient' && (
                  <ColorRow
                    label="Gradient end"
                    value={backdrop.colorSecondary}
                    onChange={(v) => patchBackdrop({ colorSecondary: v })}
                  />
                )}
              </div>

              {(backdrop.mode === 'blur' || backdrop.mode === 'glass') && (
                <div className="space-y-1">
                  <SliderRow
                    label="Blur strength"
                    value={backdrop.blurAmount}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => patchBackdrop({ blurAmount: v })}
                    format={(v) => `${Math.round(v)}%`}
                  />
                  <SliderRow
                    label="Dim"
                    value={backdrop.dim}
                    min={0}
                    max={0.8}
                    step={0.02}
                    onChange={(v) => patchBackdrop({ dim: v })}
                    format={(v) => `${Math.round(v * 100)}%`}
                  />
                </div>
              )}

              {backdrop.mode === 'swatches' && (
                <div className="space-y-2.5 rounded-xl border border-line bg-card p-2.5">
                  <SliderRow
                    label="Swatch bar height"
                    value={backdrop.swatchHeight}
                    min={0.04}
                    max={0.2}
                    step={0.005}
                    onChange={(v) => patchBackdrop({ swatchHeight: v })}
                    format={(v) => `${(v * 100).toFixed(1)}%`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">5-color palette</span>
                    <div className="flex items-center gap-1.5">
                      {backdrop.swatches.slice(0, 5).map((c, i) => (
                        <input
                          key={i}
                          type="color"
                          aria-label={`Swatch ${i + 1}`}
                          className="color-swatch h-7 w-7 rounded-lg"
                          value={/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#000000'}
                          onChange={(e) =>
                            patchBackdrop({
                              swatches: backdrop.swatches.map((s, si) =>
                                si === i ? e.target.value.toUpperCase() : s,
                              ),
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>
                  {photo && (
                    <GhostButton onClick={pullPalette} className="w-full">
                      <Sparkles size={13} /> Pull palette from photo
                    </GhostButton>
                  )}
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  Typography
                </p>
                <Segmented
                  options={FONT_OPTIONS as { value: FontKey; label: string }[]}
                  value={template.typography.font}
                  onChange={(v) => patchTypography({ font: v })}
                />
              </div>

              <div className="space-y-2.5">
                <ColorRow
                  label="Accent"
                  value={template.typography.accent}
                  presets={['#F5A524', '#D9482B', '#E0662E']}
                  onChange={(v) => patchTypography({ accent: v })}
                />
                <ColorRow
                  label="Title text"
                  value={template.typography.textColor}
                  presets={['#F5F5F7', '#111113']}
                  onChange={(v) => patchTypography({ textColor: v })}
                />
                <ColorRow
                  label="EXIF text"
                  value={template.typography.mutedColor}
                  onChange={(v) => patchTypography({ mutedColor: v })}
                />
              </div>

              <Toggle
                label="Uppercase labels"
                hint="Tags, logo text and header labels."
                checked={template.typography.uppercase}
                onChange={(v) => patchTypography({ uppercase: v })}
              />
              <SliderRow
                label="Letter spacing"
                value={template.typography.letterSpacing}
                min={0}
                max={0.25}
                step={0.01}
                onChange={(v) => patchTypography({ letterSpacing: v })}
                format={(v) => `${v.toFixed(2)} em`}
              />
            </div>
          )}

          {/* ------------------------------ EXIF & Text ------------------------------ */}
          {sheetTab === 'exif' && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-xl border border-line bg-card p-2.5">
                <Toggle
                  label="Show title line"
                  hint="Shown above the tags. Empty title falls back to the camera name."
                  checked={template.exifBar.showTitle}
                  onChange={(v) => patchExifBar({ showTitle: v })}
                />
                <TextInput
                  value={template.exifBar.title}
                  placeholder="e.g. Kansai, Late Autumn"
                  onChange={(v) => patchExifBar({ title: v })}
                />
                <Toggle
                  label="Divider rule"
                  checked={template.exifBar.showDivider}
                  onChange={(v) => patchExifBar({ showDivider: v })}
                />
              </div>

              <div className="space-y-2.5 rounded-xl border border-line bg-card p-2.5">
                <Toggle
                  label="Header above photo"
                  hint="Used for mastheads and recipe labels."
                  checked={template.header.enabled}
                  onChange={(v) => patchHeader({ enabled: v })}
                />
                {template.header.enabled && (
                  <>
                    <TextInput
                      value={template.header.text}
                      placeholder="FRAME or {title}"
                      onChange={(v) => patchHeader({ text: v })}
                    />
                    <Segmented
                      options={[
                        { value: 'masthead', label: 'Masthead' },
                        { value: 'label', label: 'Label' },
                      ]}
                      value={template.header.style}
                      onChange={(v) => patchHeader({ style: v })}
                    />
                  </>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                    EXIF fields
                  </p>
                  {hasOverrides(overrides) && (
                    <button
                      type="button"
                      onClick={() => setOverrides({})}
                      className="inline-flex items-center gap-1 text-[11px] text-amber active:opacity-70"
                    >
                      <X size={12} /> Clear overrides
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
                  {EXIF_FIELDS.map(({ key, label, placeholder }) => {
                    const tag = template.exifBar.tags.find((t) => t.key === key);
                    const enabled = tag?.enabled ?? false;
                    const baseVal = photo?.exif[key] ?? '';
                    return (
                      <div key={key} className="rounded-xl border border-line bg-card p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleTag(key as ExifFieldKey, !enabled)}
                            className="flex items-center gap-2 text-left"
                            aria-pressed={enabled}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                enabled
                                  ? 'border-amber bg-amber text-oled'
                                  : 'border-line bg-oled text-transparent'
                              }`}
                            >
                              <Check size={11} strokeWidth={3} />
                            </span>
                            <span className="text-xs font-medium text-ink">{label}</span>
                          </button>
                          <span className="truncate text-[10px] text-faint">{baseVal || 'no data'}</span>
                        </div>
                        <input
                          className="field mt-2 !py-1.5 !text-xs"
                          value={overrides[key] ?? ''}
                          placeholder={baseVal || placeholder}
                          onChange={(e) =>
                            setOverrides((o) => ({ ...o, [key]: e.target.value }))
                          }
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-faint">
                  Typed values override the photo’s EXIF. Untick a field to hide it from the frame.
                </p>
              </div>
            </div>
          )}

          {/* ------------------------------ Logo ------------------------------ */}
          {sheetTab === 'logo' && (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  Placement
                </p>
                <Segmented
                  options={LOGO_PLACEMENT_OPTIONS as { value: LogoPlacement; label: string }[]}
                  value={template.logo.placement}
                  onChange={(v) => patchLogo({ placement: v })}
                />
              </div>

              <TextInput
                label="Brand text"
                value={template.logo.text}
                placeholder="FRAME STUDIO"
                onChange={(v) => patchLogo({ text: v })}
              />

              <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-card p-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink">Logo image</p>
                  <p className="mt-0.5 truncate text-[10px] text-faint">
                    {template.logo.imageDataUrl ? 'Custom PNG added' : 'Optional PNG with transparency'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {template.logo.imageDataUrl && (
                    <GhostButton
                      onClick={() => {
                        patchLogo({ imageDataUrl: null });
                        setLogoImage(null);
                      }}
                      className="!px-2.5"
                    >
                      <X size={13} />
                    </GhostButton>
                  )}
                  <GhostButton onClick={() => logoFileRef.current?.click()}>
                    <ImagePlus size={13} /> Upload
                  </GhostButton>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
                  Brand logos
                </p>
                <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto rounded-xl border border-line bg-card p-1.5">
                  {LOGO_ASSETS.map((l) => (
                    <button
                      key={l.file}
                      type="button"
                      title={`${l.brand} ${l.variant}`}
                      onClick={() => onPickBundledLogo(l.file)}
                      className={`flex aspect-[3/2] items-center justify-center rounded-lg p-1.5 ${
                        /white/i.test(l.variant) ? 'bg-neutral-700' : 'bg-neutral-200'
                      }`}
                    >
                      <img
                        src={`${import.meta.env.BASE_URL}logos/${l.file}`}
                        alt={`${l.brand} ${l.variant}`}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <SliderRow
                  label="Size"
                  value={template.logo.size}
                  min={0.01}
                  max={0.07}
                  step={0.001}
                  onChange={(v) => patchLogo({ size: v })}
                  format={(v) => `${(v * 100).toFixed(1)}% of width`}
                />
                <SliderRow
                  label="Opacity"
                  value={template.logo.opacity}
                  min={0.1}
                  max={1}
                  step={0.05}
                  onChange={(v) => patchLogo({ opacity: v })}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
              </div>

              <ColorRow
                label="Color"
                value={template.logo.color}
                presets={['#FFFFFF', '#111113', '#F5A524']}
                onChange={(v) => patchLogo({ color: v })}
              />
              <Toggle
                label="Accent dot"
                hint="Small amber dot before the brand text."
                checked={template.logo.badge}
                onChange={(v) => patchLogo({ badge: v })}
              />
            </div>
          )}
        </div>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPickFile}
      />
      <input
        ref={logoFileRef}
        type="file"
        accept="image/png,image/webp,image/svg+xml,image/jpeg"
        className="hidden"
        onChange={onPickLogo}
      />
    </section>
  );
}
