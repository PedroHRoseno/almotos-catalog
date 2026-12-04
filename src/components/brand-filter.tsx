"use client";

import { cn } from "@/lib/utils";

export const ALL_BRANDS = "ALL";

export type FilterOption = { key: string; label: string; count?: number };

type ChipGroupProps = {
  label: string;
  options: FilterOption[];
  /** Chave ativa; `null` = nenhuma (grupo de filtros opcionais). */
  value: string | null;
  onChange: (key: string) => void;
  className?: string;
};

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
        "transition-[background-color,border-color,color,transform] duration-200 ease-out-expo",
        "active:scale-[0.97]",
        active
          ? "border-accent/40 bg-accent/15 text-accent"
          : "border-line bg-surface/60 text-ink-muted hover:border-ink-subtle hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

export function ChipGroup({ label, options, value, onChange, className }: ChipGroupProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2", className)}>
      {options.map((opt) => (
        <FilterChip key={opt.key} active={opt.key === value} onClick={() => onChange(opt.key)}>
          {opt.label}
          {opt.count != null && (
            <span className="tabular-nums text-xs opacity-60">{opt.count}</span>
          )}
        </FilterChip>
      ))}
    </div>
  );
}
