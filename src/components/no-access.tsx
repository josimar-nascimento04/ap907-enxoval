import { signOut } from "@/app/actions";
import { Button } from "./ui/button";

export function NoAccess({ email }: { email: string | null }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="font-display text-4xl">AP907</span>
      <p className="mt-6 max-w-sm text-[15px] text-warm-600">
        A conta {email ? <strong className="text-ink">{email}</strong> : "atual"} ainda não tem acesso a esta casa. Peça para o
        dono liberar o seu acesso.
      </p>
      <form action={signOut} className="mt-6">
        <Button variant="secondary">Entrar com outra conta</Button>
      </form>
    </div>
  );
}
