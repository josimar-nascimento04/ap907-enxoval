import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getCategories, getProducts } from "@/lib/data";
import { computeTotals, isCounted, lineEstimate } from "@/lib/metrics";
import { PRIORITIES, PRIORITY_META } from "@/lib/constants";
import type { ProductOverview } from "@/lib/types";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, SectionTitle } from "@/components/ui/card";
import { CategoryIcon } from "@/components/category-icon";
import { ProductIcon } from "@/components/product-icon";
import { PriorityBadge } from "@/components/priority-picker";
import { StatusBadge } from "@/components/status-badge";

export const metadata: Metadata = { title: "Valores" };

const VIEWS = {
  falta: { label: "Falta investir", hint: "ainda não comprados, pelo preço estimado" },
  investido: { label: "Investido", hint: "já comprados, pelo valor pago" },
  total: { label: "Total", hint: "investido + falta investir" },
} as const;
type View = keyof typeof VIEWS;

/** Valor de cada item na visão escolhida (null = sem preço). */
function valueOf(p: ProductOverview, view: View) {
  const bought = p.status === "comprado";
  if (view === "falta" && bought) return undefined;
  if (view === "investido" && !bought) return undefined;
  if (bought && p.purchased_price != null) return Number(p.purchased_price);
  return lineEstimate(p);
}

export default async function ValuesPage({ searchParams }: PageProps<"/investimento">) {
  const sp = await searchParams;
  const view: View = sp.ver === "investido" || sp.ver === "total" ? sp.ver : "falta";
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const t = computeTotals(products);
  const headline = view === "falta" ? t.remaining : view === "investido" ? t.invested : t.estimatedTotal;

  const rows = products
    .filter(isCounted)
    .map((p) => ({ p, v: valueOf(p, view) }))
    .filter((r): r is { p: ProductOverview; v: number | null } => r.v !== undefined);
  const priced = rows.filter((r): r is { p: ProductOverview; v: number } => r.v != null).sort((a, b) => b.v - a.v);
  const noPrice = rows.filter((r) => r.v == null);

  const byCat = categories
    .filter((c) => c.in_scope)
    .map((c) => {
      const mine = priced.filter((r) => r.p.category_id === c.id);
      return { c, sum: mine.reduce((s, r) => s + r.v, 0), n: mine.length };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.sum - a.sum);
  const maxCat = Math.max(1, ...byCat.map((x) => x.sum));

  const byPrio =
    view === "falta" ? PRIORITIES.map((pr) => ({ pr, sum: priced.filter((r) => r.p.priority === pr).reduce((s, r) => s + r.v, 0) })) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-warm-500 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Início
        </Link>
        <div className="flex gap-1 rounded-2xl bg-sand-100 p-1" role="tablist" aria-label="Visão">
          {(Object.keys(VIEWS) as View[]).map((k) => (
            <Link
              key={k}
              href={`/investimento?ver=${k}`}
              replace
              role="tab"
              aria-selected={k === view}
              className={cn(
                "flex-1 rounded-xl py-2 text-center text-[13px] font-semibold transition-all",
                k === view ? "bg-white text-ink shadow-soft" : "text-warm-500 hover:text-ink",
              )}
            >
              {VIEWS[k].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-[24px] bg-hero p-5 text-white shadow-lift">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-rose-200">{VIEWS[view].label}</p>
        <p className="tabular mt-1 font-display text-[38px] leading-none">{money(headline)}</p>
        <p className="mt-2 text-[12.5px] text-rose-100/85">
          {priced.length} {priced.length === 1 ? "item" : "itens"} · {VIEWS[view].hint}
          {noPrice.length ? ` · ${noPrice.length} sem preço ficam de fora` : ""}
        </p>
        {byPrio.length ? (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {byPrio.map(({ pr, sum }) => (
              <div key={pr} className="rounded-xl bg-white/12 px-2.5 py-2">
                <p className="text-[11px] font-semibold text-rose-100">{PRIORITY_META[pr].label}</p>
                <p className="tabular text-[15px] font-bold">{money(sum, { compact: true })}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <section>
        <SectionTitle>Por ambiente</SectionTitle>
        <Card className="space-y-3.5">
          {byCat.length === 0 ? <p className="text-[13px] text-warm-500">Nenhum valor ainda.</p> : null}
          {byCat.map(({ c, sum, n }) => (
            <div key={c.id}>
              <div className="flex items-center justify-between gap-3 text-[14px]">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                  <CategoryIcon name={c.icon} className="h-4 w-4 shrink-0 text-rose-500" />
                  <span className="truncate">{c.name}</span>
                  <span className="text-[12px] font-medium text-warm-400">{n}</span>
                </span>
                <span className="tabular shrink-0 font-bold text-ink">{money(sum)}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand-100">
                <div className="h-full rounded-full bg-romance" style={{ width: `${(sum / maxCat) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </section>

      <section>
        <SectionTitle>Item por item</SectionTitle>
        <Card className="p-2">
          <ul>
            {priced.map(({ p, v }) => (
              <ItemRow key={p.id} p={p} right={<span className="tabular text-[14px] font-bold text-ink">{money(v)}</span>} />
            ))}
          </ul>
        </Card>
      </section>

      {noPrice.length ? (
        <section>
          <SectionTitle>Sem preço ({noPrice.length})</SectionTitle>
          <p className="-mt-1 mb-2 text-[12.5px] text-warm-500">Coloque um link ou preço estimado para entrarem na conta.</p>
          <Card className="p-2">
            <ul>
              {noPrice.map(({ p }) => (
                <ItemRow key={p.id} p={p} right={<span className="text-[13px] text-warm-400">—</span>} />
              ))}
            </ul>
          </Card>
        </section>
      ) : null}
    </div>
  );
}

function ItemRow({ p, right }: { p: ProductOverview; right: React.ReactNode }) {
  return (
    <li>
      <Link href={`/produto/${p.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-rose-50">
        <ProductIcon name={p.name} subcategory={p.subcategory_name} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-ink">{p.name}</span>
          <span className="flex items-center gap-1.5 truncate text-[12px] text-warm-500">
            {p.category_name}
            {p.quantity > 1 ? ` · ${p.quantity} un.` : ""}
          </span>
        </span>
        <span className="hidden sm:inline-flex">
          {p.status === "comprado" ? <StatusBadge status={p.status} /> : <PriorityBadge priority={p.priority} />}
        </span>
        {right}
        <ChevronRight className="h-4 w-4 shrink-0 text-warm-300" />
      </Link>
    </li>
  );
}
