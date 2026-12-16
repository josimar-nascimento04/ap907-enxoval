import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { ListView } from "./list-view";

export const metadata: Metadata = { title: "Lista" };

export default async function ListPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return <ListView products={products} categories={categories} />;
}
