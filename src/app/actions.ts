"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { parseProductHtml, storeFromUrl, type LinkInfo } from "@/lib/link-parser";
import { fetchPublicPage } from "@/lib/safe-fetch";
import type { ActionResult, ProductPriority, ProductStatus } from "@/lib/types";

const statusEnum = z.enum(["nao_iniciado", "em_analise", "aguardando", "comprado", "nao_comprar"]);
const priorityEnum = z.enum(["alta", "media", "baixa"]);
const uuid = z.string().uuid();
const money = z.number().min(0).max(10_000_000).nullable();
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

function fail(e: unknown): ActionResult<never> {
  if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Dados inválidos" };
  const msg = e instanceof Error ? e.message : String(e);
  if (/violates foreign key constraint.*products_category_id_fkey/i.test(msg))
    return { ok: false, error: "Este ambiente ainda tem produtos. Mova ou exclua os produtos antes." };
  if (/duplicate key/i.test(msg)) return { ok: false, error: "Já existe um item com esse nome." };
  return { ok: false, error: msg || "Algo deu errado. Tente de novo." };
}

function refresh() {
  revalidatePath("/", "layout");
}

async function ctx() {
  const c = await getContext();
  if (!c.homeId) throw new Error("Sua conta ainda não tem acesso à casa AP907.");
  return c as typeof c & { homeId: string };
}

// Produtos ---------------------------------------------------------------

const productInput = z.object({
  name: z.string().trim().min(1, "Dê um nome ao produto").max(120),
  category_id: uuid,
  subcategory_id: uuid.nullable().optional(),
  quantity: z.number().int().min(1).max(999).default(1),
  priority: priorityEnum.default("media"),
  status: statusEnum.default("nao_iniciado"),
  estimated_price: money.optional(),
  purchased_price: money.optional(),
  purchased_at: date.optional(),
  comments: optText(2000),
  notes: optText(2000),
});

/** Cria o produto e, se vier, já o primeiro link (com marca/modelo). Comprado já entra com valor e data. */
export async function createProduct(
  input: z.input<typeof productInput>,
  offer?: z.input<typeof offerInput> | null,
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, homeId, userId } = await ctx();
    const v = productInput.parse(input);
    if (v.status !== "comprado") {
      v.purchased_price = null;
      v.purchased_at = null;
    }
    const o = offer ? offerInput.parse(offer) : null;
    const { data, error } = await supabase
      .from("products")
      .insert({ ...v, home_id: homeId, created_by: userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    if (o) {
      try {
        const model_id = await resolveModel(supabase, data.id, o);
        const { error: offerError } = await supabase.from("product_offers").insert({
          product_id: data.id,
          model_id,
          store_name: o.store_name,
          product_url: o.product_url,
          price: o.price ?? null,
          notes: o.notes,
          is_favorite: v.status === "comprado",
        });
        if (offerError) throw new Error(offerError.message);
      } catch (e) {
        await supabase.from("products").delete().eq("id", data.id);
        throw e;
      }
    }
    refresh();
    return { ok: true, data: { id: data.id }, message: "Produto adicionado" };
  } catch (e) {
    return fail(e);
  }
}

export async function updateProduct(
  id: string,
  input: Partial<z.input<typeof productInput>>,
): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    // .partial() ainda aplica os .default(): guarda só os campos que vieram de fato
    const parsed = productInput.partial().parse(input) as Record<string, unknown>;
    const v = Object.fromEntries(Object.entries(parsed).filter(([k]) => k in input)) as Partial<z.output<typeof productInput>>;
    if (v.status && v.status !== "comprado") {
      // mantém o histórico de compra só quando o item está comprado
      if (input.purchased_price === undefined) v.purchased_price = null;
      if (input.purchased_at === undefined) v.purchased_at = null;
    }
    const { error } = await supabase.from("products").update(v).eq("id", uuid.parse(id)).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Alterações salvas" };
  } catch (e) {
    return fail(e);
  }
}

