import {
  AirVent,
  Armchair,
  Bath,
  Bed,
  BedDouble,
  Blender,
  Blinds,
  Box,
  Brush,
  Cable,
  ChefHat,
  Coffee,
  CookingPot,
  Droplets,
  Fan,
  Flame,
  Flower2,
  Frame,
  GlassWater,
  Hammer,
  Hand,
  LampCeiling,
  LampDesk,
  LampFloor,
  Layers,
  Lightbulb,
  Microwave,
  Milk,
  Package,
  PlugZap,
  Refrigerator,
  Router,
  Sandwich,
  Scissors,
  Shirt,
  ShowerHead,
  Sofa,
  Soup,
  Sparkles,
  SprayCan,
  Table2,
  Toilet,
  Trash2,
  Tv,
  Utensils,
  UtensilsCrossed,
  Waves,
  WashingMachine,
  Wind,
  Wine,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import { createElement } from "react";
import { cn } from "@/lib/cn";

/** Regras por palavra-chave no nome do produto (a primeira que bater vence). */
const RULES: [RegExp, LucideIcon][] = [
  [/air ?fryer|fritadeira/, Flame],
  [/micro-?ondas/, Microwave],
  [/geladeira|refrigerador|freezer/, Refrigerator],
  [/fogao|cooktop|forno/, Flame],
  [/coifa|depurador/, Wind],
  [/liquidificador|mixer|batedeira|processador/, Blender],
  [/cafeteira|cafe|chaleira|xicara|caneca/, Coffee],
  [/sanduicheira|grill|torradeira/, Sandwich],
  [/purificador|filtro de agua|jarra|copo|garrafa/, GlassWater],
  [/taca|vinho/, Wine],
  [/leiteira/, Milk],
  [/panela|caçarola|frigideira|cuscuzeira/, CookingPot],
  [/assadeira|forma|refratario|travessa|bowl/, Soup],
  [/faca|faqueiro|talher/, UtensilsCrossed],
  [/tesoura/, Scissors],
  [/aparelho de jantar|prato|jogo americano|toalha de mesa|guardanapo|descanso/, Utensils],
  [/avental|luva|pano de prato|panos de prato/, ChefHat],
  [/colher|espatula|utensilio|concha|ralador|descascador|abridor|espremedor|peneira|escorredor|tabua de corte|copo medidor/, Utensils],
  [/maquina de lavar|lavadora|lava e seca/, WashingMachine],
  [/ferro de passar|tabua de passar|varal|prendedor|cabide|cesto de roupa|cesto para roupa|lavar roupa/, Shirt],
  [/aspirador|vassoura|rodo|mop|balde|desentupidor|(?<!porta-)escova|pano de chao|panos de chao|flanela/, Brush],
  [/lixeira|lixo/, Trash2],
  [/ar-?condicionado|split/, AirVent],
  [/ventilador/, Fan],
  [/tv|televis|painel|rack/, Tv],
  [/roteador|wi-?fi/, Router],
  [/filtro de linha|extensao|organizador de fios|fio/, Cable],
  [/tomada|benjamim/, PlugZap],
  [/lampada/, Lightbulb],
  [/plafon|lustre|pendente|luminaria de teto|luminaria ou plafon/, LampCeiling],
  [/abajur|luminaria de chao/, LampFloor],
  [/luminaria/, LampDesk],
  [/box de vidro|cortina de box|banheira/, Bath],
  [/nicho|prateleira/, Box],
  [/toalha|roupao|piso para saida|tapete de banheiro/, Waves],
  [/cortina|persiana|varao|trilho/, Blinds],
  [/sofa/, Sofa],
  [/poltrona|cadeira|banqueta/, Armchair],
  [/^cabeceira/, BedDouble],
  [/mesa|aparador|buffet|comoda|criado/, Table2],
  [/colchao|cama|box|base/, BedDouble],
  [/travesseiro|almofada|edredom|lencol|cobre-leito|manta|protetor/, Bed],
  [/chuveiro|ducha/, ShowerHead],
  [/vaso sanitario|assento sanitario|papel higienico/, Toilet],
  [/sabonete|dispenser|porta-escova|saboneteira/, Droplets],
  [/espelho/, Sparkles],
  [/quadro/, Frame],
  [/planta|vaso|flor/, Flower2],
  [/tapete/, Layers],
  [/ferramenta|furadeira/, Hammer],
  [/escada/, Wrench],
  [/esponja|detergente|limpeza/, SprayCan],
  [/caixa|organizador|pote|porta-|nicho|prateleira|guarda-roupa|armario|gabinete/, Box],
  [/luva/, Hand],
];

const BY_CATEGORY: Record<string, LucideIcon> = {
  sofa: Sofa,
  "cooking-pot": CookingPot,
  bath: Bath,
  "bed-double": BedDouble,
  "washing-machine": WashingMachine,
};

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export function iconFor(name: string, subcategory?: string | null, categoryIcon?: string | null): LucideIcon {
  const n = norm(name);
  for (const [re, Icon] of RULES) if (re.test(n)) return Icon;
  const sub = norm(subcategory ?? "");
  for (const [re, Icon] of RULES) if (sub && re.test(sub)) return Icon;
  return (categoryIcon && BY_CATEGORY[categoryIcon]) || Package;
}

/** Ícone do produto num selo com degradê suave. */
export function ProductIcon({
  name,
  subcategory,
  categoryIcon,
  size = "md",
  muted,
  className,
  ...props
}: { name: string; subcategory?: string | null; categoryIcon?: string | null; size?: "sm" | "md" | "lg"; muted?: boolean } & LucideProps) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center ring-1 ring-inset",
        muted ? "bg-sand-50 text-warm-400 ring-sand-100" : "bg-blush text-rose-600 ring-rose-100",
        size === "sm" && "h-8 w-8 rounded-xl",
        size === "md" && "h-11 w-11 rounded-2xl",
        size === "lg" && "h-14 w-14 rounded-[20px]",
        className,
      )}
      aria-hidden
    >
      {createElement(iconFor(name, subcategory, categoryIcon), {
        className: cn(size === "sm" ? "h-4 w-4" : size === "md" ? "h-[22px] w-[22px]" : "h-7 w-7"),
        strokeWidth: 1.7,
        ...props,
      })}
    </span>
  );
}
