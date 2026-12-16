"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ChevronRight, CheckSquare, ExternalLink, Flag, Trash2, CircleDot } from "lucide-react";
import { toast } from "sonner";
import { deleteProduct, setProductPriority, setProductStatus } from "@/app/actions";
import { PRIORITY_META, STATUS_META } from "@/lib/constants";
import type { ProductOverview, ProductPriority, ProductStatus } from "@/lib/types";
import { lineEstimate } from "@/lib/metrics";
import { cn } from "@/lib/cn";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PriorityBadge, PriorityOptions } from "@/components/priority-picker";
import { PurchaseForm, StatusOptions, type Purchase } from "@/components/status-picker";
import { StatusBadge } from "@/components/status-badge";

/** Toque longo (ou clique com o botão direito): chama onLongPress e cancela o clique seguinte. */
export function useLongPress(onLongPress: () => void, ms = 450) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const firedAt = useRef(0);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      clear();
      timer.current = setTimeout(() => {
        fired.current = true;
        firedAt.current = Date.now();
        if ("vibrate" in navigator) navigator.vibrate?.(12);
        onLongPress();
      }, ms);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!start.current) return;
      if (Math.abs(e.clientX - start.current.x) > 8 || Math.abs(e.clientY - start.current.y) > 8) clear();
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      clear();
      // No celular o navegador também dispara contextmenu ao segurar; não abre duas vezes.
      if (Date.now() - firedAt.current > 1500) onLongPress();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (fired.current) {
        e.preventDefault();
        e.stopPropagation();
        fired.current = false;
      }
    },
  };
}

type Step = "menu" | "priority" | "status" | "purchase" | "delete";

/** Menu rápido de um produto, aberto pelo toque longo no card. */
export function ItemMenu({ product, onClose, onSelectMany }: { product: ProductOverview | null; onClose: () => void; onSelectMany: (id: string) => void }) {
  if (!product) return null;
  return <ItemMenuInner key={product.id} p={product} onClose={onClose} onSelectMany={onSelectMany} />;
}

function ItemMenuInner({ p, onClose, onSelectMany }: { p: ProductOverview; onClose: () => void; onSelectMany: (id: string) => void }) {
  const [step, setStep] = useState<Step>("menu");
  const [pending, start] = useTransition();
  const est = lineEstimate(p);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    start(async () => {
      const res = await action();
      if (!res.ok) return void toast.error((res as { error: string }).error);
      toast.success(success);
      onClose();
    });
  }

  const titles: Record<Step, string> = {
    menu: p.name,
    priority: "Prioridade",
    status: "Status da compra",
    purchase: "Registrar compra",
    delete: "Excluir produto?",
  };

  return (
    <Sheet open onClose={onClose} title={titles[step]} description={step === "menu" ? [p.category_name, p.subcategory_name].filter(Boolean).join(" · ") : p.name} size="sm">
      {step === "menu" ? (
        <div className="pb-3 pt-1">
          <div className="mb-3 flex gap-1.5">
            <StatusBadge status={p.status} />
            <PriorityBadge priority={p.priority} />
          </div>
          <ul className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-sand-100">
            <MenuRow icon={<Flag className="h-[18px] w-[18px]" />} label="Mudar prioridade" onClick={() => setStep("priority")} />
            <MenuRow icon={<CircleDot className="h-[18px] w-[18px]" />} label="Mudar status" onClick={() => setStep("status")} />
            <MenuRow icon={<CheckSquare className="h-[18px] w-[18px]" />} label="Selecionar vários" onClick={() => onSelectMany(p.id)} />
            <li className="border-b border-sand-100">
              <Link href={`/produto/${p.id}`} onClick={onClose} className="flex items-center gap-3 px-4 py-3.5 text-[15px] font-semibold text-ink hover:bg-rose-50">
                <span className="text-rose-500">
                  <ExternalLink className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1">Abrir produto</span>
                <ChevronRight className="h-4 w-4 text-warm-400" />
              </Link>
            </li>
            <MenuRow icon={<Trash2 className="h-[18px] w-[18px]" />} label="Excluir" danger onClick={() => setStep("delete")} />
          </ul>
        </div>
      ) : step === "priority" ? (
        <PriorityOptions
          current={p.priority}
          onPick={(x: ProductPriority) =>
            x === p.priority ? onClose() : run(() => setProductPriority(p.id, x), `${p.name}: prioridade ${PRIORITY_META[x].label.toLowerCase()}`)
          }
        />
      ) : step === "status" ? (
        <StatusOptions
          current={p.status}
          onPick={(s: ProductStatus) => {
            if (s === "comprado") return setStep("purchase");
            if (s === p.status) return onClose();
            run(() => setProductStatus(p.id, s), `${p.name}: ${STATUS_META[s].label.toLowerCase()}`);
          }}
        />
      ) : step === "purchase" ? (
        <PurchaseForm
          suggestedPrice={est}
          initialPrice={p.purchased_price ?? est}
          initialDate={p.purchased_at}
          pending={pending}
          onBack={() => setStep("status")}
          onSubmit={(x: Purchase) => run(() => setProductStatus(p.id, "comprado", x), `${p.name}: comprado`)}
        />
      ) : (
        <div className="pb-3 pt-1">
          <p className="text-[14px] text-warm-600">“{p.name}” e as opções de compra dele serão apagados. Não dá para desfazer.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setStep("menu")} disabled={pending}>
              Voltar
            </Button>
            <Button variant="danger" className="flex-1" loading={pending} onClick={() => run(() => deleteProduct(p.id), "Produto excluído")}>
              Excluir
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function MenuRow({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <li className="border-b border-sand-100 last:border-0">
      <button
        type="button"
        onClick={onClick}
        className={cn("flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-semibold hover:bg-rose-50", danger ? "text-[#c0392b]" : "text-ink")}
      >
        <span className={danger ? "text-[#c0392b]" : "text-rose-500"}>{icon}</span>
        <span className="flex-1">{label}</span>
        {!danger ? <ChevronRight className="h-4 w-4 text-warm-400" /> : null}
      </button>
    </li>
  );
}
