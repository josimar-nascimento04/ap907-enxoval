"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  renameSubcategory,
  updateCategory,
} from "@/app/actions";
import type { CategoryStats } from "@/lib/metrics";
import type { CategoryWithSubs, Subcategory } from "@/lib/types";
import { CATEGORY_ICONS } from "@/lib/constants";
import { money, percent } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/confirm";
import { Input, Label } from "@/components/ui/field";
import { ProgressBar } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/sheet";
import { CategoryIcon } from "@/components/category-icon";

export function CategoriesView({ categories, stats }: { categories: CategoryWithSubs[]; stats: Record<string, CategoryStats> }) {
  const [editing, setEditing] = useState<{ open: boolean; id?: string }>({ open: false });
  const editingCategory = categories.find((c) => c.id === editing.id);

  return (
    <div>
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-warm-500">Organização</p>
          <h1 className="mt-1 font-display text-[32px] leading-tight tracking-tight md:text-[40px]">Ambientes</h1>
        </div>
        <Button variant="secondary" onClick={() => setEditing({ open: true })}>
          <Plus className="h-4 w-4" /> Ambiente
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {categories.map((c) => {
          const s = stats[c.id];
          return (
            <article key={c.id} className={cn("rounded-[20px] bg-white p-4 shadow-soft ring-1 ring-sand-100 sm:p-5", !c.in_scope && "opacity-75")}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush text-rose-600 ring-1 ring-inset ring-rose-100">
                  <CategoryIcon name={c.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="min-w-0 truncate text-[17px] font-bold text-ink">{c.name}</h2>
                    {!c.in_scope ? (
                      <span className="shrink-0 rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-warm-600">fora do escopo</span>
                    ) : null}
                  </div>
                  <p className="tabular text-[13px] text-warm-500">
                    {s?.purchased ?? 0} de {s?.total ?? 0} comprados · {percent(s?.completion ?? 0)}
                  </p>
                </div>
                <button
                  onClick={() => setEditing({ open: true, id: c.id })}
                  className="rounded-xl p-2 text-warm-400 hover:bg-sand-100 hover:text-ink"
                  aria-label={`Editar ${c.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
              <ProgressBar value={s?.completion ?? 0} className="mt-4" />
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Metric label="Itens" value={String(s?.total ?? 0)} />
                <Metric label="Estimado" value={money(s?.estimated ?? 0, { compact: true })} />
                <Metric label="Investido" value={money(s?.invested ?? 0, { compact: true })} />
              </dl>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {c.subcategories.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/lista?ambiente=${c.id}&sub=${sub.id}`}
                    className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-rose-700 ring-1 ring-rose-100 transition-colors hover:bg-rose-50"
                  >
                    {sub.name}
                  </Link>
                ))}
              </div>
              <Link
                href={`/lista?ambiente=${c.id}`}
                className="mt-4 flex items-center justify-between rounded-xl bg-rose-50 px-3.5 py-2.5 text-[13.5px] font-semibold text-rose-700 transition-colors hover:bg-rose-100"
              >
                Ver itens
                <ChevronRight className="h-4 w-4 text-rose-400" />
              </Link>
            </article>
          );
        })}
      </div>

      <CategorySheet open={editing.open} category={editingCategory} onClose={() => setEditing({ open: false })} productCount={editingCategory ? stats[editingCategory.id]?.total ?? 0 : 0} />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-paper px-2 py-2">
      <dt className="text-[11px] text-warm-500">{label}</dt>
      <dd className="tabular mt-0.5 text-[15px] font-semibold">{value}</dd>
    </div>
  );
}

type CategorySheetProps = { open: boolean; category?: CategoryWithSubs; onClose: () => void; productCount: number };

function CategorySheet(props: CategorySheetProps) {
  if (!props.open) return null;
  return <CategorySheetInner key={props.category?.id ?? "new"} {...props} />;
}

