import { createClient } from "@supabase/supabase-js";

/** Apaga os itens [TESTE] criados durante a execução. */
export default async function globalTeardown() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email: process.env.APP_ACCOUNT_EMAIL!, password: process.env.APP_ACCOUNT_PASSWORD! });
  if (error) return;
  await supabase.from("products").delete().like("name", "[TESTE]%");
  await supabase.from("categories").delete().like("name", "[TESTE]%");
}
