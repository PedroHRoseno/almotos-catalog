import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";
import { getCatalogVehicles } from "@/lib/catalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "AL Motos | Motos seminovas em Caruaru",
  description:
    "A sua próxima moto com procedência e garantia está aqui. Motos revisadas, garantia de motor e aceitamos sua moto na troca.",
};

export default async function Home() {
  let vehicles: Awaited<ReturnType<typeof getCatalogVehicles>> = [];
  try {
    vehicles = await getCatalogVehicles();
  } catch {
    vehicles = [];
  }

  // O estoque inteiro alimenta as sugestões da busca; a vitrine mostra as 3 primeiras.
  return <LandingPage vehicles={vehicles} recentVehicles={vehicles.slice(0, 3)} />;
}
