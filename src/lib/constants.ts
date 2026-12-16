import type { ProductPriority, ProductStatus } from "./types";

export const STATUSES: ProductStatus[] = ["nao_iniciado", "em_analise", "aguardando", "comprado", "nao_comprar"];

export const STATUS_META: Record<
  ProductStatus,
  { label: string; hint: string; dot: string; chip: string; color: string }
> = {
  nao_iniciado: {
    label: "Não iniciado",
    hint: "Ainda não comecei a pesquisar",
    dot: "bg-[#a59cb0]",
    chip: "bg-[#efecf2] text-[#5a5164] ring-[#ddd7e3]",
    color: "#c4bccd",
  },
  em_analise: {
    label: "Em análise",
    hint: "Avaliando opções e preços",
    dot: "bg-[#f0a43a]",
    chip: "bg-[#fff2dc] text-[#9a5b00] ring-[#ffd99a]",
    color: "#f0a43a",
  },
  aguardando: {
    label: "Aguardando",
    hint: "Esperando promoção ou melhor momento",
    dot: "bg-[#3b82c4]",
    chip: "bg-[#e6f1fb] text-[#1f5f99] ring-[#bcd9f3]",
    color: "#3b82c4",
  },
  comprado: {
    label: "Comprado",
    hint: "Já adquiri",
    dot: "bg-[#22a06b]",
    chip: "bg-[#dcf5e8] text-[#0f6b43] ring-[#a9e3c5]",
    color: "#22a06b",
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
    className: "text-[#9a5b00]",
    chip: "bg-gold-soft text-[#9a5b00] ring-[#ffd99a]",
    bar: "bg-gold",
  },
  baixa: {
    label: "Baixa",
    hint: "Fica para depois",
    rank: 2,
    className: "text-warm-500",
    chip: "bg-[#eef0f4] text-[#4f5a6b] ring-[#d5dae3]",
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
