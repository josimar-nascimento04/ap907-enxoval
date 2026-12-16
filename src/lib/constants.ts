import type { ProductPriority, ProductStatus } from "./types";

export const STATUSES: ProductStatus[] = ["nao_iniciado", "em_analise", "aguardando", "comprado", "nao_comprar"];

export const STATUS_META: Record<
  ProductStatus,
  { label: string; hint: string; dot: string; chip: string; color: string }
> = {
  nao_iniciado: {
    label: "Não iniciado",
    hint: "Ainda não comecei a pesquisar",
    dot: "bg-stone-300",
    chip: "bg-stone-100 text-stone-600 ring-stone-200",
    color: "#cfc8bf",
  },
  em_analise: {
    label: "Em análise",
    hint: "Avaliando opções e preços",
    dot: "bg-[#c9a66b]",
    chip: "bg-[#f6eedf] text-[#8a6a33] ring-[#ead9b8]",
    color: "#c9a66b",
  },
  aguardando: {
    label: "Aguardando",
    hint: "Esperando promoção ou melhor momento",
    dot: "bg-[#8fa3b0]",
    chip: "bg-[#eaf0f3] text-[#4f6776] ring-[#d3dee5]",
    color: "#8fa3b0",
  },
  comprado: {
    label: "Comprado",
    hint: "Já adquiri",
    dot: "bg-[#8da38a]",
    chip: "bg-[#ebf1e9] text-[#4c6849] ring-[#d2e0cf]",
    color: "#8da38a",
  },
  nao_comprar: {
    label: "Não comprar",
    hint: "Decidi que não preciso",
    dot: "bg-stone-400",
    chip: "bg-stone-50 text-stone-400 ring-stone-200 line-through",
    color: "#a8a29e",
  },
};

export const PRIORITIES: ProductPriority[] = ["alta", "media", "baixa"];

export const PRIORITY_META: Record<ProductPriority, { label: string; rank: number; className: string }> = {
  alta: { label: "Alta", rank: 0, className: "text-[#2a2927]" },
  media: { label: "Média", rank: 1, className: "text-[#8c847b]" },
  baixa: { label: "Baixa", rank: 2, className: "text-[#b3aca3]" },
};

export const CATEGORY_ICONS = [
  "sofa",
  "cooking-pot",
  "bath",
  "bed-double",
  "bed-single",
  "lamp",
  "washing-machine",
  "armchair",
  "utensils",
  "package",
] as const;
