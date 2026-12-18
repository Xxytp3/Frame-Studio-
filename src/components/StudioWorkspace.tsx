import { useState } from 'react';
import { CalendarDays, FileArchive, FileJson, FolderHeart, Info, Settings, Trash2 } from 'lucide-react';
import type { FrameTemplate } from '../types/template';
import { exportTemplateJson, exportTemplatesZip } from '../lib/backup';
import { EXPORT_TARGETS } from '../lib/export';
import type { AppSettings, ExportFormat, ExportTarget } from '../lib/storage';
import { GhostButton, PrimaryButton, Section, Segmented } from './ui';

interface StudioWorkspaceProps {
  visible: boolean;
  savedTemplates: FrameTemplate[];
  settings: AppSettings;
  onApply: (template: FrameTemplate) => void;
  onDelete: (id: string) => void;
  onClearSaved: () => void;
  onSettingsChange: (patch: Partial<AppSettings>) => void;
  notify: (message: string) => void;
}

const TARGET_OPTIONS = EXPORT_TARGETS.map((t) => ({ value: t.value, label: t.label }));
const FORMAT_OPTIONS: { value: ExportFormat; label: string }[] = [
  { value: 'jpeg', label: 'JPEG · 93%' },
  { value: 'png', label: 'PNG · lossless' },
];

function formatDate(ts?: number): string {
  if (!ts) return 'Saved locally';
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Saved locally';
  }
}

export function StudioWorkspace({
  visible,
  savedTemplates,
  settings,
  onApply,
  onDelete,
  onClearSaved,
  onSettingsChange,
  notify,
}: StudioWorkspaceProps) {
  const [exportingZip, setExportingZip] = useState(false);

  const handleExportZip = async () => {
    setExportingZip(true);
    try {
      const msg = await exportTemplatesZip(savedTemplates);
      notify(msg);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not export templates.');
    } finally {
      setExportingZip(false);
    }
  };

  const handleExportJson = async (tpl: FrameTemplate) => {
    try {
      const msg = await exportTemplateJson(tpl);
      notify(msg);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not export this template.');
    }
  };

  const handleDelete = (tpl: FrameTemplate) => {
    const ok = window.confirm(`Delete “${tpl.name}” from My Studio?`);
    if (!ok) return;
    onDelete(tpl.id);
    notify(`Deleted “${tpl.name}”.`);
  };

  const handleClear = () => {
    const ok = window.confirm('Delete all saved templates? This cannot be undone.');
    if (!ok) return;
    onClearSaved();
    notify('All saved templates were removed.');
  };

  return (
    <section className={visible ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-xl">
          {/* ------------------------------ Saved templates ------------------------------ */}
          <Section
            title={`My Templates · ${savedTemplates.length}`}
            right={
              savedTemplates.length > 0 ? (
                <GhostButton onClick={handleExportZip} disabled={exportingZip}>
                  <FileArchive size={13} /> {exportingZip ? 'Packing…' : 'Export .zip'}
                </GhostButton>
              ) : undefined
            }
          >
            {savedTemplates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-drawer px-5 py-7 text-center">
                <FolderHeart size={22} className="mx-auto text-faint" />
                <p className="mt-2.5 text-[13px] font-medium text-ink">No saved templates yet</p>
                <p className="mx-auto mt-1 max-w-[280px] text-[11px] leading-relaxed text-faint">
                  In the Frame tab, open or edit any template, then tap “Save to My Studio”. Your
                  version is stored on this device with Capacitor Preferences.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="rounded-2xl border border-line bg-drawer p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="truncate text-[13px] font-semibold text-ink">{tpl.name}</h4>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-faint">
                          <span className="rounded-full border border-line bg-card px-1.5 py-0.5">
                            {tpl.category}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={10} /> {formatDate(tpl.createdAt)}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <PrimaryButton onClick={() => onApply(tpl)} className="!px-3 !py-1.5">
                          Apply
                        </PrimaryButton>
                        <GhostButton
                          onClick={() => handleDelete(tpl)}
                          className="!px-2.5"
                          disabled={false}
                        >
                          <Trash2 size={13} />
                        </GhostButton>
                      </div>
                    </div>
                    {tpl.description && (
                      <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted">
                        {tpl.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleExportJson(tpl)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber active:opacity-70"
                    >
                      <FileJson size={12} /> Export JSON
                    </button>
                  </article>
                ))}
              </div>
            )}
          </Section>

          {/* ------------------------------ Settings ------------------------------ */}
          <Section
            title="Export defaults"
            right={
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-faint">
                <Settings size={11} /> Saved on device
              </span>
            }
          >
            <div className="rounded-2xl border border-line bg-drawer p-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                Default export size
              </p>
              <Segmented
                options={TARGET_OPTIONS as { value: ExportTarget; label: string }[]}
                value={settings.defaultTarget}
                onChange={(v) => onSettingsChange({ defaultTarget: v })}
              />
              <p className="mt-1.5 text-[10px] leading-relaxed text-faint">
                2K and 4K keep the frame shape. 4:5 Social always exports 1080 × 1350. The Export
                button in the top bar uses this size; open its arrow to pick another size.
              </p>

              <p className="mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
                File format
              </p>
              <Segmented
                options={FORMAT_OPTIONS}
                value={settings.exportFormat}
                onChange={(v) => onSettingsChange({ exportFormat: v })}
              />
            </div>
          </Section>

          {/* ------------------------------ About ------------------------------ */}
          <Section title="About">
            <div className="rounded-2xl border border-line bg-drawer p-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber/15 text-amber">
                  <Info size={17} />
                </span>
                <div>
                  <p className="text-[13px] font-semibold tracking-[0.08em] text-ink">
                    FRAME STUDIO
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-faint">
                    Version 1.0.0 · Offline-first
                  </p>
                </div>
              </div>
              <dl className="mt-3 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-faint">App ID</dt>
                  <dd className="font-mono text-[10px] text-muted">com.omphavisuals.framestudio</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-faint">Photo processing</dt>
                  <dd className="text-muted">On this device only</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-faint">Starter templates</dt>
                  <dd className="text-muted">6 built in · editable</dd>
                </div>
            </dl>
              <p className="mt-3 text-[10px] leading-relaxed text-faint">
                Photos and EXIF data never leave your device. Templates and settings are stored
                locally with Capacitor Preferences.
              </p>
              {savedTemplates.length > 0 && (
                <GhostButton onClick={handleClear} className="mt-3 w-full">
                  <Trash2 size={13} /> Clear all saved templates
                </GhostButton>
              )}
            </div>
          </Section>
        </div>
      </div>
    </section>
  );
}
