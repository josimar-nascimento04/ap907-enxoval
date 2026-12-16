"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, Check, CheckSquare, Link2, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { bulkDeleteProducts, bulkUpdateProducts } from "@/app/actions";
import { ConfirmSheet } from "@/components/ui/confirm";
import { ItemMenu, useLongPress } from "./item-menu";
import { PRIORITIES, PRIORITY_META, STATUSES, STATUS_META } from "@/lib/constants";
import type { CategoryWithSubs, ProductOverview, ProductPriority, ProductStatus } from "@/lib/types";
import { lineEstimate } from "@/lib/metrics";
import { money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { StatusOptions, StatusPicker } from "@/components/status-picker";
import { PriorityBadge, PriorityOptions, PriorityPicker } from "@/components/priority-picker";
import { StatusBadge } from "@/components/status-badge";
import { ProductIcon } from "@/components/product-icon";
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

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** Filtros vivem na URL (podem ser compartilhados e o menu "Compras" abre já filtrado). */
function useListParams() {
  const sp = useSearchParams();
  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `/lista?${qs}` : "/lista");
  };
  const statuses = (sp.get("status")?.split(",").filter((s) => STATUSES.includes(s as ProductStatus)) ?? []) as ProductStatus[];
  const prio = (PRIORITIES as string[]).includes(sp.get("prioridade") ?? "") ? (sp.get("prioridade") as ProductPriority) : "";
  const bought = (["comprados", "pendentes"].includes(sp.get("compra") ?? "") ? sp.get("compra") : "todos") as Bought;
  const sort = (SORTS.some((s) => s.value === sp.get("ordem")) ? sp.get("ordem") : "prioridade") as Sort;
  return { q: sp.get("q") ?? "", cat: sp.get("ambiente") ?? "", sub: sp.get("sub") ?? "", statuses, prio, bought, sort, set };
}

