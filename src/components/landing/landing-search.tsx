"use client";

import { useState } from "react";
import { SearchBox } from "@/components/search-box";
import type { PublicVehicle } from "@/lib/types";

export function LandingSearch({ vehicles }: { vehicles: PublicVehicle[] }) {
  const [query, setQuery] = useState("");
  return (
    <SearchBox
      value={query}
      onChange={setQuery}
      vehicles={vehicles}
      size="lg"
      placeholder="Qual moto você procura? Ex.: Bros"
    />
  );
}
