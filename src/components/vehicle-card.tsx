"use client";

import { CatalogImage } from "@/components/ui/catalog-image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { PublicVehicle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildWhatsAppLink } from "@/lib/api";
import { describeColor, formatBRL, formatFipePercent, formatKm, vehicleImages } from "@/lib/vehicle";
import { Badge } from "@/components/ui/badge";
import { PromoBadge, PromoPrice } from "@/components/promo-price";
import { ipvaDebts, isBlackNovember, isIpvaCampaign, isNatal } from "@/lib/campaign";
import { cn } from "@/lib/utils";

type VehicleCardProps = {
  vehicle: PublicVehicle;
  /** Prioriza o carregamento das primeiras fotos visíveis (LCP). */
  priority?: boolean;
};

export function VehicleCard({ vehicle, priority = false }: VehicleCardProps) {
  const images = vehicleImages(vehicle);
  const hasMultiple = images.length > 1;
  const color = describeColor(vehicle.color);
  const promotion = vehicle.promotion ?? null;
  const blackPromo = promotion != null && isBlackNovember(promotion.theme);
  const natalPromo = promotion != null && isNatal(promotion.theme);
  const showFipe = vehicle.isBelowFipe && vehicle.fipeDiscountPercentage != null;

  const ipvaPaid = promotion && isIpvaCampaign(promotion) ? ipvaDebts(promotion) : null;

  const waLink = useMemo(
    () =>
      buildWhatsAppLink({
        model: vehicle.model,
        suggestedPrice: vehicle.suggestedPrice,
        promotionLabel: promotion?.label,
        ipvaPaid,
      }),
    [vehicle.model, vehicle.suggestedPrice, promotion?.label, ipvaPaid]
  );
  const hasPrice = vehicle.suggestedPrice != null;
  const ctaLabel = hasPrice ? "Tenho interesse" : "Consultar preço";
  const ctaAria = hasPrice
    ? `Tenho interesse na ${vehicle.brand} ${vehicle.model} no WhatsApp`
    : `Consultar preço da ${vehicle.brand} ${vehicle.model} no WhatsApp`;

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: hasMultiple });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Record<number, boolean>>({});

  const [fits, setFits] = useState<Record<number, "cover" | "contain">>({});

  const markLoaded = useCallback((idx: number, img: HTMLImageElement) => {
    setLoadedSlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
    // Foto perto de 4:3 preenche o quadro; foto em pé (celular) ou muito larga
    // aparece inteira sobre um fundo desfocado dela mesma, sem cortar a moto.
    const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const fit = ratio >= 1.15 && ratio <= 1.7 ? "cover" : "contain";
    setFits((prev) => (prev[idx] === fit ? prev : { ...prev, [idx]: fit }));
  }, []);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <Card
      className={cn(
        "group flex h-full flex-col border-line-soft/80 bg-surface",
        "transition-[transform,border-color,box-shadow] duration-500 ease-out-expo",
        "hover:-translate-y-1 hover:border-line hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]",
        blackPromo && "bn-promo-ring",
        natalPromo && "natal-promo-ring",
        promotion && !blackPromo && !natalPromo && "ring-2 ring-accent"
      )}
    >
      {/* Foto: nada fica por cima da moto além dos selos no canto. */}
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-canvas-soft">
        <div ref={emblaRef} className="absolute inset-0 overflow-hidden">
          <div className="flex h-full">
            {images.map((src, idx) => {
              const fit = fits[idx] ?? "contain";
              return (
                <div
                  className="relative h-full min-w-0 flex-[0_0_100%] overflow-hidden"
                  key={`${src}-${idx}`}
                >
                  {!loadedSlides[idx] && (
                    <div className="absolute inset-0 z-10 animate-pulse bg-surface-hover" />
                  )}
                  {fit === "contain" && (
                    <CatalogImage
                      src={src}
                      alt=""
                      aria-hidden
                      fill
                      className="scale-125 object-cover opacity-60 blur-2xl"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  )}
                  <CatalogImage
                    src={src}
                    alt={`${vehicle.brand} ${vehicle.model} — foto ${idx + 1}`}
                    fill
                    className={cn(
                      "transition-transform duration-700 ease-out-expo md:group-hover:scale-[1.04]",
                      fit === "cover" ? "object-cover" : "object-contain"
                    )}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    priority={priority && idx === 0}
                    onLoad={(e: React.SyntheticEvent<HTMLImageElement>) => markLoaded(idx, e.currentTarget)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {hasMultiple && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-14 bg-gradient-to-b from-black/50 to-transparent"
          />
        )}

        {hasMultiple && (
          <div className="absolute inset-x-0 top-0 z-20 flex gap-1 p-3">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ver foto ${i + 1} de ${images.length}`}
                onClick={() => emblaApi?.scrollTo(i)}
                className="group/seg h-4 flex-1"
              >
                <span
                  className={cn(
                    "block h-1 w-full rounded-full transition-colors duration-300",
                    i === selectedIndex
                      ? "bg-white"
                      : "bg-white/35 group-hover/seg:bg-white/60"
                  )}
                />
              </button>
            ))}
          </div>
        )}

        {(promotion || showFipe) && (
          <div
            className={cn(
              "absolute left-3 z-30 flex flex-col items-start gap-1.5",
              hasMultiple ? "top-9" : "top-3"
            )}
          >
            {promotion && <PromoBadge promotion={promotion} />}
            {showFipe && (
              <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white shadow-md">
                🔥 {formatFipePercent(vehicle.fipeDiscountPercentage as number)}% Abaixo da FIPE
              </span>
            )}
          </div>
        )}

        {hasMultiple && (
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 z-20 hidden items-center justify-between px-2 md:flex">
            <Button
              variant="glass"
              size="icon"
              aria-label="Foto anterior"
              onClick={() => emblaApi?.scrollPrev()}
              className="pointer-events-auto size-9 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="glass"
              size="icon"
              aria-label="Próxima foto"
              onClick={() => emblaApi?.scrollNext()}
              className="pointer-events-auto size-9 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            >
              <ChevronRight />
            </Button>
          </div>
        )}

        {hasMultiple && (
          <span className="absolute bottom-2.5 right-2.5 z-20 rounded-full bg-black/55 px-2 py-0.5 text-[0.7rem] font-medium tabular-nums text-white backdrop-blur-md">
            {selectedIndex + 1}/{images.length}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div>
          <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-accent">
            {vehicle.brand}
          </p>
          <h3 className="mt-1 font-sans text-lg font-bold leading-snug tracking-tight text-ink sm:text-xl">
            <Link href={`/motos/${vehicle.slug}`} className="hover:underline">
              {vehicle.model}
            </Link>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
          <span className="tabular-nums">{vehicle.year}</span>
          <span aria-hidden className="size-1 rounded-full bg-ink-subtle/50" />
          <span className="tabular-nums">{formatKm(vehicle.kilometersDriven)}</span>
          <span aria-hidden className="size-1 rounded-full bg-ink-subtle/50" />
          <span className="inline-flex items-center gap-1.5">
            {color.swatch && (
              <span
                aria-hidden
                className="size-3 rounded-full border border-line"
                style={{ backgroundColor: color.swatch }}
              />
            )}
            {color.label}
          </span>
        </div>

        {vehicle.suggestedPrice != null && promotion ? (
          <PromoPrice price={vehicle.suggestedPrice} promotion={promotion} tone="card" />
        ) : vehicle.suggestedPrice != null ? (
          <p className="font-sans text-2xl font-extrabold tabular-nums text-ink">
            {formatBRL(vehicle.suggestedPrice)}
          </p>
        ) : null}

        {vehicle.tags && vehicle.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {vehicle.tags.slice(0, 3).map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        )}

        <Button
          asChild
          variant="whatsapp"
          className="mt-auto w-full min-h-11 text-sm sm:text-base"
        >
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ctaAria}
          >
            <MessageCircle />
            {ctaLabel}
          </a>
        </Button>
      </div>
    </Card>
  );
}
