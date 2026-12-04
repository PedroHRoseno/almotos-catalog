import type { PublicVehicle } from "@/lib/types";
import { describeColor } from "@/lib/vehicle";

/**
 * Busca do catálogo. Roda no navegador sobre o estoque inteiro (dezenas de motos),
 * então dá para ser tolerante: cada palavra é comparada sozinha, aceita erro de
 * digitação, apelido de modelo ("bros" → NXR) e ano aproximado.
 */

/** Sem acento, minúsculo, "xtz150" → "xtz 150", "e-bike" → "e bike". */
export function foldText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenize(value: string) {
  return foldText(value).split(" ").filter(Boolean);
}

/** Palavras que não ajudam a achar moto. */
const STOPWORDS = new Set([
  "moto", "motos", "de", "da", "do", "a", "o", "e", "com", "para", "pra", "uma", "um",
  "quero", "procuro", "tem", "ano", "modelo", "cc", "km",
]);

/**
 * Apelidos e nomes populares → palavras que aparecem no cadastro.
 * Vale nos dois sentidos: quem busca "nxr" também acha "bros".
 */
const SYNONYM_GROUPS: string[][] = [
  ["bros", "nxr"],
  ["fan", "titan", "start", "cargo", "cg"],
  ["lander", "xtz250", "tenere"],
  ["crosser", "xtz150"],
  ["factor", "ybr"],
  ["fazer", "ys"],
  ["twister", "cb250", "cbf"],
  ["hornet", "cb600"],
  ["pop", "pop110"],
  ["xre", "xre300", "xre190"],
  ["eletrica", "eletrico", "eletricas", "eletricos", "ebike", "bike", "bateria"],
  ["scooter", "scooters", "motoneta", "lambreta", "vespa"],
  ["trail", "trilha", "cross", "off"],
];

const SYNONYMS = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const folded = group.map((w) => foldText(w).replace(/ /g, ""));
  for (const word of folded) {
    SYNONYMS.set(word, folded.filter((w) => w !== word));
  }
}

/**
 * Modelos que a loja costuma não ter, mapeados para o tipo de moto parecido.
 * Serve para sugerir alternativas quando a busca não acha nada ("PCX" → scooters).
 */
const MODEL_CATEGORY: Record<string, string[]> = {
  pcx: ["scooter"], elite: ["scooter"], lead: ["scooter"], nmax: ["scooter"],
  burgman: ["scooter"], neo: ["scooter"], fluo: ["scooter"], adv: ["scooter"],
  xmax: ["scooter"], citycom: ["scooter"], biz: ["scooter", "biz", "pop"],
  bros: ["bros", "crosser", "lander", "xre"], xre: ["bros", "lander", "xre"],
  lander: ["lander", "crosser", "bros", "xre"], crosser: ["crosser", "bros", "lander"],
  tenere: ["lander", "xre"], dafra: [], titan: ["cg", "fan", "factor", "ybr"],
  fan: ["cg", "fan", "factor", "ybr"], cg: ["cg", "fan", "factor", "ybr"],
  factor: ["factor", "ybr", "cg", "fan"], fazer: ["fazer", "twister", "cb"],
  twister: ["twister", "fazer", "cb"], cb: ["cb", "twister", "fazer"],
  mt: ["mt", "fazer", "cb"], hornet: ["cb", "mt", "fazer"],
};

/** Distância de edição com transposição ("borss" ≈ "bross"). */
function editDistance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    prev = cur;
  }
  return prev[b.length];
}

function allowedTypos(word: string) {
  if (word.length >= 7) return 2;
  if (word.length >= 4) return 1;
  return 0;
}

const isNumber = (w: string) => /^\d+$/.test(w);
const isYear = (w: string) => /^(19|20)\d{2}$/.test(w);

type IndexedVehicle = {
  vehicle: PublicVehicle;
  words: string[];
  /** Palavras coladas ("xtz 150" → "xtz150"), para casar "xtz150" e apelidos. */
  joined: string[];
};

function indexVehicle(vehicle: PublicVehicle): IndexedVehicle {
  const color = describeColor(vehicle.color);
  const text = [
    vehicle.brand,
    vehicle.model,
    vehicle.colorLabel ?? "",
    color.label,
    ...(vehicle.tags ?? []),
    vehicle.kilometersDriven === 0 ? "0km zero novo nova" : "",
  ].join(" ");
  const words = Array.from(new Set(tokenize(text)));
  const joined: string[] = [];
  for (let i = 0; i < words.length - 1; i++) joined.push(words[i] + words[i + 1]);
  return { vehicle, words, joined };
}

