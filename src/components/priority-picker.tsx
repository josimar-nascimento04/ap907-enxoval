"use client";

import { useState, useTransition } from "react";
import { Check, ChevronDown, ChevronsUp, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { setProductPriority } from "@/app/actions";
import { PRIORITIES, PRIORITY_META } from "@/lib/constants";
import type { ProductPriority } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Sheet } from "./ui/sheet";

export const PRIORITY_ICON = { alta: ChevronsUp, media: ChevronUp, baixa: ChevronDown } as const;

export function PriorityBadge({ priority, className }: { priority: ProductPriority; className?: string }) {
  const m = PRIORITY_META[priority];
  const Icon = PRIORITY_ICON[priority];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full py-1 pl-1.5 pr-2.5 text-[12px] font-semibold ring-1 ring-inset", m.chip, className)}>
      <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
      {m.label}
    </span>
  );
}

export function PriorityOptions({ current, onPick }: { current: ProductPriority | null; onPick: (p: ProductPriority) => void }) {
  return (
    <ul className="space-y-1.5 pb-3 pt-1">
      {PRIORITIES.map((p) => {
        const Icon = PRIORITY_ICON[p];
        return (
          <li key={p}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-rose-50",
                p === current && "bg-white shadow-soft ring-1 ring-rose-100",
              )}
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl ring-1 ring-inset", PRIORITY_META[p].chip)}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.4} />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold text-ink">{PRIORITY_META[p].label}</span>
                <span className="block text-[12.5px] text-warm-500">{PRIORITY_META[p].hint}</span>
              </span>
              {p === current ? <Check className="h-4 w-4 text-rose-600" /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Selo de prioridade que muda direto, sem abrir o produto. */
export function PriorityPicker({ productId, productName, priority }: { productId: string; productName: string; priority: ProductPriority }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(priority);
  const [prev, setPrev] = useState(priority);
  const [pending, start] = useTransition();
  if (priority !== prev) {
    setPrev(priority);
    setCurrent(priority);
  }

  function pick(next: ProductPriority) {
    setOpen(false);
    if (next === current) return;
    const before = current;
    setCurrent(next);
    start(async () => {
      const res = await setProductPriority(productId, next);
      if (!res.ok) {
        setCurrent(before);
        toast.error(res.error);
      } else toast.success(`${productName}: prioridade ${PRIORITY_META[next].label.toLowerCase()}`);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className={cn("rounded-full transition-transform active:scale-95", pending && "opacity-60")}
        aria-label={`Prioridade: ${PRIORITY_META[current].label}. Alterar`}
      >
        <PriorityBadge priority={current} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Prioridade" description={productName} size="sm">
        <PriorityOptions current={current} onPick={pick} />
      </Sheet>
    </>
  );
}
