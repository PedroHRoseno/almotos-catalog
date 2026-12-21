import type { PublicVehicle } from "@/lib/types";
import { formatBRL } from "@/lib/vehicle";

export async function fetchPublicVehicles(): Promise<PublicVehicle[]> {
  const res = await fetch("/api/catalog/vehicles", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Falha ao carregar catálogo (HTTP ${res.status})`);
  }
  return (await res.json()) as PublicVehicle[];
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** Fallback se NEXT_PUBLIC_WHATSAPP_URL não estiver no deploy. */
export const DEFAULT_WHATSAPP_E164 = "5581921416069";

/**
 * Número do CTA. Fonte: NEXT_PUBLIC_WHATSAPP_URL no deploy do catálogo (Vercel).
 * Aceita https://wa.me/5581…, api.whatsapp.com/send?phone=… ou só dígitos.
 * Links /message/CODE do Instagram não são usados — quebram com text=.
 */
export function whatsappPhone() {
  const configured = process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      const fromQuery = url.searchParams.get("phone");
      if (fromQuery && digitsOnly(fromQuery).length >= 10) {
        return digitsOnly(fromQuery);
      }
      if (!url.pathname.includes("/message/")) {
        const fromPath = url.pathname.match(/(\d{10,15})/);
        if (fromPath) return fromPath[1];
      }
    } catch {
      const raw = digitsOnly(configured);
      if (raw.length >= 10 && raw.length <= 15) return raw;
    }
  }
  return DEFAULT_WHATSAPP_E164;
}

export function buildWhatsAppLink(params: {
  model?: string;
  suggestedPrice?: number | null;
  /** Ex.: "Saldão" — a mensagem cita a campanha junto do preço promocional. */
  promotionLabel?: string | null;
  /** Campanha de IPVA: a mensagem cita o que a loja paga ("IPVA e licenciamento 2027"). */
  ipvaPaid?: string | null;
  text?: string;
} = {}) {
  // Evitar "vendedor"/"atendente"/"financiamento": o bot do Chatwoot faz handoff
  // imediato nessas palavras. A abertura precisa deixar a IA buscar o estoque.
  let text =
    params.text ??
    "Olá! Vi o catálogo da Al Motos e gostaria de ver as motos disponíveis.";
  if (!params.text && params.model && params.suggestedPrice != null && params.ipvaPaid) {
    text = `Olá! Vi a ${params.model} por ${formatBRL(params.suggestedPrice)} com ${params.ipvaPaid} por conta da Al Motos e gostaria de saber se ainda está disponível.`;
  } else if (!params.text && params.model && params.suggestedPrice != null && params.promotionLabel) {
    text = `Olá! Vi a ${params.model} no ${params.promotionLabel} da Al Motos por ${formatBRL(params.suggestedPrice)} e gostaria de saber se ainda está disponível.`;
  } else if (!params.text && params.model && params.suggestedPrice != null) {
    text = `Olá! Vi a ${params.model} no catálogo da Al Motos por ${formatBRL(params.suggestedPrice)} e gostaria de saber se ainda está disponível.`;
  } else if (!params.text && params.model) {
    text = `Olá! Vi a ${params.model} no catálogo da Al Motos e gostaria de saber se ainda está disponível e qual o valor.`;
  }
  return `https://wa.me/${whatsappPhone()}?text=${encodeURIComponent(text)}`;
}
