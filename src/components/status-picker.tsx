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
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(todayISO());
  const [pending, start] = useTransition();
  const [prevStatus, setPrevStatus] = useState(status);

  if (status !== prevStatus) {
    setPrevStatus(status);
    setCurrent(status);
  }

  function openPicker(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setStep("pick");
    setOpen(true);
  }

  function commit(next: ProductStatus, purchase?: { price: number | null; date: string | null }) {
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
    if (next === "comprado") {
      const p = purchasedPrice ?? suggestedPrice;
      setPrice(p != null ? p.toFixed(2).replace(".", ",") : "");
      setDate(purchasedAt ?? todayISO());
      setStep("purchase");
      return;
    }
    if (next === current) return setOpen(false);
    commit(next);
  }

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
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
          <ul className="space-y-1.5 pb-3 pt-1">
            {STATUSES.map((s) => (
              <li key={s}>
                <button
                  onClick={() => choose(s)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-sand-50",
                    s === current && "bg-white ring-1 ring-sand-200",
                  )}
                >
                  <span className={cn("h-2.5 w-2.5 rounded-full", STATUS_META[s].dot)} />
                  <span className="flex-1">
                    <span className="block text-[15px] font-medium text-ink">{STATUS_META[s].label}</span>
                    <span className="block text-[12.5px] text-warm-500">{STATUS_META[s].hint}</span>
                  </span>
                  {s === current ? <Check className="h-4 w-4 text-ink" /> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <form
            className="space-y-4 pb-3 pt-1"
            onSubmit={(e) => {
              e.preventDefault();
              commit("comprado", { price: parseMoney(price), date: date || null });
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
              <Button type="button" variant="secondary" className="flex-1" onClick={() => setStep("pick")}>
                Voltar
              </Button>
              <Button type="submit" className="flex-1">
                Marcar como comprado
              </Button>
            </div>
          </form>
        )}
      </Sheet>
    </>
  );
}
