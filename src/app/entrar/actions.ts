"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PinState = { error: string | null };

function samePin(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Entrada por senha única (PIN). O PIN e a conta da casa ficam só no servidor (variáveis sem NEXT_PUBLIC).
 * Com o PIN certo, o servidor entra na conta da casa e grava a sessão em cookies que duram 400 dias.
 */
export async function signInWithPin(_prev: PinState, formData: FormData): Promise<PinState> {
  const pin = String(formData.get("pin") ?? "").trim();
  const expected = process.env.APP_PIN;
  const email = process.env.APP_ACCOUNT_EMAIL;
  const password = process.env.APP_ACCOUNT_PASSWORD;
  if (!expected || !email || !password) return { error: "O acesso não está configurado no servidor." };

  const supabase = await createClient();
  const { data: locked } = await supabase.rpc("pin_locked");
  if (locked) return { error: "Muitas tentativas erradas. Espere 15 minutos e tente de novo." };

  if (!samePin(pin, expected)) {
    await supabase.rpc("pin_register_failure");
    await new Promise((r) => setTimeout(r, 800));
    return { error: "Senha incorreta." };
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Não foi possível entrar agora. Tente de novo." };
  redirect("/");
}
