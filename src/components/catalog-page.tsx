"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BellRing, RotateCw, SearchX, SlidersHorizontal } from "lucide-react";
import { buildWhatsAppLink, fetchPublicVehicles } from "@/lib/api";
import type { PublicVehicle } from "@/lib/types";
import { ALL_BRANDS, ChipGroup, FilterChip } from "@/components/brand-filter";
import { CatalogHero } from "@/components/catalog-hero";
import { SearchBox } from "@/components/search-box";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, shellClass } from "@/components/site-header";
import { VehicleCard } from "@/components/vehicle-card";
import { CatalogGridSkeleton } from "@/components/vehicle-card-skeleton";
import { BlurFade } from "@/components/ui/blur-fade";
import { Button } from "@/components/ui/button";
import { brandKey, groupBrands, searchVehicles, suggestAlternatives } from "@/lib/search";
import { cn } from "@/lib/utils";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; vehicles: PublicVehicle[] };

type QuickFilter = {
  key: string;
  label: string;
  test: (v: PublicVehicle) => boolean;
};

/** Atalhos de filtro; só aparecem quando separam parte do estoque. */
const QUICK_FILTERS: QuickFilter[] = [
  { key: "zero", label: "0 km", test: (v) => v.kilometersDriven === 0 },
  { key: "fipe", label: "Abaixo da FIPE", test: (v) => Boolean(v.isBelowFipe) },
  { key: "promo", label: "Em promoção", test: (v) => v.promotion != null },
  {
    key: "ate10",
    label: "Até R$ 10 mil",
    test: (v) => v.suggestedPrice != null && v.suggestedPrice <= 10_000,
  },
  {
    key: "ate20",
    label: "Até R$ 20 mil",
    test: (v) => v.suggestedPrice != null && v.suggestedPrice <= 20_000,
  },
];

const gridClass = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";

function VehicleGrid({ vehicles }: { vehicles: PublicVehicle[] }) {
  return (
    <div className={gridClass}>
      {vehicles.map((vehicle, idx) => (
        <BlurFade
          key={vehicle.slug || `${vehicle.brand}-${vehicle.model}-${idx}`}
          delay={Math.min(idx, 8) * 0.05}
          animateOnScroll={idx > 2}
          className="h-full"
        >
          <VehicleCard vehicle={vehicle} priority={idx < 3} />
        </BlurFade>
      ))}
    </div>
  );
}

