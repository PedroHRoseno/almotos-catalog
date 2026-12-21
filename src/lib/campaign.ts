import type { PublicCampaign, PublicPromotion } from "@/lib/types";

export const BLACK_NOVEMBER = "BLACK_NOVEMBER";
export const NATAL = "NATAL";
export const IPVA_PAGO = "IPVA_PAGO";

export function isBlackNovember(theme: string | null | undefined) {
  return theme === BLACK_NOVEMBER;
}

export function isNatal(theme: string | null | undefined) {
  return theme === NATAL;
}

export function isIpvaPago(theme: string | null | undefined) {
  return theme === IPVA_PAGO;
}

/** Campanha "a AL Motos paga seu IPVA": o preço já tem o IPVA; a loja paga o imposto. */
export function isIpvaCampaign(item: Pick<PublicPromotion, "kind"> | null | undefined) {
  return item?.kind === "IPVA_INCLUDED";
}

/** Texto do selo do IPVA. Nunca "grátis": é um compromisso da loja. */
export function ipvaBadgeText(item: IpvaItem, short = false) {
  if (short) return item.includesLicensing ? `${ipvaDebts(item)} pagos` : `${ipvaDebts(item)} por nossa conta`;
  return `A AL Motos paga seu ${ipvaDebts(item)}`;
}

type IpvaItem = Pick<PublicPromotion, "ipvaYear" | "includesLicensing">;

/** "IPVA 2027" ou "IPVA e licenciamento 2027", conforme o que a loja prometeu. */
export function ipvaDebts(item: IpvaItem) {
  const what = item.includesLicensing ? "IPVA e licenciamento" : "IPVA";
  return `${what} ${item.ipvaYear ?? ""}`.trim();
}

/** "2026-11-30" → "30/11". */
export function formatDayMonth(isoDate: string) {
  const [, month, day] = isoDate.slice(0, 10).split("-");
  return day && month ? `${day}/${month}` : isoDate;
}

export function promotionDeadline(promotion: Pick<PublicPromotion, "endsOn">) {
  return `até ${formatDayMonth(promotion.endsOn)}`;
}

export function campaignHeadline(campaign: PublicCampaign) {
  if (isIpvaCampaign(campaign)) {
    // Com o licenciamento a frase fica longa: usa a versão curta.
    const promise = ipvaBadgeText(campaign, !!campaign.includesLicensing);
    return isNatal(campaign.theme) ? `Presente de Natal · ${promise}` : promise;
  }
  if (isBlackNovember(campaign.theme)) return `Black November · ${campaign.label} AL Motos`;
  if (isNatal(campaign.theme)) {
    // "Natal" no próprio rótulo dispensa o prefixo ("Feliz Natal · Natal AL Motos").
    return /natal/i.test(campaign.label)
      ? `Feliz Natal · AL Motos`
      : `Feliz Natal · ${campaign.label} AL Motos`;
  }
  return `${campaign.label} AL Motos`;
}