export function ListView({ products, categories }: { products: ProductOverview[]; categories: CategoryWithSubs[] }) {
  const quickAdd = useQuickAdd();
  const { q, cat, sub, statuses, prio, bought, sort, set } = useListParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menuFor, setMenuFor] = useState<ProductOverview | null>(null);

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const currentCat = cat ? catById.get(cat) : undefined;

  const filtered = useMemo(() => {
    const term = fold(q.trim());
    const list = products.filter((p) => {
      if (cat && p.category_id !== cat) return false;
      if (sub && (sub === "none" ? p.subcategory_id : p.subcategory_id !== sub)) return false;
      if (statuses.length && !statuses.includes(p.status)) return false;
      if (prio && p.priority !== prio) return false;
      if (bought === "comprados" && p.status !== "comprado") return false;
      if (bought === "pendentes" && (p.status === "comprado" || p.status === "nao_comprar")) return false;
      if (term && !fold(`${p.name} ${p.subcategory_name ?? ""}`).includes(term)) return false;
      return true;
    });
    const price = (p: ProductOverview) => (p.status === "comprado" && p.purchased_price != null ? p.purchased_price : lineEstimate(p));
    const statusRank = (p: ProductOverview) => (p.status === "nao_comprar" ? 2 : p.status === "comprado" ? 1 : 0);
    return list.sort((a, b) => {
      switch (sort) {
        case "prioridade":
          return statusRank(a) - statusRank(b) || PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank || a.name.localeCompare(b.name, "pt-BR");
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
  }, [products, q, cat, sub, statuses, prio, bought, sort]);

  // Agrupa por subcategoria (dentro de um ambiente) ou por ambiente (na lista toda)
  // Ordem padrão: grupos por prioridade (alta primeiro), depois comprados e "não comprar"
  const groups = useMemo(() => {
    if (sort !== "prioridade" || q.trim()) return [{ key: "all", label: null as string | null, tone: null as ProductPriority | "done" | "skip" | null, items: filtered }];
    const catOrder = new Map(categories.map((c, i) => [c.id, i]));
    const byPlace = (a: ProductOverview, b: ProductOverview) =>
      (catOrder.get(a.category_id) ?? 99) - (catOrder.get(b.category_id) ?? 99) ||
      (a.subcategory_name ?? "~").localeCompare(b.subcategory_name ?? "~", "pt-BR") ||
      a.name.localeCompare(b.name, "pt-BR");
    const pending = (p: ProductOverview) => p.status !== "comprado" && p.status !== "nao_comprar";
    return [
      ...PRIORITIES.map((pr) => ({
        key: pr,
        label: `Prioridade ${PRIORITY_META[pr].label.toLowerCase()}`,
        tone: pr as ProductPriority | "done" | "skip",
        items: filtered.filter((p) => pending(p) && p.priority === pr).sort(byPlace),
      })),
      { key: "done", label: "Comprados", tone: "done" as const, items: filtered.filter((p) => p.status === "comprado").sort(byPlace) },
      { key: "skip", label: "Não comprar", tone: "skip" as const, items: filtered.filter((p) => p.status === "nao_comprar").sort(byPlace) },
    ].filter((g) => g.items.length);
  }, [filtered, sort, q, categories]);

  const subCounts = useMemo(() => {
    const m = new Map<string, number>();
    if (!cat) return m;
    for (const p of products) if (p.category_id === cat) m.set(p.subcategory_id ?? "none", (m.get(p.subcategory_id ?? "none") ?? 0) + 1);
    return m;
  }, [products, cat]);

  const activeFilters = (statuses.length ? 1 : 0) + (prio ? 1 : 0) + (bought !== "todos" ? 1 : 0);
  const title = bought === "comprados" && !cat ? "Compras" : (currentCat?.name ?? "Tudo");

  function toggle(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleMany(ids: string[]) {
    setSelected((cur) => {
      const next = new Set(cur);
      const all = ids.every((id) => next.has(id));
      ids.forEach((id) => (all ? next.delete(id) : next.add(id)));
      return next;
    });
  }
  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  return (
    <div>
      <header className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-rose-600">Lista de enxoval</p>
          <h1 className="mt-1 truncate font-display text-[32px] leading-tight tracking-tight text-ink md:text-[40px]">{title}</h1>
          <p className="tabular mt-0.5 text-[13px] text-warm-500">
            {filtered.length} {filtered.length === 1 ? "item" : "itens"}
            <span className="text-warm-400"> · segure um item para ações rápidas</span>
          </p>
        </div>
        <Button
          variant={selecting ? "dark" : "secondary"}
          size="sm"
          onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
          className="mb-1"
        >
          {selecting ? <X className="h-4 w-4" /> : <CheckSquare className="h-4 w-4" />}
          {selecting ? "Cancelar" : "Selecionar"}
        </Button>
      </header>

      <div className="sticky top-14 z-30 -mx-4 space-y-2 bg-paper/90 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-6 sm:px-6 md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-400" />
            <input
              value={q}
              onChange={(e) => set({ q: e.target.value || null })}
              placeholder="Buscar produto"
              aria-label="Buscar produto"
              className="h-11 w-full rounded-2xl bg-white pl-10 pr-9 text-[15px] text-ink shadow-soft ring-1 ring-sand-100 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
            {q ? (
              <button onClick={() => set({ q: null })} className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-400" aria-label="Limpar busca">
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <button
            onClick={() => setFiltersOpen(true)}
            className="relative flex h-11 items-center gap-2 rounded-2xl bg-white px-3.5 text-[14px] font-semibold text-ink shadow-soft ring-1 ring-sand-100"
            aria-label="Filtros e ordenação"
          >
            <SlidersHorizontal className="h-4 w-4 text-rose-600" />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilters ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-romance px-1 text-[11px] font-bold text-white">
                {activeFilters}
              </span>
            ) : null}
          </button>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
          <Chip active={!cat} onClick={() => set({ ambiente: null, sub: null })}>
            Todos
          </Chip>
          {categories.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => set({ ambiente: cat === c.id ? null : c.id, sub: null })}>
              <CategoryIcon name={c.icon} className="h-3.5 w-3.5" />
              {c.name}
              {!c.in_scope ? <span className="text-[11px] opacity-70">(fora)</span> : null}
            </Chip>
          ))}
        </div>

        {currentCat && currentCat.subcategories.length ? (
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0" aria-label="Subcategorias">
            <SubChip active={!sub} onClick={() => set({ sub: null })}>
              Todas
            </SubChip>
            {currentCat.subcategories.map((s) => (
              <SubChip key={s.id} active={sub === s.id} onClick={() => set({ sub: sub === s.id ? null : s.id })} count={subCounts.get(s.id) ?? 0}>
                {s.name}
              </SubChip>
            ))}
            {subCounts.get("none") ? (
              <SubChip active={sub === "none"} onClick={() => set({ sub: sub === "none" ? null : "none" })} count={subCounts.get("none")}>
                Sem subcategoria
              </SubChip>
            ) : null}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-xl text-ink">Nada por aqui</p>
          <p className="mt-1 text-[14px] text-warm-500">{products.length ? "Nenhum produto com esses filtros." : "Sua lista ainda está vazia."}</p>
          <div className="mt-5 flex justify-center gap-2">
            {products.length ? (
              <Button variant="secondary" onClick={() => window.history.replaceState(null, "", "/lista")}>
                Limpar filtros
              </Button>
            ) : null}
            <Button onClick={() => quickAdd(cat || null)}>Adicionar produto</Button>
          </div>
        </div>
      ) : (
        <div className={cn("mt-2 space-y-6", selecting && "pb-40 md:pb-28")}>
          {groups.map((g) => {
            const ids = g.items.map((p) => p.id);
            const allIn = selecting && ids.every((id) => selected.has(id));
            return (
              <section key={g.key}>
                {g.label ? (
                  <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
                    <h2 className="flex min-w-0 items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] text-warm-600">
                      <span
                        className={cn(
                          "h-3.5 w-1 rounded-full",
                          g.tone === "alta" || g.tone === "media" || g.tone === "baixa" ? PRIORITY_META[g.tone].bar : g.tone === "done" ? "bg-sage" : "bg-warm-400",
                        )}
                      />
                      <span className="truncate">{g.label}</span>
                      <span className="tabular font-semibold text-warm-400">{g.items.length}</span>
                    </h2>
                    {selecting ? (
                      <button onClick={() => toggleMany(ids)} className="shrink-0 text-[12.5px] font-semibold text-rose-600">
                        {allIn ? "Desmarcar grupo" : "Selecionar grupo"}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {g.items.map((p) => (
                    <ProductCard
                      key={p.id}
                      p={p}
                      categoryIcon={catById.get(p.category_id)?.icon ?? null}
                      showCategory={!cat}
                      showSub
                      selecting={selecting}
                      selected={selected.has(p.id)}
                      onToggle={() => toggle(p.id)}
                      onLongPress={() => (selecting ? toggle(p.id) : setMenuFor(p))}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <ItemMenu
        product={menuFor}
        onClose={() => setMenuFor(null)}
        onSelectMany={(id) => {
          setMenuFor(null);
          setSelecting(true);
          setSelected(new Set([id]));
        }}
      />

      {selecting ? (
        <BulkBar
          ids={[...selected]}
          visibleIds={filtered.map((p) => p.id)}
          onSelectAll={() => toggleMany(filtered.map((p) => p.id))}
          onDone={stopSelecting}
        />
      ) : null}

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros e ordem"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => set({ status: null, prioridade: null, compra: null, ordem: null })}>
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
              <Chip key={b} active={bought === b} onClick={() => set({ compra: b === "todos" ? null : b })}>
                {b === "todos" ? "Todos" : b === "pendentes" ? "Não comprados" : "Comprados"}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Status">
            {STATUSES.map((s) => (
              <Chip
                key={s}
                active={statuses.includes(s)}
                onClick={() => {
                  const next = statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s];
                  set({ status: next.length ? next.join(",") : null });
                }}
              >
                <span className={cn("h-2 w-2 rounded-full", STATUS_META[s].dot)} />
                {STATUS_META[s].label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Prioridade">
            {PRIORITIES.map((p) => (
              <Chip key={p} active={prio === p} onClick={() => set({ prioridade: prio === p ? null : p })}>
                {PRIORITY_META[p].label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup title="Ordenar por" icon={<ArrowDownUp className="h-3.5 w-3.5" />}>
            {SORTS.map((s) => (
              <Chip key={s.value} active={sort === s.value} onClick={() => set({ ordem: s.value === "prioridade" ? null : s.value })}>
                {s.label}
              </Chip>
            ))}
          </FilterGroup>
        </div>
      </Sheet>
    </div>
  );
}

function BulkBar({ ids, visibleIds, onSelectAll, onDone }: { ids: string[]; visibleIds: string[]; onSelectAll: () => void; onDone: () => void }) {
  const [sheet, setSheet] = useState<"priority" | "status" | "delete" | null>(null);
  const [pending, start] = useTransition();
  const allVisible = visibleIds.length > 0 && visibleIds.every((id) => ids.includes(id));

  function apply(change: { priority?: ProductPriority; status?: ProductStatus }) {
    setSheet(null);
    start(async () => {
      const res = await bulkUpdateProducts(ids, change);
      if (!res.ok) return void toast.error(res.error);
      const what = change.priority ? `prioridade ${PRIORITY_META[change.priority].label.toLowerCase()}` : STATUS_META[change.status!].label.toLowerCase();
      toast.success(`${ids.length} ${ids.length === 1 ? "item" : "itens"}: ${what}`);
      onDone();
    });
  }

  return (
    <>
      <div className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 animate-sheet-up md:inset-x-auto md:bottom-6 md:left-1/2 md:w-[560px] md:-translate-x-1/2">
        <div className="rounded-[22px] bg-hero p-2.5 text-white shadow-lift ring-1 ring-white/10">
          <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-0.5">
            <p className="text-[14px] font-semibold">
              <span className="tabular">{ids.length}</span> {ids.length === 1 ? "selecionado" : "selecionados"}
            </p>
            <button onClick={onSelectAll} className="text-[12.5px] font-semibold text-rose-200">
              {allVisible ? "Desmarcar todos" : `Selecionar todos (${visibleIds.length})`}
            </button>
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <button
              disabled={!ids.length || pending}
              onClick={() => setSheet("priority")}
              className="h-11 rounded-2xl bg-white/12 text-[14px] font-semibold ring-1 ring-white/15 transition-colors hover:bg-white/20 disabled:opacity-40"
            >
              Prioridade
            </button>
            <button
              disabled={!ids.length || pending}
              onClick={() => setSheet("status")}
              className="h-11 rounded-2xl bg-white text-[14px] font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-40"
            >
              Status
            </button>
            <button
              disabled={!ids.length || pending}
              onClick={() => setSheet("delete")}
              aria-label="Excluir selecionados"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/15 transition-colors hover:bg-white/20 disabled:opacity-40"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </div>
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={() => setSheet(null)}
        title={`Excluir ${ids.length} ${ids.length === 1 ? "item" : "itens"}?`}
        description="Os produtos e as opções de compra deles serão apagados. Não dá para desfazer."
        onConfirm={async () => {
          const res = await bulkDeleteProducts(ids);
          setSheet(null);
          if (!res.ok) return void toast.error(res.error);
          toast.success(`${ids.length} ${ids.length === 1 ? "item excluído" : "itens excluídos"}`);
          onDone();
        }}
      />
      <Sheet open={sheet === "priority"} onClose={() => setSheet(null)} title="Prioridade" description={`${ids.length} ${ids.length === 1 ? "item" : "itens"}`} size="sm">
        <PriorityOptions current={null} onPick={(p) => apply({ priority: p })} />
      </Sheet>
      <Sheet
        open={sheet === "status"}
        onClose={() => setSheet(null)}
        title="Status"
        description={`${ids.length} ${ids.length === 1 ? "item" : "itens"} · “Comprado” usa a data de hoje, sem valor pago`}
        size="sm"
      >
        <StatusOptions current={null} onPick={(s) => apply({ status: s })} />
      </Sheet>
    </>
  );
}

function FilterGroup({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-warm-600">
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
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition-all active:scale-95",
        active ? "bg-romance text-white shadow-glow ring-rose-600" : "bg-white text-warm-600 ring-sand-200 hover:bg-rose-50",
      )}
    >
      {children}
    </button>
  );
}

function SubChip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[12.5px] font-semibold transition-all active:scale-95",
        active ? "bg-ink text-paper" : "bg-rose-50 text-rose-700 hover:bg-rose-100",
      )}
    >
      {children}
      {count != null ? <span className={cn("tabular text-[11px]", active ? "text-rose-200" : "text-rose-400")}>{count}</span> : null}
    </button>
  );
}

function ProductCard({
  p,
  categoryIcon,
  showCategory,
  showSub,
  selecting,
  selected,
  onToggle,
  onLongPress,
}: {
  p: ProductOverview;
  categoryIcon: string | null;
  showCategory: boolean;
  showSub: boolean;
  selecting: boolean;
  selected: boolean;
  onToggle: () => void;
  onLongPress: () => void;
}) {
  const press = useLongPress(onLongPress);
  const est = lineEstimate(p);
  const bought = p.status === "comprado";
  const skipped = p.status === "nao_comprar";
  const meta = [showCategory ? p.category_name : null, showSub ? p.subcategory_name : null].filter(Boolean).join(" · ");

  const body = (
    <>
      <div className="relative">
        <ProductIcon name={p.name} subcategory={p.subcategory_name} categoryIcon={categoryIcon} muted={skipped} />
        {selecting ? (
          <span
            className={cn(
              "absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-white transition-colors",
              selected ? "bg-romance text-white" : "bg-white text-transparent shadow-soft ring-sand-200",
            )}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        ) : bought ? (
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-sage text-white ring-2 ring-white">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("text-[15px] font-bold leading-snug text-ink", skipped && "text-warm-400 line-through")}>
              {p.name}
              {p.quantity > 1 ? <span className="tabular ml-1.5 text-[13px] font-semibold text-rose-500">×{p.quantity}</span> : null}
            </p>
            {meta ? <p className="mt-0.5 truncate text-[12.5px] text-warm-500">{meta}</p> : null}
          </div>
          <div className="shrink-0 pt-0.5 text-right">
            {bought && p.purchased_price != null ? (
              <span className="tabular text-[14.5px] font-bold text-[#0f7a4a]">{money(p.purchased_price)}</span>
            ) : est != null ? (
              <span className="tabular text-[14.5px] font-bold text-ink">{money(est)}</span>
            ) : (
              <span className="text-[12px] text-warm-400">sem preço</span>
            )}
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {selecting ? (
            <>
              <StatusBadge status={p.status} />
              <PriorityBadge priority={p.priority} />
            </>
          ) : (
            <>
              <StatusPicker
                productId={p.id}
                productName={p.name}
                status={p.status}
                suggestedPrice={est}
                purchasedPrice={p.purchased_price}
                purchasedAt={p.purchased_at}
              />
              <PriorityPicker productId={p.id} productName={p.name} priority={p.priority} />
            </>
          )}
          {p.offer_count > 0 ? (
            <span className="ml-auto flex items-center gap-1 text-[12px] font-medium text-warm-500">
              <Link2 className="h-3.5 w-3.5 text-rose-400" />
              {p.offer_count} {p.offer_count === 1 ? "opção" : "opções"}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  const cls = cn(
    "group flex w-full select-none items-start gap-3 rounded-[20px] [-webkit-touch-callout:none] bg-white p-3.5 text-left shadow-soft ring-1 transition-all hover:shadow-lift active:scale-[0.99]",
    selected ? "ring-2 ring-rose-400" : "ring-sand-100",
    skipped && !selecting && "opacity-70",
  );

  return (
    <li>
      {selecting ? (
        <button type="button" onClick={onToggle} aria-pressed={selected} aria-label={`Selecionar ${p.name}`} className={cls} {...press}>
          {body}
        </button>
      ) : (
        <Link href={`/produto/${p.id}`} className={cls} {...press}>
          {body}
        </Link>
      )}
    </li>
  );
}

export function PriorityMark({ priority }: { priority: ProductPriority }) {
  const bars = priority === "alta" ? 3 : priority === "media" ? 2 : 1;
  return (
    <span className="mt-1 flex h-4 items-end gap-[2px]" title={`Prioridade ${PRIORITY_META[priority].label.toLowerCase()}`} aria-label={`Prioridade ${PRIORITY_META[priority].label}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("w-[3px] rounded-full", i <= bars ? PRIORITY_META[priority].bar : "bg-sand-200")} style={{ height: `${4 + i * 4}px` }} />
      ))}
    </span>
  );
}
