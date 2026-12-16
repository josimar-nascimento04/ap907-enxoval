import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto mt-20 max-w-sm text-center">
      <p className="font-display text-2xl">Produto não encontrado</p>
      <p className="mt-2 text-[14px] text-warm-500">Ele pode ter sido excluído.</p>
      <Link href="/lista" className="mt-6 inline-block text-[14px] font-medium underline underline-offset-4">
        Voltar para a lista
      </Link>
    </div>
  );
}