export async function setProductStatus(
  id: string,
  status: ProductStatus,
  purchase?: { price: number | null; date: string | null },
): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const s = statusEnum.parse(status);
    const patch: Record<string, unknown> = { status: s };
    if (s === "comprado") {
      patch.purchased_price = money.parse(purchase?.price ?? null);
      patch.purchased_at = date.parse(purchase?.date ?? null);
    } else {
      patch.purchased_price = null;
      patch.purchased_at = null;
    }
    const { error } = await supabase.from("products").update(patch).eq("id", uuid.parse(id)).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setProductPriority(id: string, priority: ProductPriority): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const { error } = await supabase
      .from("products")
      .update({ priority: priorityEnum.parse(priority) })
      .eq("id", uuid.parse(id))
      .eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Muda prioridade ou status de vários produtos de uma vez. */
export async function bulkUpdateProducts(
  ids: string[],
  change: { priority?: ProductPriority; status?: ProductStatus },
): Promise<ActionResult<{ count: number }>> {
  try {
    const { supabase, homeId } = await ctx();
    const list = z.array(uuid).min(1, "Selecione ao menos um produto").max(500).parse(ids);
    const patch: Record<string, unknown> = {};
    if (change.priority) patch.priority = priorityEnum.parse(change.priority);
    const s = change.status ? statusEnum.parse(change.status) : null;
    if (s) {
      patch.status = s;
      if (s === "comprado") patch.purchased_at = new Date().toLocaleDateString("en-CA", { timeZone: "America/Fortaleza" });
      else {
        patch.purchased_price = null;
        patch.purchased_at = null;
      }
    }
    if (!Object.keys(patch).length) throw new Error("Nada para alterar");
    let q = supabase.from("products").update(patch, { count: "exact" }).in("id", list).eq("home_id", homeId);
    if (s) q = q.neq("status", s);
    const { error, count } = await q;
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, data: { count: count ?? list.length } };
  } catch (e) {
    return fail(e);
  }
}

export async function bulkDeleteProducts(ids: string[]): Promise<ActionResult<{ count: number }>> {
  try {
    const { supabase, homeId } = await ctx();
    const list = z.array(uuid).min(1, "Selecione ao menos um produto").max(500).parse(ids);
    const { error, count } = await supabase.from("products").delete({ count: "exact" }).in("id", list).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, data: { count: count ?? list.length } };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProduct(id: string, opts?: { redirectTo?: string }): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const { error } = await supabase.from("products").delete().eq("id", uuid.parse(id)).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
  } catch (e) {
    return fail(e);
  }
  if (opts?.redirectTo) redirect(opts.redirectTo);
  return { ok: true, message: "Produto excluído" };
}

// Modelos ----------------------------------------------------------------

const modelInput = z
  .object({
    brand: optText(80),
    model: optText(120),
    notes: optText(1000),
  })
  .refine((m) => m.brand || m.model, "Informe a marca ou o modelo");

export async function createModel(productId: string, input: z.input<typeof modelInput>): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await ctx();
    const v = modelInput.parse(input);
    const { data, error } = await supabase
      .from("product_models")
      .insert({ ...v, product_id: uuid.parse(productId) })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, data: { id: data.id }, message: "Modelo adicionado" };
  } catch (e) {
    return fail(e);
  }
}

export async function updateModel(id: string, input: z.input<typeof modelInput>): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const v = modelInput.parse(input);
    const { error } = await supabase.from("product_models").update(v).eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Modelo atualizado" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteModel(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const { error } = await supabase.from("product_models").delete().eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Modelo excluído. Os links ficaram em “Sem modelo”." };
  } catch (e) {
    return fail(e);
  }
}

// Opções de compra -------------------------------------------------------

const offerInput = z.object({
  store_name: z.string().trim().min(1, "Informe a loja").max(80),
  product_url: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => !v || /^https?:\/\//i.test(v), "O link precisa começar com http:// ou https://"),
  price: money.optional(),
  notes: optText(1000),
  model_id: uuid.nullable().optional(),
  new_model: z
    .object({ brand: optText(80), model: optText(120) })
    .nullable()
    .optional(),
});

async function resolveModel(
  supabase: Awaited<ReturnType<typeof createClient>>,
  productId: string,
  v: z.output<typeof offerInput>,
) {
  if (v.new_model && (v.new_model.brand || v.new_model.model)) {
    const { data, error } = await supabase
      .from("product_models")
      .insert({ product_id: productId, brand: v.new_model.brand, model: v.new_model.model })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id as string;
  }
  return v.model_id ?? null;
}

