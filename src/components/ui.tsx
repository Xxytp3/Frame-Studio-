import type { ReactNode } from 'react';

/* Small reusable controls for the OLED darkroom theme. */

export function Section({
  title,
  right,
  children,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mb-4 last:mb-0">
      {(title || right) && (
        <div className="mb-2 flex items-center justify-between gap-2">
          {title && (
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">{title}</h3>
          )}
          {right}
        </div>
      )}
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-0.5 flex items-center justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-mono text-[11px] text-ink/80">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[13px] text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] leading-snug text-faint">{hint}</span>}
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-amber/60 bg-amber/25' : 'border-line bg-oled'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[18px] w-[18px] rounded-full transition-all ${
            checked ? 'left-[22px] bg-amber' : 'left-[2px] bg-faint'
          }`}
        />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors ${
            value === o.value
              ? 'border-amber/70 bg-amber/15 text-amber-soft'
              : 'border-line bg-card text-muted active:bg-raised'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
          {label}
        </span>
      )}
      <input
        className="field"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    </label>
  );
}

export function ColorRow({
  label,
  value,
  onChange,
  presets,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  presets?: string[];
}) {
  const hex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000';
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted">{label}</span>
      <div className="flex items-center gap-2">
        {presets?.map((p) => (
          <button
            key={p}
            type="button"
            aria-label={`Use ${p}`}
            onClick={() => onChange(p)}
            className="h-5 w-5 rounded-md border border-white/15 active:scale-95"
            style={{ background: p }}
          />
        ))}
        <span className="hidden font-mono text-[11px] text-ink/70 min-[380px]:inline">
          {value.toUpperCase()}
        </span>
        <input
          type="color"
          className="color-swatch h-7 w-9 rounded-lg"
          value={hex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${label} color`}
        />
      </div>
    </div>
  );
}

export function SheetTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { value: T; label: string; icon: ReactNode }[];
  active: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="no-scrollbar flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-line px-2">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={`relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors ${
            active === t.value ? 'text-amber-soft' : 'text-faint active:text-muted'
          }`}
        >
          {t.icon}
          <span>{t.label}</span>
          {active === t.value && (
            <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-amber" />
          )}
        </button>
      ))}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = '',
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-amber px-4 py-2 text-xs font-semibold text-oled transition active:scale-[0.98] disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  className = '',
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs text-muted transition active:bg-raised disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}
