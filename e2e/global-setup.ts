import { createServerClient } from "@supabase/ssr";
import fs from "node:fs";

/** Entra com a conta da casa (via env) e grava os cookies de sessão para o Playwright. */
export default async function globalSetup() {
  const email = process.env.APP_ACCOUNT_EMAIL;
  const password = process.env.APP_ACCOUNT_PASSWORD;
  if (!email || !password) throw new Error("Defina APP_ACCOUNT_EMAIL e APP_ACCOUNT_PASSWORD para os testes de ponta a ponta.");
  const jar = new Map<string, string>();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  // Remove sobras de execuções anteriores (somente itens marcados [TESTE])
  await supabase.from("products").delete().like("name", "[TESTE]%");
  await supabase.from("categories").delete().like("name", "[TESTE]%");
  const base = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000");
  fs.writeFileSync(
    "e2e/.auth.json",
    JSON.stringify({
      cookies: [...jar].map(([name, value]) => ({
        name,
        value,
        domain: base.hostname,
        path: "/",
        httpOnly: false,
        secure: base.protocol === "https:",
        sameSite: "Lax",
        expires: Math.floor(Date.now() / 1000) + 3600,
      })),
      origins: [],
    }),
  );
}
