"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { createProduct } from "@/app/actions";
import { PRIORITIES, PRIORITY_META, STATUSES, STATUS_META } from "@/lib/constants";
import type { CategoryWithSubs, ProductPriority, ProductStatus } from "@/lib/types";
import { parseMoney } from "@/lib/format";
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
    if (!keepCategory) setSubId("");
  }

  function submit(andAnother: boolean) {
    if (!name.trim()) {
      toast.error("Dê um nome ao produto");
      nameRef.current?.focus();
      return;
    }
    start(async () => {
      const res = await createProduct({
        name,
        category_id: categoryId,
        subcategory_id: subId || null,
        quantity: qty,
        priority,
        status,
        estimated_price: parseMoney(estimate),
        comments,
      });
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
      description="Só o nome é obrigatório."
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
          <div className="no-scrollbar -mx-5 -my-1.5 flex gap-2 overflow-x-auto px-5 py-1.5 sm:mx-0 sm:flex-wrap sm:px-0">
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
                  c.id === categoryId ? "bg-romance text-white ring-rose-600 shadow-glow" : "bg-white text-warm-600 ring-sand-200 hover:bg-sand-50",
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
              <Label htmlFor="qa-status">Status</Label>
              <Select id="qa-status" value={status} onChange={(e) => setStatus(e.target.value as ProductStatus)}>
                {STATUSES.filter((s) => s !== "comprado").map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </Select>
            </div>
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
