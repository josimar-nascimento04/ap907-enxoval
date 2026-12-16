export type ProductStatus = "nao_iniciado" | "em_analise" | "aguardando" | "comprado" | "nao_comprar";
export type ProductPriority = "alta" | "media" | "baixa";

export type Category = {
  id: string;
  home_id: string;
  name: string;
  icon: string;
  sort_order: number;
  in_scope: boolean;
  created_at: string;
};

export type Subcategory = {
  id: string;
  category_id: string;
  name: string;
  sort_order: number;
};

export type CategoryWithSubs = Category & { subcategories: Subcategory[] };

export type Product = {
  id: string;
  home_id: string;
  category_id: string;
  subcategory_id: string | null;
  name: string;
  quantity: number;
  priority: ProductPriority;
  status: ProductStatus;
  estimated_price: number | null;
  purchased_price: number | null;
  purchased_at: string | null;
  comments: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

/** Linha da view product_overview */
export type ProductOverview = Product & {
  category_name: string;
  in_scope: boolean;
  subcategory_name: string | null;
  favorite_price: number | null;
  favorite_store: string | null;
  min_price: number | null;
  offer_count: number;
  ref_unit_price: number | null;
};

export type ProductModel = {
  id: string;
  product_id: string;
  brand: string | null;
  model: string | null;
  notes: string | null;
  created_at: string;
};

export type ProductOffer = {
  id: string;
  product_id: string;
  model_id: string | null;
  store_name: string;
  product_url: string | null;
  price: number | null;
  notes: string | null;
  is_favorite: boolean;
  created_at: string;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };
