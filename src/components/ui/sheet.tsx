"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Painel que sobe de baixo no celular e vira modal centralizado no desktop. */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      // Só foca o campo inicial se a pessoa ainda não começou a usar outro campo
      if (panel.current?.contains(document.activeElement)) return;
      const el = panel.current?.querySelector<HTMLElement>("[data-autofocus]");
      el?.focus();
    }, 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="absolute inset-0 animate-fade-in bg-wine/35 backdrop-blur-[3px]" onClick={onClose} />
      <div
        ref={panel}
        className={cn(
          "relative flex max-h-[92dvh] w-full animate-sheet-up flex-col rounded-t-[28px] bg-paper shadow-lift sm:animate-pop sm:rounded-3xl",
          size === "sm" && "sm:max-w-sm",
          size === "md" && "sm:max-w-lg",
          size === "lg" && "sm:max-w-2xl",
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-rose-200 sm:hidden" />
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-4 sm:px-6 sm:pt-6">
            <div>
              {title ? <h2 className="font-display text-xl tracking-tight text-ink">{title}</h2> : null}
              {description ? <p className="mt-0.5 text-[13px] text-warm-500">{description}</p> : null}
            </div>
            <button
              onClick={onClose}
              className="-mr-1 rounded-full p-1.5 text-warm-400 transition-colors hover:bg-sand-100 hover:text-ink"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 pb-4 sm:px-6">{children}</div>
        {footer ? <div className="border-t border-sand-100 px-5 py-3 pb-safe sm:px-6 sm:py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
