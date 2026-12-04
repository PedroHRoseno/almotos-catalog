import { BadgeCheck, CreditCard, MapPin } from "lucide-react";
import { shellClass } from "@/components/site-header";
import { cn } from "@/lib/utils";

/**
 * Topo do estoque: uma faixa curta. Quem chega aqui quer ver moto, então o título
 * não pode empurrar a primeira fileira de fotos para fora da tela.
 */
export function CatalogHero({ total }: { total: number | null }) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="ambient-glow pointer-events-none absolute inset-x-0 -top-32 h-56 opacity-70"
      />

      <div className={cn(shellClass, "relative pb-3 pt-5 sm:pb-4 sm:pt-8")}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h1 className="font-display text-xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
              Motos selecionadas,{" "}
              <span className="text-ink-muted max-sm:block">prontas para rodar.</span>
            </h1>
            {total !== null && (
              <p className="mt-1 text-sm text-ink-subtle">
                <span className="font-semibold tabular-nums text-ink">{total}</span>{" "}
                {total === 1 ? "moto disponível" : "motos disponíveis"} agora
                <span className="hidden sm:inline"> · estoque atualizado pela loja</span>
              </p>
            )}
          </div>

          <ul className="hidden flex-wrap sm:flex gap-x-4 gap-y-1.5 text-xs font-medium text-ink-muted">
            <li className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-accent" />
              Caruaru · PE
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CreditCard className="size-3.5 text-accent" />
              Financiamos em até 48x
            </li>
            <li className="inline-flex items-center gap-1.5">
              <BadgeCheck className="size-3.5 text-accent" />
              Procedência e garantia
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
