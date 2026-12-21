import type { PublicPromotion } from "@/lib/types";
import { formatBRL } from "@/lib/vehicle";
import { Gift } from "lucide-react";
import {
  formatDayMonth,
  ipvaBadgeText,
  ipvaDebts,
  isBlackNovember,
  isIpvaCampaign,
  isIpvaPago,
  isNatal,
  promotionDeadline,
} from "@/lib/campaign";
import { Snowflake } from "@/components/snowflake";
import { cn } from "@/lib/utils";

type PromoBadgeProps = {
  promotion: PublicPromotion;
  className?: string;
};

/** Selo da campanha ("SALDÃO") sobre a foto ou ao lado do título. */
export function PromoBadge({ promotion, className }: PromoBadgeProps) {
  const black = isBlackNovember(promotion.theme);
  const natal = isNatal(promotion.theme);
  if (isIpvaCampaign(promotion)) {
    // Selo grande do IPVA: laço no Natal, verde "documento pago" no tema de janeiro.
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.06em] shadow-lg sm:text-[0.8rem]",
          natal
            ? "natal-snow border border-white/80 text-white"
            : isIpvaPago(promotion.theme)
              ? "border border-emerald-400/70 bg-[#09090b] text-emerald-300"
              : "bg-accent text-accent-ink",
          className
        )}
      >
        <Gift aria-hidden className="size-4 shrink-0" />
        <span className="sm:hidden">{ipvaBadgeText(promotion, true)}</span>
        <span className="hidden sm:inline">{ipvaBadgeText(promotion, !!promotion.includesLicensing)}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-[0.08em] shadow-md",
        black
          ? "border border-[var(--bn-gold)]/70 bg-[#09090b] text-[var(--bn-gold)]"
          : natal
            ? "natal-snow border border-white/80 text-white"
            : "bg-accent text-accent-ink",
        className
      )}
    >
      {black && <span aria-hidden className="size-1.5 rounded-full bg-[var(--bn-gold)]" />}
      {natal && <Snowflake className="size-3.5" />}
      {promotion.label}
    </span>
  );
}

type PromoPriceProps = {
  price: number;
  promotion: PublicPromotion;
  /** "card": tamanho compacto do card do estoque. "page": destaque da página da moto. */
  tone?: "card" | "page";
  className?: string;
};

/**
 * Preço promocional. O "de R$ X" só aparece quando a loja comprovou que esse preço
 * ficou anunciado por 30 dias ou mais (vem pronto da API; nada é calculado aqui).
 */
export function PromoPrice({ price, promotion, tone = "card", className }: PromoPriceProps) {
  const black = isBlackNovember(promotion.theme);
  const previous = promotion.previousPrice;
  const muted = "text-ink-subtle";
  if (isIpvaCampaign(promotion)) {
    return (
      <div className={cn("space-y-0.5", className)}>
        <p
          className={cn(
            "font-sans font-extrabold tabular-nums leading-none text-ink",
            tone === "card" ? "text-2xl sm:text-[1.7rem]" : "text-4xl"
          )}
        >
          {formatBRL(price)}
        </p>
        <p className="text-[0.75rem] font-bold uppercase tracking-[0.06em] text-accent">
          {promotion.includesLicensing
            ? `IPVA + licenciamento ${promotion.ipvaYear ?? ""} pagos`
            : `${ipvaDebts(promotion)} pago pela AL Motos`}
        </p>
        <p className={cn("text-[0.7rem] font-semibold uppercase tracking-[0.08em]", muted)}>
          {promotion.includesLicensing ? "Pela AL Motos · compras" : "Compras"} até {formatDayMonth(promotion.endsOn)}
        </p>
      </div>
    );
  }
  return (
    <div className={cn("space-y-0.5", className)}>
      {previous != null && previous > price ? (
        <p className={cn("text-sm tabular-nums", muted)}>
          de{" "}
          <span className="line-through decoration-accent decoration-2">{formatBRL(previous)}</span>{" "}
          por
        </p>
      ) : (
        <p className={cn("text-xs font-semibold uppercase tracking-[0.12em]", muted)}>
          Preço {promotion.label}
        </p>
      )}
      <p
        className={cn(
          "font-sans font-extrabold tabular-nums leading-none",
          tone === "card" ? "text-2xl sm:text-[1.7rem]" : "text-4xl",
          black ? "bn-gold-text" : "text-ink"
        )}
      >
        {formatBRL(price)}
      </p>
      <p className={cn("text-[0.7rem] font-semibold uppercase tracking-[0.08em]", muted)}>
        À vista · {promotionDeadline(promotion)}
      </p>
    </div>
  );
}
