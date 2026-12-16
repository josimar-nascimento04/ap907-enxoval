/**
 * Lê o HTML de uma página de produto e tenta descobrir loja, marca, modelo e preço.
 * Fontes, em ordem: JSON-LD Schema.org Product → meta tags (og/product/itemprop) → título.
 */

export type LinkInfo = {
  url: string;
  store: string | null;
  title: string | null;
  brand: string | null;
  model: string | null;
  price: number | null;
};

const STORES: [RegExp, string][] = [
  [/(^|\.)amazon\.com(\.br)?$/, "Amazon"],
  [/(^|\.)amzn\.to$/, "Amazon"],
  [/(^|\.)mercadolivre\.com(\.br)?$/, "Mercado Livre"],
  [/(^|\.)mercadolibre\.com$/, "Mercado Livre"],
  [/(^|\.)magazineluiza\.com\.br$/, "Magalu"],
  [/(^|\.)magalu\.com(\.br)?$/, "Magalu"],
  [/(^|\.)casasbahia\.com\.br$/, "Casas Bahia"],
  [/(^|\.)pontofrio\.com\.br$/, "Pontofrio"],
  [/(^|\.)extra\.com\.br$/, "Extra"],
  [/(^|\.)americanas\.com\.br$/, "Americanas"],
  [/(^|\.)submarino\.com\.br$/, "Submarino"],
  [/(^|\.)shoptime\.com\.br$/, "Shoptime"],
  [/(^|\.)shopee\.com\.br$/, "Shopee"],
  [/(^|\.)aliexpress\.(com|us)$/, "AliExpress"],
  [/(^|\.)fastshop\.com\.br$/, "Fast Shop"],
  [/(^|\.)tokstok\.com\.br$/, "Tok&Stok"],
  [/(^|\.)mobly\.com\.br$/, "Mobly"],
  [/(^|\.)madeiramadeira\.com\.br$/, "MadeiraMadeira"],
  [/(^|\.)leroymerlin\.com\.br$/, "Leroy Merlin"],
  [/(^|\.)camicado\.com\.br$/, "Camicado"],
  [/(^|\.)etna\.com\.br$/, "Etna"],
  [/(^|\.)kabum\.com\.br$/, "KaBuM!"],
  [/(^|\.)carrefour\.com\.br$/, "Carrefour"],
  [/(^|\.)havan\.com\.br$/, "Havan"],
  [/(^|\.)tramontina\.com\.br$/, "Tramontina"],
  [/(^|\.)westwing\.com\.br$/, "Westwing"],
  [/(^|\.)zarahome\.com$/, "Zara Home"],
  [/(^|\.)ikea\.com$/, "IKEA"],
  [/(^|\.)shein\.com(\.br)?$/, "Shein"],
  [/(^|\.)temu\.com$/, "Temu"],
];

const BRANDS = [
  "Philips Walita", "Black+Decker", "Black & Decker", "Mondial", "Philips", "Walita", "Electrolux", "Brastemp",
  "Consul", "Samsung", "LG", "Arno", "Oster", "Britânia", "Britania", "Philco", "Tramontina", "Midea", "Nespresso",
  "Dolce Gusto", "Cadence", "Panasonic", "Sony", "TCL", "Xiaomi", "Positivo", "Multilaser", "WAP", "Fischer",
  "Lorenzetti", "Hydra", "Fame", "Esmaltec", "Atlas", "Continental", "Fogatti", "Elgin", "Gree", "Springer",
  "Carrier", "Daikin", "Fujitsu", "Ventisol", "Mallory", "Rede", "Rochedo", "Red Silver", "Brinox", "Oxford",
  "Schmidt", "Germer", "Corona", "Nadir", "Duralex", "Marinex", "Electrolux", "Karsten", "Buddemeyer", "Santista",
  "Altenburg", "Ortobom", "Castor", "Probel", "Simmons", "Sealy", "Emma", "Zissou", "Inmetro", "Tok&Stok",
  "Coza", "Ordene", "Plasútil", "Sanremo", "Electrolux", "Kitchenaid", "KitchenAid", "Hamilton Beach", "Agratto",
  "Lenoxx", "Tefal", "T-Fal", "Rochedo", "Le Creuset", "Ceraflame", "Xiaomi", "Roborock", "Wap", "Vonder",
  "Bosch", "Makita", "Stanley", "Tigre", "Docol", "Deca", "Celite", "Incepa", "Roca",
];

export function storeFromUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    for (const [re, name] of STORES) if (re.test(host)) return name;
    const base = host.split(".")[0];
    return base ? base.charAt(0).toUpperCase() + base.slice(1) : null;
  } catch {
    return null;
  }
}

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function clean(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const t = decodeEntities(s).replace(/\s+/g, " ").trim();
  return t ? t : null;
}