/** Nota de 0 a 1 para uma palavra da busca contra uma moto. */
function wordScore(word: string, item: IndexedVehicle): number {
  if (isYear(word)) {
    const diff = Math.abs(item.vehicle.year - Number(word));
    if (diff === 0) return 1;
    if (diff === 1) return 0.5;
    if (diff === 2) return 0.25;
    return 0;
  }

  const pool = [...item.words, ...item.joined];
  if (pool.includes(word)) return 1;

  const synonyms = SYNONYMS.get(word) ?? [];
  if (synonyms.some((s) => pool.includes(s))) return 0.95;

  if (isNumber(word)) {
    // "16" acha "160"; números não têm erro de digitação.
    return word.length >= 2 && item.words.some((w) => isNumber(w) && w.startsWith(word))
      ? 0.7
      : 0;
  }

  if (word.length >= 2 && pool.some((w) => w.startsWith(word))) return 0.9;

  // Erro de digitação só vale para a palavra digitada (não para os apelidos),
  // com a mesma primeira letra e sem mexer em números ("xtz150" ≠ "xtz250").
  const typos = allowedTypos(word);
  if (typos > 0 && !/\d/.test(word)) {
    for (const target of item.words) {
      if (target[0] !== word[0] || /\d/.test(target)) continue;
      if (editDistance(word, target, typos) <= typos) return 0.75;
      // Prefixo com erro: "landr" ≈ início de "lander".
      if (
        word.length >= 5 &&
        target.length > word.length &&
        editDistance(word, target.slice(0, word.length), 1) <= 1
      ) {
        return 0.6;
      }
    }
  }
  return 0;
}

export type SearchResult = {
  /** Motos que batem com todas as palavras, mais relevantes primeiro. */
  matches: PublicVehicle[];
  /** Batem com parte da busca (ex.: modelo certo, ano diferente). */
  partial: PublicVehicle[];
  /** Palavras úteis da busca (sem "moto", "de", …). */
  words: string[];
};

export function queryWords(query: string) {
  return tokenize(query).filter((w) => !STOPWORDS.has(w));
}

export function searchVehicles(vehicles: PublicVehicle[], query: string): SearchResult {
  const words = queryWords(query);
  if (words.length === 0) return { matches: vehicles, partial: [], words };

  const scored = vehicles.map((vehicle, order) => {
    const item = indexVehicle(vehicle);
    const scores = words.map((w) => wordScore(w, item));
    const total = scores.reduce((a, b) => a + b, 0) / words.length;
    const all = scores.every((s) => s >= 0.5);
    const any = scores.some((s, i) => s > 0 && !isYear(words[i]));
    return { vehicle, total, all, any, order };
  });

  const byScore = (
    a: { total: number; order: number },
    b: { total: number; order: number }
  ) => b.total - a.total || a.order - b.order;

  const matches = scored.filter((s) => s.all).sort(byScore);
  const partial = scored.filter((s) => !s.all && s.any).sort(byScore);
  return {
    matches: matches.map((s) => s.vehicle),
    partial: partial.map((s) => s.vehicle),
    words,
  };
}

/**
 * Alternativas quando a busca não acha nada: primeiro o mesmo tipo de moto
 * (PCX → scooters), depois a faixa de preço citada, por fim as primeiras do estoque.
 */
export function suggestAlternatives(
  vehicles: PublicVehicle[],
  query: string,
  limit = 3
): PublicVehicle[] {
  const words = queryWords(query);
  const related = new Set<string>();
  for (const w of words) for (const r of MODEL_CATEGORY[w] ?? []) related.add(r);

  const picked: PublicVehicle[] = [];
  if (related.size > 0) {
    const relatedQuery = Array.from(related);
    for (const v of vehicles) {
      const item = indexVehicle(v);
      if (relatedQuery.some((r) => wordScore(r, item) >= 0.9)) picked.push(v);
    }
  }
  for (const v of vehicles) {
    if (picked.length >= limit) break;
    if (!picked.includes(v)) picked.push(v);
  }
  return picked.slice(0, limit);
}

/** Marca normalizada: "NEW E BIKE" e "NEW E-BIKE" viram a mesma. */
export function brandKey(brand: string) {
  return foldText(brand).replace(/ /g, "");
}

/** Lista de marcas sem duplicatas, usando a grafia mais comum de cada uma. */
export function groupBrands(vehicles: PublicVehicle[]) {
  const counts = new Map<string, Map<string, number>>();
  for (const v of vehicles) {
    const key = brandKey(v.brand);
    const labels = counts.get(key) ?? new Map<string, number>();
    labels.set(v.brand, (labels.get(v.brand) ?? 0) + 1);
    counts.set(key, labels);
  }
  return Array.from(counts.entries())
    .map(([key, labels]) => {
      const [label] = Array.from(labels.entries()).sort((a, b) => b[1] - a[1])[0];
      return { key, label };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}
