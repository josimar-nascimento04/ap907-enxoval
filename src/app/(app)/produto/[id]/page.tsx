import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getProductDetail } from "@/lib/data";
import { ProductDetail } from "./product-detail";

export async function generateMetadata({ params }: PageProps<"/produto/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = /^[0-9a-f-]{36}$/i.test(id) ? await getProductDetail(id) : null;
  return { title: d?.product.name ?? "Produto" };
}

export default async function ProductPage({ params }: PageProps<"/produto/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [detail, categories] = await Promise.all([getProductDetail(id), getCategories()]);
  if (!detail) notFound();
  return <ProductDetail {...detail} categories={categories} />;
}