export async function createOffer(productId: string, input: z.input<typeof offerInput>): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const pid = uuid.parse(productId);
    const v = offerInput.parse(input);
    const model_id = await resolveModel(supabase, pid, v);
    const { error } = await supabase.from("product_offers").insert({
      product_id: pid,
      model_id,
      store_name: v.store_name,
      product_url: v.product_url,
      price: v.price ?? null,
      notes: v.notes,
    });
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Opção adicionada" };
  } catch (e) {
    return fail(e);
  }
}

export async function updateOffer(id: string, productId: string, input: z.input<typeof offerInput>): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const v = offerInput.parse(input);
    const model_id = await resolveModel(supabase, uuid.parse(productId), v);
    const { error } = await supabase
      .from("product_offers")
      .update({ model_id, store_name: v.store_name, product_url: v.product_url, price: v.price ?? null, notes: v.notes })
      .eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Opção atualizada" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteOffer(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const { error } = await supabase.from("product_offers").delete().eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Opção excluída" };
  } catch (e) {
    return fail(e);
  }
}

export async function setFavoriteOffer(id: string, value: boolean): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const { error } = await supabase.rpc("set_favorite_offer", { p_offer: uuid.parse(id), p_value: value });
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Lê a página do link e sugere loja, marca, modelo e preço. */
export async function previewLink(url: string): Promise<ActionResult<LinkInfo>> {
  try {
    await ctx();
    const parsed = z.string().trim().url("Link inválido").parse(url);
    if (!/^https?:\/\//i.test(parsed)) return { ok: false, error: "Link inválido" };
    try {
      const page = await fetchPublicPage(parsed);
      const info = parseProductHtml(page.html, page.finalUrl);
      return { ok: true, data: { ...info, url: parsed, store: storeFromUrl(page.finalUrl) ?? info.store } };
    } catch {
      return {
        ok: true,
        data: { url: parsed, store: storeFromUrl(parsed), title: null, brand: null, model: null, price: null },
        message: "A loja não deixou ler a página. Preencha marca, modelo e preço.",
      };
    }
  } catch (e) {
    return fail(e);
  }
}

// Ambientes e subcategorias ---------------------------------------------

const categoryInput = z.object({
  name: z.string().trim().min(1, "Dê um nome ao ambiente").max(60),
  icon: z.string().trim().max(40).default("package"),
  in_scope: z.boolean().default(true),
});

export async function createCategory(input: z.input<typeof categoryInput>): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const v = categoryInput.parse(input);
    const { data: last } = await supabase
      .from("categories")
      .select("sort_order")
      .eq("home_id", homeId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase
      .from("categories")
      .insert({ ...v, home_id: homeId, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Ambiente criado" };
  } catch (e) {
    return fail(e);
  }
}

export async function updateCategory(id: string, input: Partial<z.input<typeof categoryInput>>): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const v = categoryInput.partial().parse(input);
    const { error } = await supabase.from("categories").update(v).eq("id", uuid.parse(id)).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Ambiente atualizado" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const { supabase, homeId } = await ctx();
    const { count } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", uuid.parse(id));
    if (count && count > 0)
      return { ok: false, error: `Este ambiente tem ${count} produto(s). Mova ou exclua os produtos antes.` };
    const { error } = await supabase.from("categories").delete().eq("id", id).eq("home_id", homeId);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Ambiente excluído" };
  } catch (e) {
    return fail(e);
  }
}

export async function createSubcategory(categoryId: string, name: string): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const n = z.string().trim().min(1, "Dê um nome à subcategoria").max(60).parse(name);
    const { error } = await supabase
      .from("subcategories")
      .insert({ category_id: uuid.parse(categoryId), name: n, sort_order: 99 });
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Subcategoria criada" };
  } catch (e) {
    return fail(e);
  }
}

export async function renameSubcategory(id: string, name: string): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const n = z.string().trim().min(1).max(60).parse(name);
    const { error } = await supabase.from("subcategories").update({ name: n }).eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Subcategoria renomeada" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSubcategory(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await ctx();
    const { error } = await supabase.from("subcategories").delete().eq("id", uuid.parse(id));
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, message: "Subcategoria excluída. Os produtos ficaram sem subcategoria." };
  } catch (e) {
    return fail(e);
  }
}

// Sessão -----------------------------------------------------------------

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
