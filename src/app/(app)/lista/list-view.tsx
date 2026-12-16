"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, Link2, Search, SlidersHorizontal, X } from "lucide-react";
import { PRIORITIES, PRIORITY_META, STATUSES, STATUS_META } from "@/lib/constants";
import type { CategoryWithSubs, ProductOverview, ProductPriority, ProductStatus } from "@/lib/types";
import { lineEstimate } from "@/lib/metrics";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { StatusPicker } from "@/components/status-picker";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useQuickAdd } from "@/components/app-shell";
import { CategoryIcon } from "@/components/category-icon";

type Sort = "prioridade" | "preco_asc" | "preco_desc" | "recentes" | "antigos" | "nome";
type Bought = "todos" | "comprados" | "pendentes";

const SORTS: { value: Sort; label: string }[] = [
  { value: "prioridade", label: "Prioridade" },
  { value: "preco_desc", label: "Maior preço" },
  { value: "preco_asc", label: "Menor preço" },
  { value: "recentes", label: "Mais recentes" },
  { value: "antigos", label: "Mais antigos" },
  { value: "nome", label: "Nome (A–Z)" },
];

export function ListView({ products, categories }: { products: ProductOverview[]; categories: CategoryWithSubs[] }) {
  const sp = useSearchParams();
  const quickAdd = useQuickAdd();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [cat, setCat] = useState(sp.get("ambiente") ?? "");
  const [statuses, setStatuses] = useState<ProductStatus[]>(
    (sp.get("status")?.split(",").filter((s) => STATUSES.includes(s as ProductStatus)) as ProductStatus[]) ?? [],
  );
  const [prio, setPrio] = useState<ProductPriority | "">((sp.get("prioridade") as ProductPriority) ?? "");
  const [bought, setBought] = useState<Bought>((sp.get("compra") as Bought) ?? "todos");
  const [sort, setSort] = useState<Sort>((sp.get("ordem") as Sort) ?? "prioridade");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (cat) p.set("ambiente", cat);
    if (statuses.length) p.set("status", statuses.join(","));
    if (prio) p.set("prioridade", prio);
    if (bought !== "todos") p.set("compra", bought);
    if (sort !== "prioridade") p.set("ordem", sort);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `/lista?${qs}` : "/lista");
  }, [q, cat, statuses, prio, bought, sort]);

  const filtered = useMemo(() => {
    const term = q
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");
    const list = products.filter((p) => {
      if (cat && p.category_id !== cat) return false;
      if (statuses.length && !statuses.includes(p.status)) return false;
      if (prio && p.priority !== prio) return false;
      if (bought === "comprados" && p.status !== "comprado") return false;
      if (bought === "pendentes" && (p.status === "comprado" || p.status === "nao_comprar")) return false;
      if (term) {
        const hay = `${p.name} ${p.subcategory_name ?? ""}`.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    const price = (p: ProductOverview) => (p.status === "comprado" && p.purchased_price != null ? p.purchased_price : lineEstimate(p));
    const statusRank = (p: ProductOverview) => (p.status === "nao_comprar" ? 2 : p.status === "comprado" ? 1 : 0);
    return list.sort((a, b) => {
      switch (sort) {
        case "prioridade":
          return (
            statusRank(a) - statusRank(b) ||
            PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank ||
            a.name.localeCompare(b.name, "pt-BR")
          );
        case "preco_asc":
          return (price(a) ?? Infinity) - (price(b) ?? Infinity);
        case "preco_desc":
          return (price(b) ?? -1) - (price(a) ?? -1);
        case "recentes":
          return b.created_at.localeCompare(a.created_at);
        case "antigos":
          return a.created_at.localeCompare(b.created_at);
        case "nome":
          return a.name.localeCompare(b.name, "pt-BR");
      }
    });
  }, [products, q, cat, statuses, prio, bought, sort]);

  const activeFilters = (statuses.length ? 1 : 0) + (prio ? 1 : 0) + (bought !== "todos" ? 1 : 0);
  const catName = categories.find((c) => c.id === cat)?.name;

  function clearAll() {
    setQ("");
    setCat("");
    setStatuses([]);
    setPrio("");
    setBought("todos");
  }

  return (
    <div>
      <header className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-warm-500">Lista de enxoval</p>
          <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight md:text-[40px]">{catName ?? "Tudo"}</h1>
        </div>
        <span className="tabular pb-1.5 text-[13px] text-warm-500">
          {filtered.length} {filtered.length === 1 ? "item" : "itens"}
        </span>
      </header>

      <div className="sticky top-0 z-30 -mx-4 space-y-3 bg-paper/90 px-4 pb-3 pt-2 backdrop-blur-lg sm:-mx-6 sm:px-6 md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar produto"
              aria-label="Buscar produto"
              className="h-11 w-full rounded-2xl bg-white pl-10 pr-9 text-[15px] shadow-soft ring-1 ring-sand-100 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-ink/70"
            />
            {q ? (
              <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-400" aria-label="Limpar busca">
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <button
            onClick={() => setFiltersOpen(true)}
            className="relative flex h-11 items-center gap-2 rounded-2xl bg-white px-3.5 text-[14px] font-medium text-ink shadow-soft ring-1 ring-sand-100"
            aria-label="Filtros e ordenação"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilters ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] text-paper">
                {activeFilters}
              </span>
            ) : null}
          </button>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Chip active={!cat} onClick={() => setCat("")}>
            Todos
          </Chip>
          {categories.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? "" : c.id)}>
              <CategoryIcon name={c.icon} className="h-3.5 w-3.5" />
              {c.name}
              {!c.in_scope ? <span className="text-[11px] opacity-60">(fora)</span> : null}
            </Chip>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-xl">Nada por aqui</p>
          <p className="mt-1 text-[14px] text-warm-500">
            {products.length ? "Nenhum produto com esses filtros." : "Sua lista ainda está vazia."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {products.length ? (
              <Button variant="secondary" onClick={clearAll}>
                Limpar filtros
              </Button>
            ) : null}
            <Button onClick={() => quickAdd(cat || null)}>Adicionar produto</Button>
          </div>
        </div>
      ) : (
        <ul className="mt-2 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filtered.map((p) => (
            <ProductCard key={p.id} p={p} showCategory={!cat} />
          ))}
        </ul>
      )}

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros e ordem"
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setStatuses([]);
                setPrio("");
                setBought("todos");
                setSort("prioridade");
              }}
            >
              Limpar
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              Ver {filtered.length} {filtered.length === 1 ? "item" : "itens"}
            </Button>
          </div>
        }
      >
        <div className="space-y-6 pb-2 pt-2">
          <FilterGroup title="Compra">
            {(["todos", "pendentes", "comprados"] as Bought[]).map((b) => (
              <Chip key={b} active={bought === b} onClick={() => setBought(b)}>
                {b === "todos" ? "Todos" : b === "pendentes" ? "Não comprados" : "Comprados"}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Status">
            {STATUSES.map((s) => (
              <Chip
                key={s}
                active={statuses.includes(s)}
                onClick={() => setStatuses((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))}
              >
                <span className={cn("h-2 w-2 rounded-full", STATUS_META[s].dot)} />
                {STATUS_META[s].label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Prioridade">
            {PRIORITIES.map((p) => (
              <Chip key={p} active={prio === p} onClick={() => setPrio(prio === p ? "" : p)}>
                {PRIORITY_META[p].label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Ordenar por" icon={<ArrowDownUp className="h-3.5 w-3.5" />}>
            {SORTS.map((s) => (
              <Chip key={s.value} active={sort === s.value} onClick={() => setSort(s.value)}>
                {s.label}
              </Chip>
            ))}
          </FilterGroup>
        </div>
      </Sheet>
    </div>
  );
}

function FilterGroup({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-warm-500">
        {icon}
        {title}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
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
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium ring-1 transition-all active:scale-95",
        active ? "bg-ink text-paper ring-ink" : "bg-white text-warm-600 ring-sand-200 hover:bg-sand-50",
      )}
    >
      {children}
    </button>
  );
}

function ProductCard({ p, showCategory }: { p: ProductOverview; showCategory: boolean }) {
  const est = lineEstimate(p);
  const bought = p.status === "comprado";
  const skipped = p.status === "nao_comprar";
  return (
    <li>
      <Link
        href={`/produto/${p.id}`}
        className={cn(
          "group flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-soft ring-1 ring-sand-100 transition-all hover:shadow-lift active:scale-[0.99]",
          skipped && "opacity-60",
        )}
      >
        <PriorityMark priority={p.priority} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={cn("text-[15px] font-semibold leading-snug text-ink", skipped && "line-through")}>
              {p.name}
              {p.quantity > 1 ? <span className="tabular ml-1.5 text-[13px] font-medium text-warm-400">×{p.quantity}</span> : null}
            </p>
            <div className="shrink-0 text-right">
              {bought && p.purchased_price != null ? (
                <span className="tabular text-[14px] font-semibold text-[#4c6849]">{money(p.purchased_price)}</span>
              ) : est != null ? (
                <span className="tabular text-[14px] font-semibold text-ink">{money(est)}</span>
              ) : (
                <span className="text-[12px] text-warm-400">sem preço</span>
              )}
            </div>
          </div>
          <p className="mt-0.5 truncate text-[12.5px] text-warm-500">
            {[showCategory ? p.category_name : null, p.subcategory_name].filter(Boolean).join(" · ") || "Sem subcategoria"}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StatusPicker
              productId={p.id}
              productName={p.name}
              status={p.status}
              suggestedPrice={est}
              purchasedPrice={p.purchased_price}
              purchasedAt={p.purchased_at}
            />
            {p.offer_count > 0 ? (
              <span className="flex items-center gap-1 text-[12px] text-warm-500">
                <Link2 className="h-3.5 w-3.5" />
                {p.offer_count} {p.offer_count === 1 ? "opção" : "opções"}
                {p.min_price != null ? <span className="tabular text-warm-400">· a partir de {money(p.min_price)}</span> : null}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </li>
  );
}

export function PriorityMark({ priority }: { priority: ProductPriority }) {
  const bars = priority === "alta" ? 3 : priority === "media" ? 2 : 1;
  return (
    <span className="mt-1 flex h-4 items-end gap-[2px]" title={`Prioridade ${PRIORITY_META[priority].label.toLowerCase()}`} aria-label={`Prioridade ${PRIORITY_META[priority].label}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("w-[3px] rounded-full", i <= bars ? "bg-ink" : "bg-sand-200")} style={{ height: `${4 + i * 4}px` }} />
      ))}
    </span>
  );
}
