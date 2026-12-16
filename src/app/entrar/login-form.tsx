"use client";

import { useState } from "react";
import { MailCheck } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

export function LoginForm({ initialError }: { initialError: string | null }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(initialError ? "O link expirou ou já foi usado. Peça um novo." : null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    const site = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${site.replace(/\/$/, "")}/auth/callback` },
    });
    if (error) {
      setState("idle");
      setError(
        /rate limit/i.test(error.message)
          ? "Muitos pedidos seguidos. Espere alguns minutos e tente de novo."
          : "Não foi possível enviar o link. Confira o e-mail e tente de novo.",
      );
      return;
    }
    setState("sent");
  }

  if (state === "sent") {
    return (
      <div className="animate-pop rounded-3xl bg-white p-6 shadow-soft ring-1 ring-sand-100">
        <MailCheck className="h-7 w-7 text-ink" strokeWidth={1.5} />
        <h2 className="mt-4 font-display text-xl">Confira seu e-mail</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-warm-600">
          Enviamos um link de acesso para <strong className="text-ink">{email}</strong>. Abra no mesmo aparelho para entrar.
        </p>
        <button className="mt-5 text-[13px] font-medium text-warm-500 underline-offset-4 hover:underline" onClick={() => setState("idle")}>
          Usar outro e-mail
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-4">
      <div>
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      {error ? <p className="text-[13px] text-[#a0483c]">{error}</p> : null}
      <Button type="submit" size="lg" className="w-full" loading={state === "sending"}>
        Receber link de acesso
      </Button>
    </form>
  );
}
