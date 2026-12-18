import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, Frame as FrameIcon, Loader2 } from 'lucide-react';
import { BottomTabBar } from './components/BottomTabBar';
import type { TabKey } from './components/BottomTabBar';
import { CollageWorkspace } from './components/CollageWorkspace';
import { FrameWorkspace } from './components/FrameWorkspace';
import type { FrameExportFn } from './components/FrameWorkspace';
import { StudioWorkspace } from './components/StudioWorkspace';
import { EXPORT_TARGETS } from './lib/export';
import {
  DEFAULT_SETTINGS,
  loadSavedTemplates,
  loadSettings,
  persistSavedTemplates,
  persistSettings,
} from './lib/storage';
import type { AppSettings, ExportTarget } from './lib/storage';
import type { FrameTemplate } from './types/template';

const SUBTITLES: Record<TabKey, string> = {
  frame: 'Single Frame · EXIF Editor',
  collage: 'Collage · Grid & Film Strip',
  studio: 'My Studio · Presets & Settings',
};

export default function App() {
  const [tab, setTab] = useState<TabKey>('frame');
  const [savedTemplates, setSavedTemplates] = useState<FrameTemplate[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ ...DEFAULT_SETTINGS });
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const toastTimer = useRef<number | null>(null);
  const frameExportRef = useRef<FrameExportFn | null>(null);
  const collageExportRef = useRef<FrameExportFn | null>(null);
  const frameApplyRef = useRef<((template: FrameTemplate) => void) | null>(null);

  const notify = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  /* ---------------- Persisted state (Capacitor Preferences) ---------------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      const [templates, storedSettings] = await Promise.all([loadSavedTemplates(), loadSettings()]);
      if (!alive) return;
      setSavedTemplates(templates);
      setSettings(storedSettings);
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------------- Saved templates ---------------- */
  const handleSaveTemplate = useCallback(
    (tpl: FrameTemplate) => {
      setSavedTemplates((prev) => {
        const next = [tpl, ...prev];
        void persistSavedTemplates(next);
        return next;
      });
      notify(`Saved “${tpl.name}” to My Studio.`);
    },
    [notify],
  );

  const handleDeleteTemplate = useCallback((id: string) => {
    setSavedTemplates((prev) => {
      const next = prev.filter((t) => t.id !== id);
      void persistSavedTemplates(next);
      return next;
    });
  }, []);

  const handleClearSaved = useCallback(() => {
    setSavedTemplates([]);
    void persistSavedTemplates([]);
  }, []);

  /* ---------------- Apply a saved template in the Frame tab ---------------- */
  const handleApplyTemplate = useCallback(
    (tpl: FrameTemplate) => {
      frameApplyRef.current?.(tpl);
      setTab('frame');
      setMenuOpen(false);
      notify(`Applied “${tpl.name}”.`);
    },
    [notify],
  );

  /* ---------------- Settings ---------------- */
  const handleSettingsChange = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        void persistSettings(next);
        return next;
      });
    },
    [],
  );

  /* ---------------- Export ---------------- */
  const runExport = useCallback(
    async (target: ExportTarget) => {
      setMenuOpen(false);
      const fn = tab === 'frame' ? frameExportRef.current : tab === 'collage' ? collageExportRef.current : null;
      if (!fn) {
        notify('Open Frame or Collage to export.');
        return;
      }
      setBusy(true);
      try {
        const msg = await fn(target);
        notify(msg);
      } catch (err) {
        notify(`Export failed: ${err instanceof Error ? err.message : 'unknown error'}`);
      } finally {
        setBusy(false);
      }
    },
    [tab, notify],
  );

  const defaultTargetLabel =
    EXPORT_TARGETS.find((t) => t.value === settings.defaultTarget)?.label ?? 'Export';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-oled text-ink">
      {/* Top bar */}
      <header className="safe-top z-30 shrink-0 border-b border-line bg-oled/95">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber text-oled">
              <FrameIcon size={17} strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold tracking-[0.16em] text-ink">
                FRAME STUDIO
              </p>
              <p className="truncate text-[9px] uppercase tracking-[0.16em] text-faint">
                {SUBTITLES[tab]}
              </p>
            </div>
          </div>

          {tab !== 'studio' && (
            <div className="relative flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => runExport(settings.defaultTarget)}
                disabled={busy}
                aria-label={`Export ${defaultTargetLabel}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber pl-3 pr-2.5 text-xs font-semibold text-oled transition active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                <span>{busy ? 'Exporting' : 'Export'}</span>
              </button>
              <button
                type="button"
                aria-label="Choose export size"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 w-7 items-center justify-center rounded-full border border-line bg-card text-muted active:bg-raised"
              >
                <ChevronDown
                  size={14}
                  className={menuOpen ? 'rotate-180 transition-transform' : 'transition-transform'}
                />
              </button>

              {menuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close export menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-11 z-50 w-60 overflow-hidden rounded-2xl border border-line bg-drawer p-1.5 shadow-sheet">
                    <p className="px-2.5 pb-1 pt-1.5 text-[10px] uppercase tracking-[0.16em] text-faint">
                      Export size
                    </p>
                    {EXPORT_TARGETS.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => runExport(t.value)}
                        disabled={busy}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left active:bg-raised disabled:opacity-50"
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-ink">{t.label}</span>
                          <span className="block text-[10px] text-faint">
                            {t.detail} · {settings.exportFormat.toUpperCase()}
                          </span>
                        </span>
                        {settings.defaultTarget === t.value && (
                          <span className="shrink-0 rounded-full bg-amber/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber">
                            Default
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Workspaces (kept mounted so edits survive tab switches) */}
      <main
        className="flex min-h-0 flex-1 flex-col"
        style={{ paddingBottom: 'calc(60px + env(safe-area-inset-bottom, 0px))' }}
      >
        <FrameWorkspace
          visible={tab === 'frame'}
          settings={settings}
          savedTemplates={savedTemplates}
          onSaveTemplate={handleSaveTemplate}
          notify={notify}
          exportRef={frameExportRef}
          applyRef={frameApplyRef}
        />
        <CollageWorkspace
          visible={tab === 'collage'}
          settings={settings}
          notify={notify}
          exportRef={collageExportRef}
        />
        <StudioWorkspace
          visible={tab === 'studio'}
          savedTemplates={savedTemplates}
          settings={settings}
          onApply={handleApplyTemplate}
          onDelete={handleDeleteTemplate}
          onClearSaved={handleClearSaved}
          onSettingsChange={handleSettingsChange}
          notify={notify}
        />
      </main>

      <BottomTabBar
        active={tab}
        onChange={(next) => {
          setTab(next);
          setMenuOpen(false);
        }}
      />

      {/* Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
          style={{ bottom: 'calc(76px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="flex max-w-sm items-start gap-2 rounded-2xl border border-line bg-[#1B1B20] px-3.5 py-2.5 text-xs leading-snug text-ink shadow-sheet">
            <Check size={14} className="mt-0.5 shrink-0 text-amber" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
