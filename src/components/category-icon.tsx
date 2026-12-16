import {
  Armchair,
  Bath,
  BedDouble,
  BedSingle,
  CookingPot,
  Lamp,
  Package,
  Sofa,
  Utensils,
  WashingMachine,
  type LucideProps,
} from "lucide-react";

const MAP = {
  sofa: Sofa,
  "cooking-pot": CookingPot,
  bath: Bath,
  "bed-double": BedDouble,
  "bed-single": BedSingle,
  lamp: Lamp,
  "washing-machine": WashingMachine,
  armchair: Armchair,
  utensils: Utensils,
  package: Package,
} as const;

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = MAP[name as keyof typeof MAP] ?? Package;
  return <Icon strokeWidth={1.6} {...props} />;
}
