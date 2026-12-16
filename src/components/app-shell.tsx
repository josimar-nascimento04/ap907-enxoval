"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Heart, LayoutGrid, Link2, ListChecks, LogOut, Plus, Shapes, ShoppingBag } from "lucide-react";
import { signOut } from "@/app/actions";
import type { CategoryWithSubs } from "@/lib/types";
import { cn } from "@/lib/cn";
import { QuickAddSheet } from "./quick-add";

type NavItem = { href: string; label: string; icon: typeof Plus; key: string };

const NAV: NavItem[] = [
  { key: "inicio", href: "/", label: "Início", icon: LayoutGrid },
  { key: "lista", href: "/lista", label: "Lista", icon: ListChecks },
  { key: "links", href: "/links", label: "Links", icon: Link2 },
  { key: "ambientes", href: "/categorias", label: "Ambientes", icon: Shapes },
  { key: "compras", href: "/lista?compra=comprados", label: "Compras", icon: ShoppingBag },
];

const QuickAddCtx = createContext<(categoryId?: string | null) => void>(() => {});
export const useQuickAdd = () => useContext(QuickAddCtx);

export function BrandMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-[14px]",
        light ? "bg-white text-rose-500 shadow-soft" : "bg-romance text-white shadow-glow",
        className,
      )}
    >
      <Heart className={cn("h-[18px] w-[18px]", light ? "fill-rose-500" : "fill-white")} strokeWidth={0} />
    </span>
  );
}

export function AppShell({ children, categories }: { children: ReactNode; categories: CategoryWithSubs[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [defaultCat, setDefaultCat] = useState<string | null>(null);

  const openQuickAdd = useCallback(
    (categoryId?: string | null) => {
      setDefaultCat(categoryId ?? (pathname === "/lista" ? params.get("ambiente") : null));
      setOpen(true);
    },
    [pathname, params],
  );

  const bought = pathname === "/lista" && params.get("compra") === "comprados";
  const isActive = (key: string) => {
    switch (key) {
      case "inicio":
        return pathname === "/" || pathname.startsWith("/investimento");
      case "lista":
        return (pathname === "/lista" && !bought) || pathname.startsWith("/produto");
      case "ambientes":
        return pathname.startsWith("/categorias");
      case "links":
        return pathname.startsWith("/links");
      case "compras":
        return bought;
    }
    return false;
  };

  return (
    <QuickAddCtx.Provider value={openQuickAdd}>
      {/* Cabeçalho (celular) */}
      <header className="sticky top-0 z-40 bg-hero pt-[env(safe-area-inset-top)] text-white shadow-lift md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark light className="h-9 w-9 rounded-xl" />
            <span className="leading-none">
              <span className="block font-display text-[19px] tracking-tight text-white">AP907</span>
              <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.16em] text-rose-100">Meu enxoval</span>
            </span>
          </Link>
          <form action={signOut}>
            <button className="flex h-10 w-10 items-center justify-center rounded-xl text-white/85 transition-colors hover:bg-white/15 hover:text-white" aria-label="Sair">
              <LogOut className="h-5 w-5" strokeWidth={1.7} />
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto flex min-h-dvh max-w-6xl">
        {/* Barra lateral (desktop) */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col px-4 py-8 md:flex">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2">
            <BrandMark />
            <span>
              <span className="block font-display text-[26px] leading-none tracking-tight">AP907</span>
              <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-600">Meu enxoval</span>
            </span>
          </Link>
          <button
            onClick={() => openQuickAdd()}
            className="mb-6 flex items-center justify-center gap-2 rounded-2xl bg-romance py-3 text-sm font-semibold text-white shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} /> Novo produto
          </button>
          <nav className="space-y-1">
            {NAV.map(({ key, href, label, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors",
                  isActive(key) ? "bg-white text-rose-700 shadow-soft ring-1 ring-rose-100" : "text-warm-500 hover:bg-white/60 hover:text-ink",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto px-3">
            <form action={signOut}>
              <button className="flex items-center gap-2 text-[13px] font-medium text-warm-500 hover:text-rose-700">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </form>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-36 pt-5 sm:px-6 md:px-10 md:pb-16 md:pt-10">{children}</main>
      </div>

      {/* Menu inferior (celular): Início, Lista, +, Links, Ambientes. Compras fica no filtro da Lista. */}
      <nav className="fixed inset-x-0 bottom-0 z-40 md:hidden" aria-label="Navegação">
        <div className="relative border-t border-sand-100 bg-white/95 pb-safe shadow-[0_-6px_20px_-12px_rgb(28_22_34/0.2)] backdrop-blur-xl">
          <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
            {NAV.slice(0, 2).map((n) => (
              <TabLink key={n.key} item={n} active={isActive(n.key)} />
            ))}
            <div className="flex h-full items-center justify-center">
              <button
                onClick={() => openQuickAdd()}
                aria-label="Novo produto"
                className="flex h-[52px] w-[52px] -translate-y-3 items-center justify-center rounded-full bg-romance text-white shadow-glow ring-[5px] ring-white transition-transform active:scale-90"
              >
                <Plus className="h-6 w-6" strokeWidth={2.4} />
              </button>
            </div>
            {NAV.slice(2, 4).map((n) => (
              <TabLink key={n.key} item={n} active={isActive(n.key)} />
            ))}
          </div>
        </div>
      </nav>

      <QuickAddSheet open={open} onClose={() => setOpen(false)} categories={categories} defaultCategoryId={defaultCat} />
    </QuickAddCtx.Provider>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
        active ? "text-rose-600" : "text-warm-400",
      )}
    >
      <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-rose-50")}>
        <Icon className="h-[21px] w-[21px]" strokeWidth={active ? 2.1 : 1.7} />
      </span>
      {item.label}
    </Link>
  );
}
