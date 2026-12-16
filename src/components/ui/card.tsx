import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[20px] bg-white/95 p-4 shadow-soft ring-1 ring-sand-100 sm:p-5", className)} {...props} />;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.1em] text-warm-600">
        <span className="h-3.5 w-1 rounded-full bg-romance" />
        {children}
      </h2>
      {action}
    </div>
  );
}