function toPrice(v: unknown): number | null {
  if (typeof v === "number") return v > 0 ? Math.round(v * 100) / 100 : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/[^\d.,]/g, "");
  if (!s) return null;
  // "1.299,90" → 1299.90 ; "1299.90" → 1299.90 ; "1,299.90" → 1299.90
  if (s.includes(",") && s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function metaContent(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const k = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']*)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${k}["']`, "i");
    const m = html.match(re1) ?? html.match(re2);
    if (m?.[1]) return clean(m[1]);
  }
  return null;
}

type JsonLdProduct = {
  name?: unknown;
  brand?: unknown;
  model?: unknown;
  mpn?: unknown;
  sku?: unknown;
  offers?: unknown;
};

function findProduct(node: unknown): JsonLdProduct | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const p = findProduct(n);
      if (p) return p;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const type = obj["@type"];
  const types = Array.isArray(type) ? type : [type];
  if (types.some((t) => typeof t === "string" && /^(Product|ProductGroup|IndividualProduct)$/i.test(t))) {
    return obj as JsonLdProduct;
  }
  for (const key of ["@graph", "mainEntity", "itemListElement", "item"]) {
    if (obj[key]) {
      const p = findProduct(obj[key]);
      if (p) return p;
    }
  }
  return null;
}

function offerPrice(offers: unknown): number | null {
  if (!offers) return null;
  const list = Array.isArray(offers) ? offers : [offers];
  for (const o of list) {
    if (!o || typeof o !== "object") continue;
    const r = o as Record<string, unknown>;
    const p = toPrice(r.price) ?? toPrice(r.lowPrice) ?? (r.priceSpecification ? offerPrice(r.priceSpecification) : null);
    if (p) return p;
    if (r.offers) {
      const nested = offerPrice(r.offers);
      if (nested) return nested;
    }
  }
  return null;
}

function brandName(b: unknown): string | null {
  if (typeof b === "string") return clean(b);
  if (Array.isArray(b)) return brandName(b[0]);
  if (b && typeof b === "object") return clean((b as Record<string, unknown>).name);
  return null;
}

export function brandFromTitle(title: string | null): string | null {
  if (!title) return null;
  const lower = title.toLowerCase();
  let best: { name: string; idx: number } | null = null;
  for (const b of BRANDS) {
    const re = new RegExp(`(^|[^\\p{L}])${b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "u");
    const m = lower.match(re);
    if (m && m.index != null) {
      const idx = m.index;
      if (!best || b.length > best.name.length || (b.length === best.name.length && idx < best.idx)) best = { name: b, idx };
    }
  }
  return best?.name ?? null;
}

/** Códigos de modelo costumam misturar letras e números: AFN-50, RI9252, TRF19, 55UR8750 */
export function modelFromTitle(title: string | null, brand: string | null): string | null {
  if (!title) return null;
  const tokens = title.split(/[\s,|/()–—]+/).map((t) => t.replace(/^[-:]+|[-:.]+$/g, ""));
  const candidates = tokens.filter(
    (t) =>
      t.length >= 3 &&
      t.length <= 20 &&
      /[a-z]/i.test(t) &&
      /\d/.test(t) &&
      !/^\d+(l|w|v|ml|cm|mm|m|kg|g|pol|polegadas|pçs|pcs|peças|btus?|lts?|litros|x\d+)$/i.test(t) &&
      !/^\d+x\d+/i.test(t) &&
      !/^(110|127|220)v/i.test(t) &&
      (!brand || t.toLowerCase() !== brand.toLowerCase()),
  );
  return candidates[0] ?? null;
}

export function parseProductHtml(html: string, url: string): LinkInfo {
  let product: JsonLdProduct | null = null;
  const scripts = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const s of scripts) {
    try {
      const parsed = JSON.parse(s[1].trim());
      product = findProduct(parsed);
      if (product) break;
    } catch {
      // JSON-LD inválido: ignora
    }
  }

  const titleTag = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  const title =
    clean(product?.name) ?? metaContent(html, ["og:title", "twitter:title"]) ?? titleTag;

  const brand =
    brandName(product?.brand) ??
    metaContent(html, ["product:brand", "og:brand", "brand"]) ??
    brandFromTitle(title);

  const modelRaw = clean(product?.model) ?? clean(product?.mpn) ?? metaContent(html, ["product:model", "model"]);
  const model = modelRaw && modelRaw.length <= 40 ? modelRaw : modelFromTitle(title, brand);

  const price =
    offerPrice(product?.offers) ??
    toPrice(metaContent(html, ["product:price:amount", "og:price:amount", "price", "twitter:data1"]));

  return {
    url,
    store: storeFromUrl(url),
    title: title ? title.slice(0, 200) : null,
    brand,
    model,
    price,
  };
}
