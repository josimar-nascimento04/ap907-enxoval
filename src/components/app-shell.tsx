"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { LayoutGrid, ListChecks, LogOut, Plus, Shapes } from "lucide-react";
import { signOut } from "@/app/actions";
import type { CategoryWithSubs } from "@/lib/types";
import { cn } from "@/lib/cn";
import { QuickAddSheet } from "./quick-add";

const NAV = [
  { href: "/", label: "Início", icon: LayoutGrid },
  { href: "/lista", label: "Lista", icon: ListChecks },
  { href: "/categorias", label: "Ambientes", icon: Shapes },
];

const QuickAddCtx = createContext<(categoryId?: string | null) => void>(() => {});
export const useQuickAdd = () => useContext(QuickAddCtx);

export function AppShell({ children, categories, email }: { children: ReactNode; categories: CategoryWithSubs[]; email: string | null }) {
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

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/lista" && pathname.startsWith("/produto")));

  return (
    <QuickAddCtx.Provider value={openQuickAdd}>
      <div className="mx-auto flex min-h-dvh max-w-6xl">
        {/* Barra lateral (desktop) */}
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-sand-100 px-4 py-8 md:flex">
          <Link href="/" className="mb-10 px-3">
            <span className="font-display text-[28px] leading-none tracking-tight">AP907</span>
            <span className="mt-1 block text-[12px] uppercase tracking-[0.14em] text-warm-500">Meu enxoval</span>
          </Link>
          <button
            onClick={() => openQuickAdd()}
            className="mb-6 flex items-center justify-center gap-2 rounded-2xl bg-ink py-3 text-sm font-medium text-paper shadow-soft transition-transform hover:bg-ink-soft active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> Novo produto
          </button>
          <nav className="space-y-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors",
                  isActive(href) ? "bg-white text-ink shadow-soft ring-1 ring-sand-100" : "text-warm-500 hover:bg-sand-50 hover:text-ink",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto px-3">
            {email ? <p className="mb-2 truncate text-[12px] text-warm-400">{email}</p> : null}
            <form action={signOut}>
              <button className="flex items-center gap-2 text-[13px] text-warm-500 hover:text-ink">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </form>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pb-32 pt-5 sm:px-6 md:px-10 md:pb-16 md:pt-10">{children}</main>
      </div>

      {/* Menu inferior (celular) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-100 bg-paper/90 pb-safe backdrop-blur-lg md:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center px-2">
          {NAV.slice(0, 2).map(({ href, label, icon: Icon }) => (
            <TabLink key={href} href={href} label={label} active={isActive(href)} Icon={Icon} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => openQuickAdd()}
              aria-label="Novo produto"
              className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper shadow-lift ring-4 ring-paper transition-transform active:scale-90"
            >
              <Plus className="h-6 w-6" strokeWidth={2} />
            </button>
          </div>
          {NAV.slice(2).map(({ href, label, icon: Icon }) => (
            <TabLink key={href} href={href} label={label} active={isActive(href)} Icon={Icon} />
          ))}
        </div>
      </nav>

      <QuickAddSheet open={open} onClose={() => setOpen(false)} categories={categories} defaultCategoryId={defaultCat} />
    </QuickAddCtx.Provider>
  );
}

function TabLink({ href, label, active, Icon }: { href: string; label: string; active: boolean; Icon: typeof Plus }) {
  return (
    <Link
      href={href}
      className={cn("flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition-colors", active ? "text-ink" : "text-warm-400")}
    >
      <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2 : 1.6} />
      {label}
    </Link>
  );
}
