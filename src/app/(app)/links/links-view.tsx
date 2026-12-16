"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, ExternalLink, Link2, Search, Star } from "lucide-react";
import { PRIORITIES } from "@/lib/constants";
import type { CategoryWithSubs, ProductModel, ProductOffer, ProductOverview } from "@/lib/types";
import { hostname, money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card } from "@/components/ui/card";
import { ProductIcon } from "@/components/product-icon";
import { PriorityBadge } from "@/components/priority-picker";
import { StatusBadge } from "@/components/status-badge";

type Props = { products: ProductOverview[]; categories: CategoryWithSubs[]; offers: ProductOffer[]; models: ProductModel[] };

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Links já cadastrados de itens que ainda não foram comprados, para acompanhar preço e comprar rápido. */
export function LinksView({ products, categories, offers, models }: Props) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const modelById = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);
  const catIcon = useMemo(() => new Map(categories.map((c) => [c.id, c.icon])), [categories]);

  const items = useMemo(() => {
    const byProduct = new Map<string, ProductOffer[]>();
    for (const o of offers) byProduct.set(o.product_id, [...(byProduct.get(o.product_id) ?? []), o]);
    const catOrder = new Map(categories.map((c, i) => [c.id, i]));
    const rank = (p: ProductOverview) => PRIORITIES.indexOf(p.priority);
    return products
      .filter((p) => p.status !== "comprado" && p.status !== "nao_comprar" && byProduct.has(p.id))
      .map((p) => {
        const list = [...byProduct.get(p.id)!].sort(
          (a, b) => Number(b.is_favorite) - Number(a.is_favorite) || (a.price ?? Infinity) - (b.price ?? Infinity),
        );
        return { p, offers: list };
      })
      .sort(
        (a, b) =>
          rank(a.p) - rank(b.p) ||
          (catOrder.get(a.p.category_id) ?? 99) - (catOrder.get(b.p.category_id) ?? 99) ||
          a.p.name.localeCompare(b.p.name, "pt-BR"),
      );
  }, [products, offers, categories]);

  const shown = useMemo(() => {
    const term = norm(q.trim());
    return items.filter(({ p, offers }) => {
      if (cat && p.category_id !== cat) return false;
      if (!term) return true;
      const hay = [
        p.name,
        p.category_name,
        p.subcategory_name ?? "",
        ...offers.flatMap((o) => {
          const m = o.model_id ? modelById.get(o.model_id) : null;
          return [o.store_name, hostname(o.product_url) ?? "", m?.brand ?? "", m?.model ?? ""];
        }),
      ].join(" ");
      return norm(hay).includes(term);
    });
  }, [items, q, cat, modelById]);

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const { p } of items) m.set(p.category_id, (m.get(p.category_id) ?? 0) + 1);
    return m;
  }, [items]);

  const linkCount = shown.reduce((n, x) => n + x.offers.length, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-rose-600">Para comprar</p>
        <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight text-ink md:text-[40px]">Links salvos</h1>
        <p className="tabular mt-0.5 text-[13px] text-warm-500">
          {linkCount} {linkCount === 1 ? "link" : "links"} em {shown.length} {shown.length === 1 ? "item" : "itens"} ainda não comprados
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <Link2 className="h-6 w-6" />
          </span>
          <p className="font-semibold text-ink">Nenhum link ainda</p>
          <p className="max-w-xs text-[13px] text-warm-500">
            Abra um item da lista e cole o link da loja. Ele aparece aqui até você marcar como comprado.
          </p>
          <Link href="/lista" className="mt-2 text-[14px] font-semibold text-rose-600">
            Ir para a lista
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-2 pb-3">
            <label className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-soft ring-1 ring-sand-100 focus-within:ring-rose-300">
              <Search className="h-4 w-4 text-warm-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar item, loja ou marca"
                className="w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-warm-400"
                aria-label="Buscar links"
              />
            </label>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1.5" aria-label="Ambientes">
              <Chip active={!cat} onClick={() => setCat(null)}>
                Todos <span className="tabular opacity-70">{items.length}</span>
              </Chip>
              {categories
                .filter((c) => catCounts.has(c.id))
                .map((c) => (
                  <Chip key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
                    {c.name} <span className="tabular opacity-70">{catCounts.get(c.id)}</span>
                  </Chip>
                ))}
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-warm-500">Nada encontrado.</p>
          ) : (
            <ul className="space-y-3">
              {shown.map(({ p, offers }) => {
                const cheapest = Math.min(...offers.map((o) => o.price ?? Infinity));
                return (
                  <li key={p.id}>
                    <Card className="overflow-hidden p-0">
                      <Link href={`/produto/${p.id}`} className="flex items-center gap-3 px-4 pb-2.5 pt-3.5 active:bg-rose-50/60">
                        <ProductIcon name={p.name} subcategory={p.subcategory_name} categoryIcon={catIcon.get(p.category_id)} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold text-ink">{p.name}</span>
                          <span className="block truncate text-[12px] text-warm-500">
                            {p.category_name}
                            {p.subcategory_name ? ` · ${p.subcategory_name}` : ""}
                            {p.quantity > 1 ? ` · ${p.quantity} un.` : ""}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <PriorityBadge priority={p.priority} />
                          {p.status !== "nao_iniciado" ? <StatusBadge status={p.status} /> : null}
                          <ChevronRight className="h-4 w-4 text-warm-400" />
                        </span>
                      </Link>
                      <ul className="divide-y divide-sand-100 border-t border-sand-100">
                        {offers.map((o) => {
                          const m = o.model_id ? modelById.get(o.model_id) : null;
                          const model = [m?.brand, m?.model].filter(Boolean).join(" ");
                          const best = o.price != null && o.price === cheapest && offers.length > 1;
                          const Row = o.product_url ? "a" : "div";
                          return (
                            <li key={o.id}>
                              <Row
                                {...(o.product_url ? { href: o.product_url, target: "_blank", rel: "noopener noreferrer" } : {})}
                                className={cn(
                                  "flex items-center gap-3 px-4 py-3",
                                  o.product_url && "transition-colors active:bg-rose-50 hover:bg-rose-50/60",
                                )}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center gap-1.5">
                                    {o.is_favorite ? (
                                      <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" aria-label="Escolhida" />
                                    ) : null}
                                    <span className="truncate text-[14px] font-semibold text-ink">{o.store_name}</span>
                                    {best ? (
                                      <span className="shrink-0 rounded-full bg-[#e6f6ee] px-2 py-0.5 text-[10.5px] font-bold text-[#0f7a4a]">
                                        menor preço
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className="block truncate text-[12px] text-warm-500">
                                    {[model, hostname(o.product_url)].filter(Boolean).join(" · ") || "sem link"}
                                  </span>
                                </span>
                                <span className="tabular shrink-0 text-[15px] font-bold text-ink">
                                  {o.price != null ? money(o.price) : "—"}
                                </span>
                                {o.product_url ? (
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                                    <ExternalLink className="h-4 w-4" />
                                  </span>
                                ) : null}
                              </Row>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition-all active:scale-95",
        active ? "bg-romance text-white shadow-glow ring-rose-600" : "bg-white text-warm-600 ring-sand-200 hover:bg-rose-50",
      )}
    >
      {children}
    </button>
  );
}
