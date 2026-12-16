"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, ExternalLink, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteModel, deleteOffer, deleteProduct, setFavoriteOffer, setProductStatus, updateProduct } from "@/app/actions";
import { PRIORITIES, PRIORITY_META, STATUS_META } from "@/lib/constants";
import type { CategoryWithSubs, ProductModel, ProductOffer, ProductOverview, ProductPriority, ProductStatus } from "@/lib/types";
import { lineEstimate } from "@/lib/metrics";
import { hostname, money, parseMoney, shortDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PurchaseForm, StatusOptions, type Purchase } from "@/components/status-picker";
import { StatusBadge } from "@/components/status-badge";
import { PriorityPicker } from "@/components/priority-picker";
import { ProductIcon } from "@/components/product-icon";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { ConfirmSheet } from "@/components/ui/confirm";
import { Input, Label, MoneyInput, Select, Textarea } from "@/components/ui/field";
import { QtyStepper, Segmented } from "@/components/quick-add";
import { OfferSheet, ModelSheet } from "./offer-sheet";

type Props = {
  product: ProductOverview;
  models: ProductModel[];
  offers: ProductOffer[];
  categories: CategoryWithSubs[];
};

export function ProductDetail({ product: p, models, offers, categories }: Props) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [offerSheet, setOfferSheet] = useState<{
    open: boolean;
    offer?: ProductOffer;
    modelId?: string | null;
  }>({ open: false });
  const [modelSheet, setModelSheet] = useState<{
    open: boolean;
    model?: ProductModel;
  }>({ open: false });
  const est = lineEstimate(p);

  const groups = [
    ...models.map((m) => ({
      model: m,
      offers: offers.filter((o) => o.model_id === m.id),
    })),
    {
      model: null as ProductModel | null,
      offers: offers.filter((o) => !o.model_id),
    },
  ].filter((g) => g.model || g.offers.length);
  const cheapest = offers.reduce<number | null>((min, o) => (o.price != null && (min == null || o.price < min) ? o.price : min), null);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/lista"
          onClick={(e) => {
            if (window.history.length > 1) {
              e.preventDefault();
              router.back();
            }
          }}
          className="-ml-2 flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[14px] font-medium text-warm-500 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Lista
        </Link>
        <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} aria-label="Excluir produto">
          <Trash2 className="h-4 w-4" /> Excluir
        </Button>
      </div>

      <header className="mb-6 flex items-start gap-4">
        <ProductIcon
          name={p.name}
          subcategory={p.subcategory_name}
          categoryIcon={categories.find((c) => c.id === p.category_id)?.icon ?? null}
          size="lg"
          className="mt-1 shadow-soft"
        />
        <div className="min-w-0">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-rose-600">
            {p.category_name}
            {p.subcategory_name ? ` · ${p.subcategory_name}` : ""}
          </p>
          <h1 className="mt-1 font-display text-[28px] leading-tight tracking-tight text-ink md:text-[38px]">
            {p.name}
            {p.quantity > 1 ? <span className="tabular ml-2 text-[20px] text-rose-400">×{p.quantity}</span> : null}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a href="#etapa" className="rounded-full transition-transform active:scale-95" aria-label="Ir para o status da compra">
              <StatusBadge status={p.status} className="px-3 py-1.5 text-[13px]" />
            </a>
            <PriorityPicker productId={p.id} productName={p.name} priority={p.priority} />
          </div>
        </div>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Stat
          label="Estimado"
          value={money(est)}
          hint={p.ref_unit_price != null && p.quantity > 1 ? `${money(p.ref_unit_price)} / un.` : sourceHint(p)}
        />
        <Stat
          label="Menor preço"
          value={money(cheapest)}
          hint={offers.length ? `${offers.length} ${offers.length === 1 ? "opção" : "opções"}` : "sem opções"}
        />
        {p.status === "comprado" ? (
          <Stat label="Pago" value={money(p.purchased_price)} hint={p.purchased_at ? shortDate(p.purchased_at) : undefined} accent />
        ) : (
          <Stat label="Escolhida" value={money(p.favorite_price)} hint={p.favorite_store ?? "marque uma ★"} />
        )}
      </div>

      <section className="mb-8">
        <SectionTitle
          action={
            <div className="flex gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => setModelSheet({ open: true })}>
                <Plus className="h-4 w-4" /> Modelo
              </Button>
              <Button size="sm" onClick={() => setOfferSheet({ open: true })}>
                <Plus className="h-4 w-4" /> Link
              </Button>
            </div>
          }
        >
          Opções de compra
        </SectionTitle>

        {groups.length === 0 ? (
          <button
            onClick={() => setOfferSheet({ open: true })}
            className="w-full rounded-2xl border border-dashed border-sand-200 px-4 py-8 text-center transition-colors hover:bg-white"
          >
            <p className="text-[15px] font-medium text-ink">Cole o primeiro link</p>
            <p className="mt-1 text-[13px] text-warm-500">O app lê a loja, a marca, o modelo e o preço para você conferir.</p>
          </button>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <ModelGroup
                key={g.model?.id ?? "none"}
                model={g.model}
                offers={g.offers}
                cheapest={cheapest}
                onAdd={() => setOfferSheet({ open: true, modelId: g.model?.id ?? null })}
                onEditModel={() => g.model && setModelSheet({ open: true, model: g.model })}
                onEditOffer={(o) => setOfferSheet({ open: true, offer: o })}
              />
            ))}
          </div>
        )}
      </section>

      <DetailsForm key={p.id} p={p} categories={categories} />

      <StatusSection key={`${p.id}-${p.status}`} p={p} suggested={est} />

      <p className="mt-6 text-center text-[12px] text-warm-400">
        Cadastrado em {shortDate(p.created_at)} · atualizado em {shortDate(p.updated_at)}
      </p>

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir produto?"
        description={`“${p.name}” e todas as opções de compra serão apagados. Não dá para desfazer.`}
        onConfirm={async () => {
          const res = await deleteProduct(p.id);
          if (!res.ok) return void toast.error(res.error);
          toast.success("Produto excluído");
          router.replace("/lista");
        }}
      />
      <OfferSheet
        open={offerSheet.open}
        onClose={() => setOfferSheet({ open: false })}
        productId={p.id}
        models={models}
        offer={offerSheet.offer}
        defaultModelId={offerSheet.modelId}
      />
      <ModelSheet open={modelSheet.open} onClose={() => setModelSheet({ open: false })} productId={p.id} model={modelSheet.model} />
    </div>
  );
}

