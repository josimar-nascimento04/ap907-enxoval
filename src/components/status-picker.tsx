"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { setProductStatus } from "@/app/actions";
import { STATUSES, STATUS_META } from "@/lib/constants";
import type { ProductStatus } from "@/lib/types";
import { money, parseMoney, todayISO } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Sheet } from "./ui/sheet";
import { Button } from "./ui/button";
import { Input, Label, MoneyInput } from "./ui/field";
import { StatusBadge } from "./status-badge";

export type Purchase = { price: number | null; date: string | null };

export function StatusOptions({ current, onPick, compact }: { current: ProductStatus | null; onPick: (s: ProductStatus) => void; compact?: boolean }) {
  return (
    <ul className={cn("space-y-1.5", !compact && "pb-3 pt-1")}>
      {STATUSES.map((s) => (
        <li key={s}>
          <button
            type="button"
            onClick={() => onPick(s)}
            aria-pressed={s === current}
            className={cn(
              "flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left ring-1 transition-colors",
              s === current ? "bg-white shadow-soft ring-rose-200" : "ring-transparent hover:bg-rose-50",
            )}
          >
            <span className={cn("h-3 w-3 shrink-0 rounded-full", STATUS_META[s].dot)} />
            <span className="flex-1">
              <span className="block text-[15px] font-semibold text-ink">{STATUS_META[s].label}</span>
              <span className="block text-[12.5px] text-warm-500">{STATUS_META[s].hint}</span>
            </span>
            {s === current ? <Check className="h-4 w-4 text-rose-600" /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PurchaseForm({
  suggestedPrice,
  initialPrice,
  initialDate,
  onBack,
  onSubmit,
  pending,
}: {
  suggestedPrice: number | null;
  initialPrice: number | null;
  initialDate: string | null;
  onBack: () => void;
  onSubmit: (p: Purchase) => void;
  pending?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice != null ? initialPrice.toFixed(2).replace(".", ",") : "");
  const [date, setDate] = useState(initialDate ?? todayISO());
  return (
    <form
      className="space-y-4 pb-3 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ price: parseMoney(price), date: date || null });
      }}
    >
      <div>
        <Label htmlFor="paid" hint={suggestedPrice != null ? `Estimado ${money(suggestedPrice)}` : undefined}>
          Valor pago (total)
        </Label>
        <MoneyInput id="paid" value={price} onChange={(e) => setPrice(e.target.value)} data-autofocus />
      </div>
      <div>
        <Label htmlFor="paid-at">Data da compra</Label>
        <Input id="paid-at" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="secondary" className="flex-1" onClick={onBack}>
          Voltar
        </Button>
        <Button type="submit" className="flex-1" loading={pending}>
          Marcar como comprado
        </Button>
      </div>
    </form>
  );
}

type Props = {
  productId: string;
  productName: string;
  status: ProductStatus;
  suggestedPrice: number | null;
  purchasedPrice?: number | null;
  purchasedAt?: string | null;
  className?: string;
  size?: "sm" | "md";
};

/** Selo de status que abre um seletor rápido. Ao marcar "Comprado", pede valor pago e data. */
export function StatusPicker({ productId, productName, status, suggestedPrice, purchasedPrice, purchasedAt, className, size = "sm" }: Props) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<ProductStatus>(status);
  const [step, setStep] = useState<"pick" | "purchase">("pick");
  const [pending, start] = useTransition();
  const [prevStatus, setPrevStatus] = useState(status);

  if (status !== prevStatus) {
    setPrevStatus(status);
    setCurrent(status);
  }

  function commit(next: ProductStatus, purchase?: Purchase) {
    const before = current;
    setCurrent(next);
    setOpen(false);
    start(async () => {
      const res = await setProductStatus(productId, next, purchase);
      if (!res.ok) {
        setCurrent(before);
        toast.error(res.error);
      } else {
        toast.success(`${productName}: ${STATUS_META[next].label.toLowerCase()}`);
      }
    });
  }

  function choose(next: ProductStatus) {
    if (next === "comprado") return setStep("purchase");
    if (next === current) return setOpen(false);
    commit(next);
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setStep("pick");
          setOpen(true);
        }}
        className={cn("rounded-full transition-transform active:scale-95", pending && "opacity-60", className)}
        aria-label={`Status: ${STATUS_META[current].label}. Alterar`}
      >
        <StatusBadge status={current} className={size === "md" ? "px-3 py-1.5 text-[13px]" : undefined} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={step === "pick" ? "Status da compra" : "Registrar compra"}
        description={productName}
        size="sm"
      >
        {step === "pick" ? (
          <StatusOptions current={current} onPick={choose} />
        ) : (
          <PurchaseForm
            suggestedPrice={suggestedPrice}
            initialPrice={purchasedPrice ?? suggestedPrice}
            initialDate={purchasedAt ?? null}
            onBack={() => setStep("pick")}
            onSubmit={(p) => commit("comprado", p)}
          />
        )}
      </Sheet>
    </>
  );
}