export function CatalogPage({
  initialVehicles,
  initialQuery = "",
}: {
  initialVehicles?: PublicVehicle[];
  initialQuery?: string;
}) {
  const [state, setState] = useState<LoadState>(
    initialVehicles
      ? { status: "ready", vehicles: initialVehicles }
      : { status: "loading" }
  );
  const [brand, setBrand] = useState<string>(ALL_BRANDS);
  const [quick, setQuick] = useState<string[]>([]);
  const [query, setQuery] = useState(initialQuery);

  const load = useCallback(() => {
    let cancelled = false;
    setState({ status: "loading" });

    fetchPublicVehicles()
      .then((vehicles) => {
        if (!cancelled) setState({ status: "ready", vehicles });
      })
      .catch((e) => {
        if (cancelled) return;
        setState({
          status: "error",
          message: e instanceof Error ? e.message : "Erro ao carregar catálogo",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (initialVehicles !== undefined) return;
    return load();
  }, [initialVehicles, load]);

  // A busca filtra na hora; a URL acompanha (link compartilhável) sem recarregar.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const q = query.trim();
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, "", url);
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [query]);

  const vehicles = useMemo(
    () => (state.status === "ready" ? state.vehicles : []),
    [state]
  );

  const brands = useMemo(() => groupBrands(vehicles), [vehicles]);

  const quickOptions = useMemo(
    () =>
      QUICK_FILTERS.map((f) => ({ ...f, count: vehicles.filter(f.test).length })).filter(
        (f) => f.count > 0 && f.count < vehicles.length
      ),
    [vehicles]
  );

  const filtered = useMemo(() => {
    const active = QUICK_FILTERS.filter((f) => quick.includes(f.key));
    return vehicles.filter(
      (v) =>
        (brand === ALL_BRANDS || brandKey(v.brand) === brand) &&
        active.every((f) => f.test(v))
    );
  }, [vehicles, brand, quick]);

  const result = useMemo(() => searchVehicles(filtered, query), [filtered, query]);
  const hasQuery = result.words.length > 0;
  const hasFilters = brand !== ALL_BRANDS || quick.length > 0;

  const alternatives = useMemo(() => {
    if (result.matches.length > 0) return [];
    if (result.partial.length > 0) return result.partial.slice(0, 6);
    return hasQuery ? suggestAlternatives(vehicles, query) : vehicles.slice(0, 3);
  }, [result, hasQuery, vehicles, query]);

  const total = state.status === "ready" ? vehicles.length : null;
  const trimmed = query.trim();

  function toggleQuick(key: string) {
    setQuick((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      // Faixas de preço são excludentes entre si.
      const withoutPrice = key.startsWith("ate") ? prev.filter((k) => !k.startsWith("ate")) : prev;
      return [...withoutPrice, key];
    });
  }

  function clearAll() {
    setQuery("");
    setBrand(ALL_BRANDS);
    setQuick([]);
  }

  const notifyLink = buildWhatsAppLink({
    text: `Olá! Procurei "${trimmed}" no catálogo da Al Motos e não encontrei. Podem me avisar quando chegar uma?`,
  });

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader />
      <CatalogHero total={total} />

      {/* Busca e filtros acompanham a rolagem, logo abaixo do cabeçalho. */}
      <div className="sticky top-16 z-30 border-b border-line-soft/80 bg-canvas/85 backdrop-blur-xl sm:top-18">
        <div className={cn(shellClass, "space-y-3 py-3")}>
          <SearchBox value={query} onChange={setQuery} />

          {state.status === "ready" && (
            <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              <SlidersHorizontal aria-hidden className="size-4 shrink-0 text-ink-subtle" />
              {brands.length > 1 && (
                <ChipGroup
                  label="Filtrar por marca"
                  options={[{ key: ALL_BRANDS, label: "Todas" }, ...brands]}
                  value={brand}
                  onChange={setBrand}
                />
              )}
              {quickOptions.length > 0 && (
                <>
                  <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />
                  <div role="group" aria-label="Atalhos" className="flex gap-2">
                    {quickOptions.map((f) => (
                      <FilterChip
                        key={f.key}
                        active={quick.includes(f.key)}
                        onClick={() => toggleQuick(f.key)}
                      >
                        {f.label}
                      </FilterChip>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <main className={cn(shellClass, "flex-1 py-6 sm:py-8")}>
        {state.status === "ready" && (
          <div className="mb-5 flex items-center justify-between gap-4 text-sm text-ink-subtle">
            <p aria-live="polite">
              {result.matches.length > 0 ? (
                <>
                  Mostrando{" "}
                  <span className="font-semibold tabular-nums text-ink">
                    {result.matches.length}
                  </span>{" "}
                  {result.matches.length === 1 ? "moto" : "motos"}
                  {hasQuery && ` para “${trimmed}”`}
                </>
              ) : (
                "Nenhuma moto encontrada"
              )}
            </p>
            {(hasQuery || hasFilters) && (
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}

        {state.status === "loading" && <CatalogGridSkeleton count={6} />}

        {state.status === "error" && (
          <div className="mx-auto max-w-md rounded-card border border-line bg-surface p-8 text-center">
            <AlertTriangle className="mx-auto size-8 text-accent" />
            <h2 className="mt-4 font-display text-lg font-bold text-ink">
              Não conseguimos carregar o catálogo
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{state.message}</p>
            <Button variant="outline" className="mt-6" onClick={load}>
              <RotateCw />
              Tentar novamente
            </Button>
          </div>
        )}

        {state.status === "ready" && result.matches.length > 0 && (
          <VehicleGrid vehicles={result.matches} />
        )}

        {state.status === "ready" && result.matches.length === 0 && (
          <div className="space-y-10">
            <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="flex gap-4">
                <SearchX className="mt-0.5 size-7 shrink-0 text-ink-subtle" />
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {hasQuery
                      ? `Não temos “${trimmed}” no estoque agora`
                      : "Nenhuma moto com esses filtros"}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {hasQuery
                      ? "Chega moto nova toda semana. Deixe a loja avisar você quando entrar uma — ou veja as parecidas abaixo."
                      : "Tire algum filtro ou veja as sugestões abaixo."}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                {hasQuery && (
                  <Button asChild variant="whatsapp" className="min-h-11">
                    <a href={notifyLink} target="_blank" rel="noopener noreferrer">
                      <BellRing />
                      Me avise quando chegar
                    </a>
                  </Button>
                )}
                <Button variant="outline" className="min-h-11" onClick={clearAll}>
                  Ver todas as motos
                </Button>
              </div>
            </div>

            {alternatives.length > 0 && (
              <section aria-labelledby="alternatives-heading">
                <h2
                  id="alternatives-heading"
                  className="mb-5 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl"
                >
                  {result.partial.length > 0
                    ? "Parecidas com a sua busca"
                    : "Talvez você goste destas"}
                </h2>
                <VehicleGrid vehicles={alternatives} />
              </section>
            )}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
