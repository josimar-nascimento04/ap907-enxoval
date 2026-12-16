import type { Metadata } from "next";
import { getAllOffers, getCategories, getProducts } from "@/lib/data";
import { LinksView } from "./links-view";

export const metadata: Metadata = { title: "Links" };

export default async function LinksPage() {
  const [products, categories, { offers, models }] = await Promise.all([getProducts(), getCategories(), getAllOffers()]);
  return <LinksView products={products} categories={categories} offers={offers} models={models} />;
}