function CategorySheetInner({ open, category, onClose, productCount }: CategorySheetProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "package");
  const [inScope, setInScope] = useState(category?.in_scope ?? true);
  const [newSub, setNewSub] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    start(async () => {
      const input = { name, icon, in_scope: inScope };
      const res = category ? await updateCategory(category.id, input) : await createCategory(input);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Salvo");
      onClose();
    });
  }

  function addSub() {
    if (!category || !newSub.trim()) return;
    start(async () => {
      const res = await createSubcategory(category.id, newSub);
      if (!res.ok) return void toast.error(res.error);
      setNewSub("");
      toast.success("Subcategoria criada");
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={category ? "Editar ambiente" : "Novo ambiente"}
      footer={
        <div className="flex gap-2">
          {category ? (
            <Button variant="danger" onClick={() => setConfirm(true)} aria-label="Excluir ambiente">
              <Trash2 className="h-4 w-4" />
            </Button>
          ) : null}
          <Button className="flex-1" onClick={save} loading={pending} disabled={!name.trim()}>
            Salvar
          </Button>
        </div>
      }
    >
      <div className="space-y-5 pt-2">
        <div>
          <Label htmlFor="c-name">Nome</Label>
          <Input id="c-name" data-autofocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Quarto de solteiro" />
        </div>
        <div>
          <Label>Ícone</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ICONS.map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIcon(i)}
                aria-label={i}
                aria-pressed={icon === i}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl ring-1 transition-colors",
                  icon === i ? "bg-romance text-white ring-rose-600 shadow-glow" : "bg-white text-warm-600 ring-sand-200 hover:bg-sand-50",
                )}
              >
                <CategoryIcon name={i} className="h-5 w-5" />
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-white p-3.5 ring-1 ring-sand-200">
          <span>
            <span className="block text-[14.5px] font-medium">Faz parte do escopo atual</span>
            <span className="block text-[12.5px] text-warm-500">Desligado, os itens não entram nos indicadores do início.</span>
          </span>
          <input type="checkbox" checked={inScope} onChange={(e) => setInScope(e.target.checked)} className="peer sr-only" />
          <span className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-sand-200 transition-colors peer-checked:bg-rose-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
        </label>

        {category ? (
          <div>
            <Label>Subcategorias</Label>
            <ul className="space-y-1.5">
              {category.subcategories.map((s) => (
                <SubRow key={s.id} sub={s} />
              ))}
            </ul>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addSub();
              }}
            >
              <Input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Nova subcategoria" />
              <Button type="submit" variant="secondary" disabled={!newSub.trim() || pending} aria-label="Adicionar subcategoria">
                <Plus className="h-4 w-4" />
              </Button>
            </form>
          </div>
        ) : null}
      </div>
      {category ? (
        <ConfirmSheet
          open={confirm}
          onClose={() => setConfirm(false)}
          title={`Excluir ${category.name}?`}
          description={
            productCount
              ? `Este ambiente tem ${productCount} produto(s). Mova ou exclua os produtos antes de excluir o ambiente.`
              : "O ambiente e as subcategorias dele serão apagados."
          }
          onConfirm={async () => {
            const res = await deleteCategory(category.id);
            setConfirm(false);
            if (!res.ok) return void toast.error(res.error);
            toast.success("Ambiente excluído");
            onClose();
          }}
        />
      ) : null}
    </Sheet>
  );
}

function SubRow({ sub }: { sub: Subcategory }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(sub.name);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  return (
    <li className="flex items-center gap-1 rounded-xl bg-white py-1 pl-3.5 pr-1 ring-1 ring-sand-100">
      {editing ? (
        <form
          className="flex flex-1 items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await renameSubcategory(sub.id, name);
              if (!res.ok) return void toast.error(res.error);
              setEditing(false);
            });
          }}
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-9 flex-1 bg-transparent text-[14px] focus:outline-none" />
          <button type="submit" disabled={pending} className="rounded-lg p-2 text-ink hover:bg-sand-100" aria-label="Salvar nome">
            <Check className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => { setName(sub.name); setEditing(false); }} className="rounded-lg p-2 text-warm-400 hover:bg-sand-100" aria-label="Cancelar">
            <X className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <>
          <span className="flex-1 py-2 text-[14px]">{sub.name}</span>
          <button onClick={() => setEditing(true)} className="rounded-lg p-2 text-warm-400 hover:bg-sand-100 hover:text-ink" aria-label={`Renomear ${sub.name}`}>
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setConfirm(true)} className="rounded-lg p-2 text-warm-400 hover:bg-sand-100 hover:text-ink" aria-label={`Excluir ${sub.name}`}>
            <Trash2 className="h-4 w-4" />
          </button>
        </>
      )}
      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Excluir “${sub.name}”?`}
        description="Os produtos desta subcategoria continuam no ambiente, sem subcategoria."
        onConfirm={async () => {
          const res = await deleteSubcategory(sub.id);
          setConfirm(false);
          if (!res.ok) toast.error(res.error);
          else toast.success("Subcategoria excluída");
        }}
      />
    </li>
  );
}
