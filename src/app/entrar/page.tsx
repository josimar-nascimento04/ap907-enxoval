import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 py-10 sm:items-center sm:justify-center">
      <div className="w-full sm:max-w-sm">
        <div className="mb-12 sm:mb-10">
          <div className="font-display text-[56px] leading-none tracking-tight">AP907</div>
          <p className="mt-3 text-[15px] leading-relaxed text-warm-600">
            Planejamento do enxoval da casa nova. Tudo o que falta comprar, comparar e acompanhar, num só lugar.
          </p>
        </div>
        <LoginForm />
      </div>
      <p className="mt-10 text-center text-[12px] text-warm-400">Depois de entrar, este aparelho fica conectado.</p>
    </div>
  );
}