/** Última etapa da tela: depois de pesquisar e preencher, define o status. Ao comprar, volta para a lista. */
function StatusSection({ p, suggested }: { p: ProductOverview; suggested: number | null }) {
  const router = useRouter();
  const [current, setCurrent] = useState<ProductStatus>(p.status);
  const [step, setStep] = useState<"pick" | "purchase">("pick");
  const [pending, start] = useTransition();

  function back() {
    if (window.history.length > 1) router.back();
    else router.replace("/lista");
  }

  function commit(next: ProductStatus, purchase?: Purchase) {
    const before = current;
    setCurrent(next);
    start(async () => {
      const res = await setProductStatus(p.id, next, purchase);
      if (!res.ok) {
        setCurrent(before);
        setStep("pick");
        return void toast.error(res.error);
      }
      toast.success(`${p.name}: ${STATUS_META[next].label.toLowerCase()}`);
      if (next === "comprado") back();
    });
  }

  return (
    <section id="etapa" className="mt-8 scroll-mt-20">
      <SectionTitle>Status da compra</SectionTitle>
      <Card className="bg-blush">
        {step === "pick" ? (
          <StatusOptions
            compact
            current={current}
            onPick={(s) => {
              if (s === "comprado") return setStep("purchase");
              if (s !== current) commit(s);
            }}
          />
        ) : (
          <>
            <p className="mb-2 text-[14px] font-semibold text-ink">Registrar compra</p>
            <PurchaseForm
              suggestedPrice={suggested}
              initialPrice={p.purchased_price ?? suggested}
              initialDate={p.purchased_at}
              pending={pending}
              onBack={() => setStep("pick")}
              onSubmit={(x) => commit("comprado", x)}
            />
          </>
        )}
      </Card>
    </section>
  );
}

