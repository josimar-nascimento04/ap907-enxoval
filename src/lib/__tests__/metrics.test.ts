import { describe, expect, it } from "vitest";
import { computeByCategory, computeTotals } from "../metrics";
import type { ProductStatus } from "../types";

const p = (status: ProductStatus, opts: Partial<{ q: number; ref: number | null; paid: number | null; scope: boolean; cat: string }> = {}) => ({
  status,
  quantity: opts.q ?? 1,
  ref_unit_price: opts.ref ?? null,
  purchased_price: opts.paid ?? null,
  in_scope: opts.scope ?? true,
  category_id: opts.cat ?? "c1",
  category_name: "C",
});

describe("computeTotals", () => {
  it("calcula contagens, valores e conclusão", () => {
    const t = computeTotals([
      p("comprado", { paid: 400, ref: 450 }),
      p("em_analise", { ref: 100, q: 2 }),
      p("aguardando", { ref: 50 }),
      p("nao_iniciado"),
      p("nao_comprar", { ref: 999 }),
      p("comprado", { scope: false, paid: 1000 }),
    ]);
    expect(t.total).toBe(4);
    expect(t.purchased).toBe(1);
    expect(t.inAnalysis).toBe(1);
    expect(t.waiting).toBe(1);
    expect(t.notStarted).toBe(1);
    expect(t.skipped).toBe(1);
    expect(t.completion).toBe(0.25);
    expect(t.invested).toBe(400);
    expect(t.remaining).toBe(250);
    expect(t.estimatedTotal).toBe(650);
    expect(t.withoutPrice).toBe(1);
  });

  it("usa a estimativa quando o comprado não tem valor pago", () => {
    const t = computeTotals([p("comprado", { ref: 30, q: 2 })]);
    expect(t.invested).toBe(60);
  });

  it("lista vazia não divide por zero", () => {
    expect(computeTotals([]).completion).toBe(0);
  });
});

describe("computeByCategory", () => {
  it("agrupa por ambiente", () => {
    const m = computeByCategory([p("comprado", { paid: 10, cat: "a" }), p("nao_iniciado", { ref: 5, cat: "a" }), p("comprado", { paid: 7, cat: "b" })]);
    expect(m.get("a")).toMatchObject({ total: 2, purchased: 1, invested: 10, estimated: 15, completion: 0.5 });
    expect(m.get("b")).toMatchObject({ total: 1, invested: 7 });
  });
});
