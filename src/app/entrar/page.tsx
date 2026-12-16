import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const error = typeof sp.erro === "string" ? sp.erro : null;
  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 py-10 sm:items-center sm:justify-center">
      <div className="w-full sm:max-w-sm">
        <div className="mb-12 sm:mb-10">
          <div className="font-display text-[56px] leading-none tracking-tight">AP907</div>
          <p className="mt-3 text-[15px] leading-relaxed text-warm-600">
            Planejamento do enxoval da casa nova. Tudo o que falta comprar, comparar e acompanhar, num só lugar.
          </p>
        </div>
        <LoginForm initialError={error} />
      </div>
      <p className="mt-10 text-center text-[12px] text-warm-400">Sem senha: você recebe um link de acesso por e-mail.</p>
    </div>
  );
}
