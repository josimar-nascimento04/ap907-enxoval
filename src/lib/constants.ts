import type { ProductPriority, ProductStatus } from "./types";

export const STATUSES: ProductStatus[] = ["nao_iniciado", "em_analise", "aguardando", "comprado", "nao_comprar"];

export const STATUS_META: Record<
  ProductStatus,
  { label: string; hint: string; dot: string; chip: string; color: string }
> = {
  nao_iniciado: {
    label: "Não iniciado",
    hint: "Ainda não comecei a pesquisar",
    dot: "bg-[#b5a29b]",
    chip: "bg-[#f4ece8] text-[#6b5550] ring-[#e4d4cd]",
    color: "#c9b8b1",
  },
  em_analise: {
    label: "Em análise",
    hint: "Avaliando opções e preços",
    dot: "bg-[#d39a3a]",
    chip: "bg-[#fcf0d9] text-[#8a5a12] ring-[#f0d7a6]",
    color: "#d39a3a",
  },
  aguardando: {
    label: "Aguardando",
    hint: "Esperando promoção ou melhor momento",
    dot: "bg-[#5f87a6]",
    chip: "bg-[#e7f0f7] text-[#30597a] ring-[#c6dae9]",
    color: "#5f87a6",
  },
  comprado: {
    label: "Comprado",
    hint: "Já adquiri",
    dot: "bg-[#5b9465]",
    chip: "bg-[#e4f2e5] text-[#2d6838] ring-[#bfdfc3]",
    color: "#5b9465",
  },
  nao_comprar: {
    label: "Não comprar",
    hint: "Decidi que não preciso",
    dot: "bg-[#a8a29e]",
    chip: "bg-stone-100 text-stone-500 ring-stone-200 line-through",
    color: "#a8a29e",
  },
};

export const PRIORITIES: ProductPriority[] = ["alta", "media", "baixa"];

export const PRIORITY_META: Record<
  ProductPriority,
  { label: string; hint: string; rank: number; className: string; chip: string; bar: string }
> = {
  alta: {
    label: "Alta",
    hint: "Preciso logo",
    rank: 0,
    className: "text-rose-600",
    chip: "bg-rose-50 text-rose-700 ring-rose-200",
    bar: "bg-rose-500",
  },
  media: {
    label: "Média",
    hint: "Pode esperar um pouco",
    rank: 1,
    className: "text-[#9a6a1c]",
    chip: "bg-gold-soft text-[#86591a] ring-[#ecd3a8]",
    bar: "bg-gold",
  },
  baixa: {
    label: "Baixa",
    hint: "Fica para depois",
    rank: 2,
    className: "text-warm-500",
    chip: "bg-[#eef1f4] text-[#536271] ring-[#d6dde4]",
    bar: "bg-[#94a3b3]",
  },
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
