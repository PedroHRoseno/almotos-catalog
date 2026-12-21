import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, shellClass } from "@/components/site-header";
import { VehicleGallery } from "@/components/vehicle-gallery";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PromoBadge, PromoPrice } from "@/components/promo-price";
import { formatDayMonth, ipvaDebts, isIpvaCampaign } from "@/lib/campaign";
import { getCatalogVehicle, getCatalogVehicles } from "@/lib/catalog";
import { buildWhatsAppLink } from "@/lib/api";
import { describeColor, formatBRL, formatFipePercent, formatKm, vehicleImages, vehicleTitle } from "@/lib/vehicle";
import { cn } from "@/lib/utils";

type PageProps = { params: { slug: string } };

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const vehicles = await getCatalogVehicles();
    return vehicles.map((v) => ({ slug: v.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const vehicle = await getCatalogVehicle(params.slug);
  if (!vehicle) return { title: "Moto não encontrada | AL Motos" };
  const title = `${vehicleTitle(vehicle)} ${vehicle.year}`;
  const images = vehicleImages(vehicle);
  return {
    title: `${title} | AL Motos`,
    description:
      vehicle.description ||
      (vehicle.suggestedPrice != null
        ? `${title} disponível na Al Motos em Caruaru. Financiamento em até 48x.`
        : `${title} disponível na Al Motos em Caruaru. Consulte preço no WhatsApp.`),
    openGraph: {
      title,
      description: "Estoque real da Al Motos · Caruaru/PE",
      images: images[0] ? [{ url: images[0] }] : undefined,
    },
  };
}

export default async function MotoPage({ params }: PageProps) {
  const vehicle = await getCatalogVehicle(params.slug);
  if (!vehicle) notFound();

  const title = vehicleTitle(vehicle);
  const color = describeColor(vehicle.colorLabel || vehicle.color);
  const images = vehicleImages(vehicle);
  const promotion = vehicle.promotion ?? null;
  const wa = buildWhatsAppLink({
    model: `${vehicle.brand} ${vehicle.model}`,
    suggestedPrice: vehicle.suggestedPrice,
    promotionLabel: promotion?.label,
    ipvaPaid: promotion && isIpvaCampaign(promotion) ? ipvaDebts(promotion) : null,
  });
  const hasPrice = vehicle.suggestedPrice != null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name: title,
    brand: vehicle.brand,
    model: vehicle.model,
    vehicleModelDate: String(vehicle.year),
    mileageFromOdometer: {
      "@type": "QuantitativeValue",
      value: vehicle.kilometersDriven,
      unitCode: "KMT",
    },
    image: images,
    description: vehicle.description || undefined,
    offers:
      vehicle.suggestedPrice != null
        ? {
            "@type": "Offer",
            priceCurrency: "BRL",
            price: vehicle.suggestedPrice,
            availability: "https://schema.org/InStock",
            ...(promotion ? { priceValidUntil: promotion.endsOn } : {}),
          }
        : undefined,
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className={cn(shellClass, "flex-1 py-8 sm:py-12")}>
        <p className="text-sm text-ink-subtle">
          <Link href="/estoque" className="hover:text-ink">
            Catálogo
          </Link>
          <span className="mx-2">/</span>
          {vehicle.brand}
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <VehicleGallery images={images} alt={title} />

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                {vehicle.brand}
              </p>
              {promotion && <PromoBadge promotion={promotion} />}
            </div>
            <h1 className="font-sans text-4xl font-bold tracking-tight text-ink">
              {vehicle.model}
            </h1>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-ink-muted">
              <span className="tabular-nums">{vehicle.year}</span>
              <span aria-hidden>·</span>
              <span className="tabular-nums">{formatKm(vehicle.kilometersDriven)}</span>
              <span aria-hidden>·</span>
              <span>{color.label}</span>
            </div>
            {vehicle.suggestedPrice != null && promotion ? (
              <div className="space-y-2">
                <PromoPrice price={vehicle.suggestedPrice} promotion={promotion} tone="page" />
                {promotion.kind === "IPVA_INCLUDED" ? (
                  <p className="text-xs text-ink-subtle">
                    {promotion.legalNote ||
                      `A AL Motos paga ${ipvaDebts(promotion)} desta moto nas compras até ${formatDayMonth(promotion.endsOn)}.`}{" "}
                    O compromisso vem escrito no recibo e no contrato. Financiamento sujeito a análise de crédito.
                  </p>
                ) : (
                  <p className="text-xs text-ink-subtle">
                    Oferta do {promotion.campaignName} válida até {formatDayMonth(promotion.endsOn)} ou
                    enquanto a moto estiver disponível. Financiamento sujeito a análise de crédito.
                  </p>
                )}
              </div>
            ) : vehicle.suggestedPrice != null ? (
              <p className="font-sans text-3xl font-bold tabular-nums text-ink">
                {formatBRL(vehicle.suggestedPrice)}
              </p>
            ) : null}
            {vehicle.fipeValue != null && vehicle.suggestedPrice != null ? (
              <div className="space-y-3 rounded-card border border-line bg-surface p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                  Comparação com a Tabela FIPE
                </p>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-ink-subtle">FIPE de referência</dt>
                    <dd className="text-lg font-semibold tabular-nums text-ink">
                      {formatBRL(vehicle.fipeValue)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-subtle">Preço da loja</dt>
                    <dd className="text-lg font-semibold tabular-nums text-ink">
                      {formatBRL(vehicle.suggestedPrice)}
                    </dd>
                  </div>
                </dl>
                {vehicle.isBelowFipe &&
                vehicle.fipeSavingsAmount != null &&
                vehicle.fipeDiscountPercentage != null ? (
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    {`Economia de ${formatBRL(vehicle.fipeSavingsAmount)} (${formatFipePercent(vehicle.fipeDiscountPercentage)}% abaixo da FIPE)`}
                  </p>
                ) : vehicle.fipeDiscountPercentage != null && vehicle.fipeDiscountPercentage > 3 ? (
                  <p className="text-sm font-medium text-ink-muted">
                    {formatFipePercent(vehicle.fipeDiscountPercentage)}% acima da Tabela FIPE
                  </p>
                ) : (
                  <p className="text-sm font-medium text-ink-muted">
                    Preço alinhado com a Tabela FIPE
                  </p>
                )}
              </div>
            ) : null}
            {vehicle.tags && vehicle.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {vehicle.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            ) : null}
            {vehicle.description ? (
              <p className="text-base leading-relaxed text-ink-muted">
                {vehicle.description}
              </p>
            ) : (
              <p className="text-base leading-relaxed text-ink-muted">
                {hasPrice
                  ? "Moto selecionada pela Al Motos em Caruaru. Financiamento em até 48x e cartão em até 21x."
                  : "Moto selecionada pela Al Motos em Caruaru. Preço sob consulta — financiamento em até 48x e cartão em até 21x."}
              </p>
            )}
            <Button asChild variant="whatsapp" className="w-full min-h-12">
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <MessageCircle />
                {hasPrice ? "Tenho interesse no WhatsApp" : "Consultar preço no WhatsApp"}
              </a>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