function sourceHint(p: ProductOverview) {
  if (p.estimated_price != null) return "estimativa manual";
  if (p.favorite_price != null) return "pela opção escolhida";
  if (p.min_price != null) return "pelo menor preço";
  return "sem preço ainda";
}

function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="rounded-[20px] bg-white p-3.5 shadow-soft ring-1 ring-sand-100 last:col-span-2 sm:last:col-span-1">
      <p className="text-[12px] font-semibold text-warm-500">{label}</p>
      <p className={cn("tabular mt-0.5 font-display text-[22px] leading-tight", accent ? "text-[#0f7a4a]" : "text-ink")}>{value}</p>
      {hint ? <p className="mt-0.5 truncate text-[11.5px] text-warm-400">{hint}</p> : null}
    </div>
  );
}

function ModelGroup({
  model,
  offers,
  cheapest,
  onAdd,
  onEditModel,
  onEditOffer,
}: {
  model: ProductModel | null;
  offers: ProductOffer[];
  cheapest: number | null;
  onAdd: () => void;
  onEditModel: () => void;
  onEditOffer: (o: ProductOffer) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const min = offers.reduce<number | null>((m, o) => (o.price != null && (m == null || o.price < m) ? o.price : m), null);
  const sorted = [...offers].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  return (
    <Card className="p-0 sm:p-0">
      <div className="flex items-center justify-between gap-3 border-b border-sand-100 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">
            {model ? [model.brand, model.model].filter(Boolean).join(" ") : "Sem modelo definido"}
          </p>
          <p className="text-[12px] text-warm-500">
            {offers.length} {offers.length === 1 ? "link" : "links"}
            {min != null ? ` · a partir de ${money(min)}` : ""}
            {model?.notes ? ` · ${model.notes}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <IconBtn label="Adicionar link a este modelo" onClick={onAdd}>
            <Plus className="h-4 w-4" />
          </IconBtn>
          {model ? (
            <>
              <IconBtn label="Editar modelo" onClick={onEditModel}>
                <Pencil className="h-4 w-4" />
              </IconBtn>
              <IconBtn label="Excluir modelo" onClick={() => setConfirm(true)}>
                <Trash2 className="h-4 w-4" />
              </IconBtn>
            </>
          ) : null}
        </div>
      </div>
      {sorted.length ? (
        <ul className="divide-y divide-sand-100">
          {sorted.map((o) => (
            <OfferRow key={o.id} o={o} best={o.price != null && o.price === cheapest} onEdit={() => onEditOffer(o)} />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-3 text-[13px] text-warm-400">Nenhum link neste modelo ainda.</p>
      )}
      {model ? (
        <ConfirmSheet
          open={confirm}
          onClose={() => setConfirm(false)}
          title="Excluir modelo?"
          description="Os links deste modelo continuam no produto, no grupo “Sem modelo definido”."
          onConfirm={async () => {
            const res = await deleteModel(model.id);
            setConfirm(false);
            if (res.ok) toast.success(res.message ?? "Modelo excluído");
            else toast.error(res.error);
          }}
        />
      ) : null}
    </Card>
  );
}

function OfferRow({ o, best, onEdit }: { o: ProductOffer; best: boolean; onEdit: () => void }) {
  const [fav, setFav] = useState(o.is_favorite);
  const [prevFav, setPrevFav] = useState(o.is_favorite);
  if (o.is_favorite !== prevFav) {
    setPrevFav(o.is_favorite);
    setFav(o.is_favorite);
  }
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  return (
    <li className="flex items-center gap-1 px-1.5 py-2.5 sm:gap-2 sm:px-3">
      <button
        onClick={() => {
          const next = !fav;
          setFav(next);
          start(async () => {
            const res = await setFavoriteOffer(o.id, next);
            if (!res.ok) {
              setFav(!next);
              toast.error(res.error);
            } else if (next) toast.success(`${o.store_name} marcada como escolhida`);
          });
        }}
        disabled={pending}
        aria-pressed={fav}
        aria-label={fav ? "Desmarcar como escolhida" : "Marcar como escolhida"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
      >
        <Star className={cn("h-[18px] w-[18px] transition-colors", fav ? "fill-gold text-gold" : "text-sand-200 hover:text-gold")} />
      </button>
      <button onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 truncate text-[14.5px] font-semibold text-ink">{o.store_name}</span>
          <span className="tabular shrink-0 text-[15px] font-bold text-ink">{money(o.price)}</span>
        </span>
        <span className="mt-0.5 flex items-center gap-1.5">
          {best ? (
            <span className="shrink-0 rounded-full bg-[#dcf5e8] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0f7a4a]">
              menor preço
            </span>
          ) : null}
          <span className="min-w-0 truncate text-[12px] text-warm-400">{o.notes || hostname(o.product_url) || "sem link"}</span>
        </span>
      </button>
      {o.product_url ? (
        <a
          href={o.product_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-warm-500 transition-colors hover:bg-sand-100 hover:text-ink"
          aria-label={`Abrir na ${o.store_name}`}
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      ) : (
        <span className="w-9 shrink-0" />
      )}
      <IconBtn label="Excluir link" onClick={() => setConfirm(true)}>
        <Trash2 className="h-4 w-4" />
      </IconBtn>
      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Excluir este link?"
        description={`${o.store_name}${o.price != null ? ` · ${money(o.price)}` : ""}`}
        onConfirm={async () => {
          const res = await deleteOffer(o.id);
          setConfirm(false);
          if (res.ok) toast.success("Link excluído");
          else toast.error(res.error);
        }}
      />
    </li>
  );
}

function IconBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-warm-400 transition-colors hover:bg-sand-100 hover:text-ink"
    >
      {children}
    </button>
  );
}

type DetailFields = {
  name: string;
  category_id: string;
  subcategory_id: string;
  quantity: number;
  priority: ProductPriority;
  estimate: string;
  paid: string;
  paidAt: string;
  comments: string;
  notes: string;
};

const moneyStr = (v: number | null) => (v != null ? v.toFixed(2).replace(".", ",") : "");
const toFields = (p: ProductOverview): DetailFields => ({
  name: p.name,
  category_id: p.category_id,
  subcategory_id: p.subcategory_id ?? "",
  quantity: p.quantity,
  priority: p.priority,
  estimate: moneyStr(p.estimated_price),
  paid: moneyStr(p.purchased_price),
  paidAt: p.purchased_at ?? "",
  comments: p.comments ?? "",
  notes: p.notes ?? "",
});
const MONEY_KEYS = new Set<keyof DetailFields>(["estimate", "paid"]);
const same = (k: keyof DetailFields, a: DetailFields, b: DetailFields) =>
  MONEY_KEYS.has(k) ? parseMoney(String(a[k])) === parseMoney(String(b[k])) : a[k] === b[k];

/** Detalhes salvos sozinhos (sem botão): grava ~1s depois de parar de digitar, ao sair do campo e ao sair da tela. */
function DetailsForm({ p, categories }: { p: ProductOverview; categories: CategoryWithSubs[] }) {
  const incoming = toFields(p);
  const [base, setBase] = useState(incoming);
  const [form, setForm] = useState(incoming);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // Dados novos do servidor (ex.: prioridade trocada no topo): adota o que não foi editado aqui.
  const keys = Object.keys(incoming) as (keyof DetailFields)[];
  if (keys.some((k) => !same(k, incoming, base))) {
    const next = { ...form } as Record<keyof DetailFields, unknown>;
    for (const k of keys) if (same(k, form, base)) next[k] = incoming[k];
    setBase(incoming);
    setForm(next as DetailFields);
  }

  const set = <K extends keyof DetailFields>(k: K, v: DetailFields[K]) => setForm((f) => ({ ...f, [k]: v }));
  const subs = categories.find((c) => c.id === form.category_id)?.subcategories ?? [];
  const bought = p.status === "comprado";

  const patch = useMemo(() => {
    if (!form.name.trim()) return null;
    const out: Record<string, unknown> = {};
    for (const k of keys) {
      if (same(k, form, base)) continue;
      if ((k === "paid" || k === "paidAt") && !bought) continue;
      if (k === "estimate") out.estimated_price = parseMoney(form.estimate);
      else if (k === "paid") out.purchased_price = parseMoney(form.paid);
      else if (k === "paidAt") out.purchased_at = form.paidAt || null;
      else if (k === "subcategory_id") out.subcategory_id = form.subcategory_id || null;
      else if (k === "name") out.name = form.name.trim();
      else out[k] = form[k];
    }
    return Object.keys(out).length ? out : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, base, bought]);

  const latest = useRef<{ patch: typeof patch; sent: string | null }>({
    patch: null,
    sent: null,
  });
  useEffect(() => {
    latest.current.patch = patch;
  }, [patch]);

  const flush = useCallback(() => {
    const pt = latest.current.patch;
    if (!pt) return;
    const sig = JSON.stringify(pt);
    if (sig === latest.current.sent) return;
    latest.current.sent = sig;
    setSaving(true);
    void updateProduct(p.id, pt as Parameters<typeof updateProduct>[1]).then((res) => {
      setSaving(false);
      if (res.ok) setSavedAt(Date.now());
      else {
        latest.current.sent = null;
        toast.error(res.error);
      }
    });
  }, [p.id]);

  useEffect(() => {
    if (!patch) return;
    const t = setTimeout(flush, 900);
    return () => clearTimeout(t);
  }, [patch, flush]);

  // Ao sair da tela (ex.: marcou comprado e voltou para a lista), grava o que faltar.
  useEffect(() => () => flush(), [flush]);

  return (
    <section>
      <SectionTitle
        action={
          <span className="flex items-center gap-1 text-[12px] font-medium text-warm-400" aria-live="polite">
            {saving || patch ? (
              "Salvando…"
            ) : savedAt ? (
              <>
                <Check className="h-3.5 w-3.5 text-sage" /> Salvo
              </>
            ) : (
              "Salva sozinho"
            )}
          </span>
        }
      >
        Detalhes
      </SectionTitle>
      <Card>
        <form
          className="space-y-4"
          onBlur={flush}
          onSubmit={(e) => {
            e.preventDefault();
            flush();
          }}
        >
          <div>
            <Label htmlFor="d-name">Nome</Label>
            <Input id="d-name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="d-cat">Ambiente</Label>
              <Select
                id="d-cat"
                value={form.category_id}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    category_id: e.target.value,
                    subcategory_id: "",
                  }))
                }
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="d-sub">Subcategoria</Label>
              <Select id="d-sub" value={form.subcategory_id} onChange={(e) => set("subcategory_id", e.target.value)}>
                <option value="">Sem subcategoria</option>
                {subs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-4">
            <div>
              <Label>Quantidade</Label>
              <QtyStepper value={form.quantity} onChange={(v) => set("quantity", v)} />
            </div>
            <div>
              <Label>Prioridade</Label>
              <Segmented
                value={form.priority}
                onChange={(v) => set("priority", v as ProductPriority)}
                options={PRIORITIES.map((x) => ({
                  value: x,
                  label: PRIORITY_META[x].label,
                }))}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="d-est" hint="por unidade · opcional">
              Preço estimado
            </Label>
            <MoneyInput id="d-est" value={form.estimate} onChange={(e) => set("estimate", e.target.value)} />
          </div>
          {bought ? (
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-[#ecf8f1] p-3.5 sm:grid-cols-2">
              <div>
                <Label htmlFor="d-paid">Valor pago (total)</Label>
                <MoneyInput id="d-paid" value={form.paid} onChange={(e) => set("paid", e.target.value)} />
              </div>
              <div>
                <Label htmlFor="d-paid-at">Data da compra</Label>
                <Input id="d-paid-at" type="date" value={form.paidAt} onChange={(e) => set("paidAt", e.target.value)} />
              </div>
            </div>
          ) : null}
          <div>
            <Label htmlFor="d-com">Comentários</Label>
            <Textarea
              id="d-com"
              value={form.comments}
              onChange={(e) => set("comments", e.target.value)}
              placeholder="Medidas, cores, o que considerar…"
            />
          </div>
          <div>
            <Label htmlFor="d-notes">Observações</Label>
            <Textarea id="d-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </form>
      </Card>
    </section>
  );
}
