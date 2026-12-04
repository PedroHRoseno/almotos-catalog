import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { CATALOG_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { shellClass } from "@/components/site-header";
import { LandingSearch } from "@/components/landing/landing-search";
import type { PublicVehicle } from "@/lib/types";

export function HeroSection({ vehicles }: { vehicles: PublicVehicle[] }) {
  return (
    // Sem overflow-hidden na seção: a lista de sugestões da busca precisa vazar por cima do resto.
    <section className="relative z-20">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="ambient-glow absolute inset-x-0 -top-16 h-64" />
      </div>

      <div className={cn(shellClass, "relative flex justify-end pt-4 sm:pt-5")}>
        <ThemeToggle />
      </div>

      <div className={cn(shellClass, "relative flex flex-col items-center pb-8 pt-4 text-center sm:pb-10 sm:pt-6")}>
        <Image
          src="/logo.png"
          alt="AL Motos"
          width={180}
          height={60}
          priority
          className="h-14 w-auto object-contain sm:h-16"
        />

        <h1 className="mt-6 max-w-[20ch] font-display text-[1.65rem] font-extrabold leading-[1.15] tracking-tight text-ink sm:mt-8 sm:text-4xl">
          A sua próxima moto com procedência e garantia está aqui.
        </h1>

        <Button asChild variant="accent" size="lg" className="mt-7 min-h-12 w-full max-w-sm text-base">
          <Link href={CATALOG_PATH}>Ver Estoque Completo</Link>
        </Button>

        <div className="mt-5 w-full max-w-md">
          <LandingSearch vehicles={vehicles} />
        </div>
      </div>
    </section>
  );
}
