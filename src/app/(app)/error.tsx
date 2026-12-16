"use client";

import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-20 max-w-sm text-center">
      <p className="font-display text-2xl">Algo não carregou</p>
      <p className="mt-2 text-[14px] text-warm-500">{error.message || "Verifique a conexão e tente de novo."}</p>
      <Button className="mt-6" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
