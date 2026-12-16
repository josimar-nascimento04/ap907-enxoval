import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CategoryWithSubs, ProductModel, ProductOffer, ProductOverview } from "@/lib/types";

/** Sessão + casa do usuário. Redireciona para /entrar se não houver login. */
export const getContext = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/entrar");
  const { data: homeId, error } = await supabase.rpc("claim_home");
  if (error) throw new Error(error.message);
  return { supabase, userId: claims.sub as string, email: (claims.email as string) ?? null, homeId: (homeId as string | null) ?? null };
});

export const getHome = cache(async () => {
  const { supabase, homeId } = await getContext();
  if (!homeId) return null;
  const { data } = await supabase.from("homes").select("id, name").eq("id", homeId).single();
  return data as { id: string; name: string } | null;
});

export const getCategories = cache(async (): Promise<CategoryWithSubs[]> => {
  const { supabase, homeId } = await getContext();
  if (!homeId) return [];
  const { data, error } = await supabase
    .from("categories")
    .select("*, subcategories(*)")
    .eq("home_id", homeId)
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    ...c,
    subcategories: [...(c.subcategories ?? [])].sort(
      (a: { sort_order: number; name: string }, b: { sort_order: number; name: string }) =>
        a.sort_order - b.sort_order || a.name.localeCompare(b.name, "pt-BR"),
    ),
  })) as CategoryWithSubs[];
});

export const getProducts = cache(async (): Promise<ProductOverview[]> => {
  const { supabase, homeId } = await getContext();
  if (!homeId) return [];
  const { data, error } = await supabase
    .from("product_overview")
    .select("*")
    .eq("home_id", homeId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalize) as ProductOverview[];
});

export async function getProductDetail(id: string) {
  const { supabase, homeId } = await getContext();
  if (!homeId) return null;
  const [{ data: product }, { data: models }, { data: offers }] = await Promise.all([
    supabase.from("product_overview").select("*").eq("id", id).eq("home_id", homeId).maybeSingle(),
    supabase.from("product_models").select("*").eq("product_id", id).order("created_at"),
    supabase.from("product_offers").select("*").eq("product_id", id).order("created_at"),
  ]);
  if (!product) return null;
  return {
    product: normalize(product) as ProductOverview,
    models: (models ?? []) as ProductModel[],
    offers: ((offers ?? []) as ProductOffer[]).map((o) => ({ ...o, price: o.price == null ? null : Number(o.price) })),
  };
}

function normalize<T extends Record<string, unknown>>(row: T) {
  const num = (v: unknown) => (v == null ? null : Number(v));
  return {
    ...row,
    estimated_price: num(row.estimated_price),
    purchased_price: num(row.purchased_price),
    favorite_price: num(row.favorite_price),
    min_price: num(row.min_price),
    ref_unit_price: num(row.ref_unit_price),
    offer_count: Number(row.offer_count ?? 0),
  };
}

/** Opções de compra (links) de todos os produtos da casa, com o modelo/marca. RLS limita à casa. */
export const getAllOffers = cache(async () => {
  const { supabase, homeId } = await getContext();
  if (!homeId) return { offers: [] as ProductOffer[], models: [] as ProductModel[] };
  const [{ data: offers, error }, { data: models }] = await Promise.all([
    supabase.from("product_offers").select("*").order("created_at"),
    supabase.from("product_models").select("*"),
  ]);
  if (error) throw new Error(error.message);
  return {
    offers: ((offers ?? []) as ProductOffer[]).map((o) => ({ ...o, price: o.price == null ? null : Number(o.price) })),
    models: (models ?? []) as ProductModel[],
  };
});
