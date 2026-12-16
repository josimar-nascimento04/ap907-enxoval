import { STATUS_META } from "@/lib/constants";
import type { ProductStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

export function StatusBadge({ status, className }: { status: ProductStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset",
        m.chip,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}
