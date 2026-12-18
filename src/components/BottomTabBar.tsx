import { FolderHeart, Frame as FrameIcon, LayoutGrid } from 'lucide-react';

export type TabKey = 'frame' | 'collage' | 'studio';

const TABS = [
  { key: 'frame', label: 'Frame', icon: FrameIcon },
  { key: 'collage', label: 'Collage', icon: LayoutGrid },
  { key: 'studio', label: 'My Studio', icon: FolderHeart },
] as const;

export function BottomTabBar({
  active,
  onChange,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
}) {
  return (
    <nav
      aria-label="Main navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[#101013]/95 backdrop-blur-xl"
    >
      <div className="mx-auto grid h-[60px] max-w-xl grid-cols-3">
        {TABS.map(({ key, label, icon: Icon }) => {
          const on = active === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              aria-current={on ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                on ? 'text-amber' : 'text-faint active:text-muted'
              }`}
            >
              {on && <span className="absolute top-0 h-[2px] w-9 rounded-full bg-amber" />}
              <Icon size={20} strokeWidth={on ? 2.2 : 1.8} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
