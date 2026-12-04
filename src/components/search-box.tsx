"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CatalogImage } from "@/components/ui/catalog-image";
import { CATALOG_PATH } from "@/lib/routes";
import { searchVehicles } from "@/lib/search";
import type { PublicVehicle } from "@/lib/types";
import { formatBRL, vehicleImages } from "@/lib/vehicle";
import { cn } from "@/lib/utils";

type SearchBoxProps = {
  value: string;
  onChange: (value: string) => void;
  /**
   * Com `vehicles`, abre a lista de sugestões enquanto digita (página inicial).
   * Sem, só filtra a página em volta (estoque).
   */
  vehicles?: PublicVehicle[];
  placeholder?: string;
  size?: "default" | "lg";
  className?: string;
  autoFocus?: boolean;
};

const MAX_SUGGESTIONS = 5;

export function SearchBox({
  value,
  onChange,
  vehicles,
  placeholder = "Modelo, marca ou ano — ex.: Bros 2025",
  size = "default",
  className,
  autoFocus,
}: SearchBoxProps) {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const suggestions = useMemo(() => {
    if (!vehicles || !value.trim()) return [];
    const { matches, partial } = searchVehicles(vehicles, value);
    return [...matches, ...partial].slice(0, MAX_SUGGESTIONS);
  }, [vehicles, value]);

  const showList = Boolean(vehicles) && open && value.trim().length > 0;

  useEffect(() => {
    setActive(-1);
  }, [value]);

  useEffect(() => {
    if (!showList) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [showList]);

  const resultsHref = `${CATALOG_PATH}?q=${encodeURIComponent(value.trim())}`;

  function submit() {
    if (!vehicles) {
      inputRef.current?.blur();
      return;
    }
    const picked = active >= 0 ? suggestions[active] : null;
    setOpen(false);
    router.push(picked ? `/motos/${picked.slug}` : value.trim() ? resultsHref : CATALOG_PATH);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (showList) setOpen(false);
      else if (value) onChange("");
      return;
    }
    if (!showList || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  }

  const lg = size === "lg";

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      <form
        role="search"
        action={CATALOG_PATH}
        method="get"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={cn(
          "group/search flex items-center gap-2 rounded-full border border-line bg-surface pl-4 pr-1.5",
          "shadow-[0_10px_30px_-20px_rgba(0,0,0,0.6)] transition-[border-color,box-shadow] duration-200",
          "focus-within:border-accent/60 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-accent)_18%,transparent)]",
          lg ? "h-14" : "h-12"
        )}
      >
        <Search
          aria-hidden
          className="size-5 shrink-0 text-ink-subtle transition-colors group-focus-within/search:text-accent"
        />
        <label htmlFor={`${listId}-input`} className="sr-only">
          Buscar moto
        </label>
        <input
          ref={inputRef}
          id={`${listId}-input`}
          type="search"
          name="q"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
          role={vehicles ? "combobox" : undefined}
          aria-expanded={vehicles ? showList : undefined}
          aria-controls={vehicles ? listId : undefined}
          aria-autocomplete={vehicles ? "list" : undefined}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className={cn(
            "h-full w-full min-w-0 flex-1 bg-transparent text-ink outline-none",
            "placeholder:text-ink-subtle [&::-webkit-search-cancel-button]:hidden",
            lg ? "text-base" : "text-[0.95rem]"
          )}
        />
        {value && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <X className="size-4" />
          </button>
        )}
        {vehicles && (
          <button
            type="submit"
            aria-label="Buscar"
            className={cn(
              "grid shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-colors hover:bg-accent-hover",
              lg ? "size-11" : "size-9"
            )}
          >
            <ArrowRight className="size-5" />
          </button>
        )}
      </form>

      {showList && (
        <div
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-surface text-left",
            "shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
          )}
        >
          {suggestions.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Sugestões" className="max-h-[22rem] overflow-y-auto p-1.5">
              {suggestions.map((v, i) => (
                <li
                  key={v.slug}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                >
                  <Link
                    href={`/motos/${v.slug}`}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl p-2 transition-colors",
                      i === active ? "bg-surface-hover" : "hover:bg-surface-hover"
                    )}
                  >
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-canvas-soft">
                      <CatalogImage
                        src={vehicleImages(v)[0]}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {v.model}
                      </span>
                      <span className="block truncate text-xs text-ink-subtle">
                        {v.brand} · {v.year}
                      </span>
                    </span>
                    {v.suggestedPrice != null && (
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                        {formatBRL(v.suggestedPrice)}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-4 text-sm text-ink-muted">
              Nenhuma moto parecida com “{value.trim()}” agora. Veja as sugestões no estoque.
            </p>
          )}
          <Link
            href={resultsHref}
            onClick={() => setOpen(false)}
            className="flex items-center justify-between border-t border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
          >
            Ver resultados para “{value.trim()}”
            <ArrowRight className="size-4 text-accent" />
          </Link>
        </div>
      )}
    </div>
  );
}
