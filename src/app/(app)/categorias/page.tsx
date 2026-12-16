import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { computeByCategory } from "@/lib/metrics";
import { CategoriesView } from "./categories-view";

export const metadata: Metadata = { title: "Ambientes" };

export default async function CategoriesPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const stats = Object.fromEntries(computeByCategory(products).entries());
  return <CategoriesView categories={categories} stats={stats} />;
}
