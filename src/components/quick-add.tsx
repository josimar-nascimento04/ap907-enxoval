"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Link2, Loader2, Minus, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createProduct, previewLink } from "@/app/actions";
import { PRIORITIES, PRIORITY_META, STATUSES, STATUS_META } from "@/lib/constants";
import type { CategoryWithSubs, ProductPriority, ProductStatus } from "@/lib/types";
import { parseMoney, todayISO } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Sheet } from "./ui/sheet";
import { Button } from "./ui/button";
import { Input, Label, MoneyInput, Select, Textarea } from "./ui/field";
import { CategoryIcon } from "./category-icon";

type QuickAddProps = {
  open: boolean;
  onClose: () => void;
  categories: CategoryWithSubs[];
  defaultCategoryId?: string | null;
};

export function QuickAddSheet(props: QuickAddProps) {
  if (!props.open) return null;
  return <QuickAddInner key={props.defaultCategoryId ?? "all"} {...props} />;
}

function QuickAddInner({ open, onClose, categories, defaultCategoryId }: QuickAddProps) {
  const router = useRouter();
  const scoped = categories.filter((c) => c.in_scope);
  const first = defaultCategoryId ?? scoped[0]?.id ?? categories[0]?.id ?? "";
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(defaultCategoryId ?? first);
  const [subId, setSubId] = useState("");
  const [qty, setQty] = useState(1);
  const [priority, setPriority] = useState<ProductPriority>("media");
  const [status, setStatus] = useState<ProductStatus>("nao_iniciado");
  const [estimate, setEstimate] = useState("");
  const [comments, setComments] = useState("");
  const [paid, setPaid] = useState("");
  const [paidAt, setPaidAt] = useState(todayISO());
  const [url, setUrl] = useState("");
  const [store, setStore] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [reading, setReading] = useState(false);
  const [readInfo, setReadInfo] = useState<string | null>(null);
  const lastRead = useRef("");
  const [more, setMore] = useState(false);
  const [pending, start] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const subs = categories.find((c) => c.id === categoryId)?.subcategories ?? [];

  function reset(keepCategory = true) {
    setName("");
    setQty(1);
    setPriority("media");
    setStatus("nao_iniciado");
    setEstimate("");
    setComments("");
    setPaid("");
    setPaidAt(todayISO());
    setUrl("");
    setStore("");
    setOfferPrice("");
    setBrand("");
    setModel("");
    setReadInfo(null);
    lastRead.current = "";
    if (!keepCategory) setSubId("");
  }

  const fmt = (n: number) => n.toFixed(2).replace(".", ",");
  const hasOffer = !!url.trim() || !!store.trim();

  async function read(target: string) {
    const u = target.trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(u) || u === lastRead.current) return;
    lastRead.current = u;
    setReading(true);
    setReadInfo(null);
    const res = await previewLink(u);
    setReading(false);
    if (!res.ok || !res.data) return void setReadInfo(res.ok ? null : res.error);
    const d = res.data;
    if (d.store) setStore((s) => s || d.store!);
    if (d.price != null) {
      setOfferPrice(fmt(d.price));
      setPaid((p) => p || fmt(d.price!));
    }
    if (d.brand) setBrand(d.brand);
    if (d.model) setModel(d.model);
    const found = [[d.brand, d.model].filter(Boolean).join(" "), d.price != null ? "preço" : ""].filter(Boolean);
    setReadInfo(
      res.message ??
        (found.length ? `Encontrado: ${found.join(", ")}. Confira antes de salvar.` : "Não achei marca nem preço. Preencha à mão."),
    );
  }

  function submit(andAnother: boolean) {
    if (!name.trim()) {
      toast.error("Dê um nome ao produto");
      nameRef.current?.focus();
      return;
    }
    start(async () => {
      const res = await createProduct(
        {
          name,
          category_id: categoryId,
          subcategory_id: subId || null,
          quantity: qty,
          priority,
          status,
          estimated_price: parseMoney(estimate),
          comments,
          ...(status === "comprado" ? { purchased_price: parseMoney(paid), purchased_at: paidAt || null } : {}),
        },
        hasOffer
          ? {
              store_name: store.trim() || hostOf(url) || "Loja",
              product_url: url.trim() || null,
              price: parseMoney(offerPrice),
              new_model: brand.trim() || model.trim() ? { brand, model } : null,
            }
          : null,
      );
      if (!res.ok) return void toast.error(res.error);
      toast.success(`${name.trim()} adicionado`, {
        action: res.data ? { label: "Abrir", onClick: () => router.push(`/produto/${res.data!.id}`) } : undefined,
      });
      reset();
      if (andAnother) nameRef.current?.focus();
      else onClose();
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Novo produto"
      description="Só o nome é obrigatório. Dá para já colocar link e compra."
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => submit(true)} disabled={pending}>
            Salvar e outro
          </Button>
          <Button className="flex-1" onClick={() => submit(false)} loading={pending}>
            Salvar
          </Button>
        </div>
      }
    >
      <form
        className="space-y-5 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <div>
          <Label htmlFor="qa-name">Produto</Label>
          <Input
            id="qa-name"
            ref={nameRef}
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Air fryer"
            autoComplete="off"
            enterKeyHint="done"
          />
        </div>

        <div>
          <Label>Ambiente</Label>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1.5 sm:mx-0 sm:flex-wrap sm:px-0">
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => {
                  setCategoryId(c.id);
                  setSubId("");
                }}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium ring-1 transition-colors",
                  c.id === categoryId
                    ? "bg-romance text-white ring-rose-600 shadow-glow"
                    : "bg-white text-warm-600 ring-sand-200 hover:bg-sand-50",
                )}
              >
                <CategoryIcon name={c.icon} className="h-4 w-4" />
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <div>
            <Label htmlFor="qa-sub">Subcategoria</Label>
            <Select id="qa-sub" value={subId} onChange={(e) => setSubId(e.target.value)}>
              <option value="">Sem subcategoria</option>
              {subs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Qtd.</Label>
            <QtyStepper value={qty} onChange={setQty} />
          </div>
        </div>

        <div>
          <Label>Prioridade</Label>
          <Segmented
            value={priority}
            onChange={(v) => setPriority(v as ProductPriority)}
            options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_META[p].label }))}
          />
        </div>

        <div>
          <Label htmlFor="qa-status">Status</Label>
          <Select
            id="qa-status"
            value={status}
            onChange={(e) => {
              const next = e.target.value as ProductStatus;
              setStatus(next);
              if (next === "comprado" && !paid) setPaid(offerPrice);
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "comprado" ? "Já comprei" : STATUS_META[s].label}
              </option>
            ))}
          </Select>
        </div>

        {status === "comprado" ? (
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#ecf8f1] p-3.5">
            <div>
              <Label htmlFor="qa-paid">Valor pago (total)</Label>
              <MoneyInput id="qa-paid" value={paid} onChange={(e) => setPaid(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="qa-paid-at">Data da compra</Label>
              <Input id="qa-paid-at" type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
            </div>
          </div>
        ) : null}

        <div>
          <Label htmlFor="qa-url" hint="opcional">
            Link da loja
          </Label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-400" />
            <Input
              id="qa-url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={(e) => read(e.target.value)}
              onPaste={(e) => {
                const t = e.clipboardData.getData("text");
                if (t) setTimeout(() => read(t), 0);
              }}
              placeholder="Cole o link do produto"
              className="pl-10"
              autoComplete="off"
            />
          </div>
          {reading ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-warm-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Lendo a página…
            </p>
          ) : readInfo ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-warm-500">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" /> {readInfo}
            </p>
          ) : null}
        </div>

        {hasOffer ? (
          <div className="animate-fade-in grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="qa-store">Loja</Label>
              <Input id="qa-store" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Ex.: Amazon" />
            </div>
            <div>
              <Label htmlFor="qa-offer-price">Preço no link</Label>
              <MoneyInput id="qa-offer-price" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="qa-brand">Marca</Label>
              <Input id="qa-brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="qa-model">Modelo</Label>
              <Input id="qa-model" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          className="flex items-center gap-1 text-[13px] font-medium text-warm-500 hover:text-ink"
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform", more && "rotate-180")} />
          Mais detalhes
        </button>

        {more ? (
          <div className="animate-fade-in space-y-4">
            <div>
              <Label htmlFor="qa-est" hint="por unidade">
                Preço estimado
              </Label>
              <MoneyInput id="qa-est" value={estimate} onChange={(e) => setEstimate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="qa-com">Comentários</Label>
              <Textarea id="qa-com" value={comments} onChange={(e) => setComments(e.target.value)} />
            </div>
          </div>
        ) : null}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

function hostOf(u: string) {
  try {
    return new URL(u.trim()).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function QtyStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex h-11 items-center rounded-xl bg-white ring-1 ring-sand-200">
      <button
        type="button"
        aria-label="Diminuir"
        className="flex h-full w-10 items-center justify-center text-warm-500 hover:text-ink disabled:opacity-30"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        aria-label="Quantidade"
        inputMode="numeric"
        className="tabular w-9 bg-transparent text-center text-[15px] font-medium focus:outline-none"
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isFinite(n) ? Math.min(999, Math.max(1, n)) : 1);
        }}
      />
      <button
        type="button"
        aria-label="Aumentar"
        className="flex h-full w-10 items-center justify-center text-warm-500 hover:text-ink"
        onClick={() => onChange(Math.min(999, value + 1))}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Segmented({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex rounded-xl bg-sand-100 p-1">
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-lg py-2 text-[13px] font-medium transition-all",
            o.value === value ? "bg-white text-ink shadow-soft" : "text-warm-500 hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
