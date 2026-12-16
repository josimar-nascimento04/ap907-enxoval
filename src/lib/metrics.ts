import type { ProductOverview, ProductStatus } from "./types";
import { STATUSES } from "./constants";

type MetricProduct = Pick<
  ProductOverview,
  "status" | "quantity" | "purchased_price" | "ref_unit_price" | "in_scope" | "category_id" | "category_name"
>;

/** Produtos que contam nos indicadores: ambiente no escopo e status diferente de "não comprar". */
export function isCounted(p: Pick<MetricProduct, "in_scope" | "status">) {
  return p.in_scope && p.status !== "nao_comprar";
}

export function lineEstimate(p: Pick<MetricProduct, "ref_unit_price" | "quantity">) {
  return p.ref_unit_price == null ? null : Number(p.ref_unit_price) * p.quantity;
}

export type Totals = {
  total: number;
  purchased: number;
  inAnalysis: number;
  waiting: number;
  notStarted: number;
  skipped: number;
  completion: number;
  invested: number;
  remaining: number;
  estimatedTotal: number;
  withoutPrice: number;
  byStatus: Record<ProductStatus, number>;
};

export function computeTotals(products: MetricProduct[]): Totals {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<ProductStatus, number>;
  let invested = 0;
  let remaining = 0;
  let withoutPrice = 0;
  let skipped = 0;
  let total = 0;

  for (const p of products) {
    if (!p.in_scope) continue;
    byStatus[p.status] += 1;
    if (p.status === "nao_comprar") {
      skipped += 1;
      continue;
    }
    total += 1;
    if (p.status === "comprado") {
      if (p.purchased_price != null) invested += Number(p.purchased_price);
      else {
        const est = lineEstimate(p);
        if (est == null) withoutPrice += 1;
        else invested += est;
      }
    } else {
      const est = lineEstimate(p);
      if (est == null) withoutPrice += 1;
      else remaining += est;
    }
  }

  const purchased = byStatus.comprado;
  return {
    total,
    purchased,
    inAnalysis: byStatus.em_analise,
    waiting: byStatus.aguardando,
    notStarted: byStatus.nao_iniciado,
    skipped,
    completion: total ? purchased / total : 0,
    invested: round2(invested),
    remaining: round2(remaining),
    estimatedTotal: round2(invested + remaining),
    withoutPrice,
    byStatus,
  };
}

export type CategoryStats = {
  category_id: string;
  total: number;
  purchased: number;
  completion: number;
  estimated: number;
  invested: number;
  withoutPrice: number;
};

export function computeByCategory(products: MetricProduct[]): Map<string, CategoryStats> {
  const map = new Map<string, MetricProduct[]>();
  for (const p of products) {
    const list = map.get(p.category_id) ?? [];
    list.push(p);
    map.set(p.category_id, list);
  }
  const out = new Map<string, CategoryStats>();
  for (const [id, list] of map) {
    // Estatísticas por ambiente ignoram o escopo (um ambiente fora do escopo mostra os próprios números).
    const t = computeTotals(list.map((p) => ({ ...p, in_scope: true })));
    out.set(id, {
      category_id: id,
      total: t.total,
      purchased: t.purchased,
      completion: t.completion,
      estimated: t.estimatedTotal,
      invested: t.invested,
      withoutPrice: t.withoutPrice,
    });
  }
  return out;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
