import Link from "next/link";
import { ArrowRight, ChevronRight, Heart } from "lucide-react";
import { getCategories, getProducts } from "@/lib/data";
import { computeByCategory, computeTotals, isCounted, lineEstimate } from "@/lib/metrics";
import { STATUSES, STATUS_META } from "@/lib/constants";
import { money, percent, shortDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, SectionTitle } from "@/components/ui/card";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { StatusBadge } from "@/components/status-badge";
import { CategoryIcon } from "@/components/category-icon";
import { PriorityBadge } from "@/components/priority-picker";
import { ProductIcon } from "@/components/product-icon";

export default async function DashboardPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const t = computeTotals(products);
  const byCat = computeByCategory(products.filter(isCounted));
  const scoped = categories.filter((c) => c.in_scope);
  const counted = products.filter(isCounted);
  const iconOf = new Map(categories.map((c) => [c.id, c.icon]));

  const latest = [...counted].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  const purchases = counted
    .filter((p) => p.status === "comprado")
    .sort((a, b) => (b.purchased_at ?? b.updated_at).localeCompare(a.purchased_at ?? a.updated_at))
    .slice(0, 5);
  const priority = counted
    .filter((p) => p.priority === "alta" && p.status !== "comprado")
    .sort((a, b) => {
      const r = { em_analise: 0, aguardando: 1, nao_iniciado: 2 } as Record<string, number>;
      return (r[a.status] ?? 3) - (r[b.status] ?? 3) || a.name.localeCompare(b.name, "pt-BR");
    })
    .slice(0, 6);

  const maxStatus = Math.max(1, ...STATUSES.map((s) => t.byStatus[s]));
  const catRows = scoped.map((c) => ({ c, s: byCat.get(c.id) }));
  const maxInvested = Math.max(1, ...catRows.map((r) => r.s?.invested ?? 0));
  const maxEstimated = Math.max(1, ...catRows.map((r) => r.s?.estimated ?? 0));
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Fortaleza" });

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-rose-600">{today}</p>
        <h1 className="mt-1 font-display text-[30px] leading-tight tracking-tight text-ink md:text-[44px]">
          Nosso lar, <span className="text-romance">peça por peça</span>
        </h1>
      </header>

      {/* Progresso + dinheiro */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative flex items-center gap-5 overflow-hidden rounded-[24px] bg-hero p-5 text-white shadow-lift sm:gap-7 sm:p-6">
          <Heart className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 fill-white/5 text-white/5" strokeWidth={0} />
          <div className="relative shrink-0">
            <ProgressRing value={t.completion} light />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular font-display text-[34px] leading-none">{percent(t.completion)}</span>
              <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-rose-200">concluído</span>
            </div>
          </div>
          <div className="relative min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-rose-200">Progresso do enxoval</p>
            <p className="mt-1.5 text-[18px] font-semibold leading-snug">
              <span className="tabular">{t.purchased}</span> de <span className="tabular">{t.total}</span> itens comprados
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-rose-100/80">
              Conta só {new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(scoped.map((c) => c.name))}{t.skipped ? `, sem os ${t.skipped} marcados como “não comprar”` : ""}.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Kpi href="/investimento?ver=total" label="Valor total estimado" value={money(t.estimatedTotal, { compact: true })} className="col-span-2" big
            hint={t.withoutPrice ? `${t.withoutPrice} ${t.withoutPrice === 1 ? "item ainda sem preço" : "itens ainda sem preço"}` : "todos os itens com preço"} />
          <Kpi href="/investimento?ver=investido" label="Investido" value={money(t.invested, { compact: true })} accent="green" />
          <Kpi href="/investimento?ver=falta" label="Falta investir" value={money(t.remaining, { compact: true })} />
        </div>
      </div>

      {/* Contagens */}
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 py-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
        <CountTile label="Itens" value={t.total} href="/lista" />
        <CountTile label="Comprados" value={t.purchased} dot={STATUS_META.comprado.dot} href="/lista?status=comprado" />
        <CountTile label="Em análise" value={t.inAnalysis} dot={STATUS_META.em_analise.dot} href="/lista?status=em_analise" />
        <CountTile label="Aguardando" value={t.waiting} dot={STATUS_META.aguardando.dot} href="/lista?status=aguardando" />
        <CountTile label="Não iniciados" value={t.notStarted} dot={STATUS_META.nao_iniciado.dot} href="/lista?status=nao_iniciado" />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <SectionTitle>Itens por status</SectionTitle>
          <ul className="space-y-3">
            {STATUSES.map((s) => (
              <li key={s}>
                <Link href={`/lista?status=${s}`} className="group block">
                  <div className="mb-1 flex items-center justify-between text-[13.5px]">
                    <span className="flex items-center gap-2 text-ink-soft group-hover:text-ink">
                      <span className={cn("h-2 w-2 rounded-full", STATUS_META[s].dot)} />
                      {STATUS_META[s].label}
                    </span>
                    <span className="tabular font-semibold">{t.byStatus[s]}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-sand-50/80">
                    <div
                      className="h-full rounded-full transition-[width] duration-700"
                      style={{ width: `${(t.byStatus[s] / maxStatus) * 100}%`, background: STATUS_META[s].color }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle>Gastos por ambiente</SectionTitle>
          {t.invested === 0 ? (
            <Empty text="Nenhuma compra registrada ainda. Ao marcar um item como comprado, o valor pago aparece aqui." />
          ) : (
            <ul className="space-y-3">
              {catRows
                .slice()
                .sort((a, b) => (b.s?.invested ?? 0) - (a.s?.invested ?? 0))
                .map(({ c, s }) => (
                  <li key={c.id}>
                    <div className="mb-1 flex items-center justify-between text-[13.5px]">
                      <span className="flex items-center gap-2 text-ink-soft">
                        <CategoryIcon name={c.icon} className="h-4 w-4 text-rose-500" />
                        {c.name}
                      </span>
                      <span className="tabular font-semibold">{money(s?.invested ?? 0)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-sand-50/80">
                      <div className="h-full rounded-full bg-romance transition-[width] duration-700" style={{ width: `${((s?.invested ?? 0) / maxInvested) * 100}%` }} />
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <SectionTitle>Estimado × investido</SectionTitle>
        <div className="mb-4 flex items-center gap-4 text-[12px] text-warm-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-romance" />Investido</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-100" />Estimado</span>
        </div>
        {t.estimatedTotal === 0 ? (
          <Empty text="Ainda não há preços. Adicione links com preços ou uma estimativa nos produtos para ver a comparação." />
        ) : (
          <ul className="space-y-4">
            {catRows.map(({ c, s }) => {
              const est = s?.estimated ?? 0;
              const inv = s?.invested ?? 0;
              return (
                <li key={c.id} className="grid gap-1.5 sm:grid-cols-[150px_1fr_auto] sm:items-center sm:gap-4">
                  <span className="text-[13.5px] text-ink-soft">{c.name}</span>
                  <div className="relative h-3 overflow-hidden rounded-full bg-sand-50/80" title={`Estimado ${money(est)} · Investido ${money(inv)}`}>
                    <div className="absolute inset-y-0 left-0 rounded-full bg-rose-100" style={{ width: `${(est / maxEstimated) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-romance transition-[width] duration-700" style={{ width: `${(inv / maxEstimated) * 100}%` }} />
                  </div>
                  <span className="tabular text-[13px] text-warm-500">
                    <span className="font-semibold text-ink">{money(inv, { compact: true })}</span> de {money(est, { compact: true })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <ListCard title="Prioritários pendentes" href="/lista?prioridade=alta&compra=pendentes" empty="Nenhum item de prioridade alta pendente.">
          {priority.map((p) => (
            <Row key={p.id} href={`/produto/${p.id}`} title={p.name} sub={p.category_name} right={<PriorityBadge priority={p.priority} />} lead={<ProductIcon name={p.name} subcategory={p.subcategory_name} categoryIcon={iconOf.get(p.category_id)} size="sm" />} />
          ))}
        </ListCard>
        <ListCard title="Últimas compras" href="/lista?compra=comprados&ordem=recentes" empty="Nenhuma compra registrada ainda.">
          {purchases.map((p) => (
            <Row key={p.id} href={`/produto/${p.id}`} title={p.name} sub={shortDate(p.purchased_at)} right={<span className="tabular text-[13.5px] font-bold text-[#0f7a4a]">{money(p.purchased_price ?? lineEstimate(p))}</span>} lead={<ProductIcon name={p.name} subcategory={p.subcategory_name} categoryIcon={iconOf.get(p.category_id)} size="sm" />} />
          ))}
        </ListCard>
        <ListCard title="Últimos cadastrados" href="/lista?ordem=recentes" empty="Nenhum produto cadastrado.">
          {latest.map((p) => (
            <Row key={p.id} href={`/produto/${p.id}`} title={p.name} sub={`${p.category_name} · ${shortDate(p.created_at)}`} right={<StatusBadge status={p.status} />} lead={<ProductIcon name={p.name} subcategory={p.subcategory_name} categoryIcon={iconOf.get(p.category_id)} size="sm" />} />
          ))}
        </ListCard>
      </div>

      <section>
        <SectionTitle action={<Link href="/categorias" className="text-[13px] font-semibold text-rose-600 hover:text-rose-700">Ver ambientes</Link>}>
          Por ambiente
        </SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {catRows.map(({ c, s }) => (
            <Link key={c.id} href={`/lista?ambiente=${c.id}`} className="rounded-[20px] bg-white p-4 shadow-soft ring-1 ring-sand-100 transition-shadow hover:shadow-lift">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blush text-rose-600 ring-1 ring-inset ring-rose-100">
                <CategoryIcon name={c.icon} className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[14.5px] font-bold text-ink">{c.name}</p>
              <p className="tabular text-[12px] text-warm-500">{s?.purchased ?? 0}/{s?.total ?? 0} comprados</p>
              <ProgressBar value={s?.completion ?? 0} className="mt-2.5" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value, hint, accent, big, className, href }: { label: string; value: string; hint?: string; accent?: "green"; big?: boolean; className?: string; href: string }) {
  return (
    <Link href={href} className={cn("group block rounded-[20px] transition-transform active:scale-[0.98]", className)} aria-label={`${label}: ${value}. Ver detalhes`}>
    <Card className="flex h-full flex-col justify-between transition-shadow group-hover:shadow-lift">
      <p className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-warm-500">
        {label}
        <ChevronRight className="h-4 w-4 text-rose-400" />
      </p>
      <p className={cn("tabular mt-1 font-display leading-none tracking-tight", big ? "text-[36px]" : "text-[24px]", accent === "green" ? "text-[#0f7a4a]" : "text-ink")}>{value}</p>
      {hint ? <p className="mt-1.5 text-[12px] text-warm-400">{hint}</p> : null}
    </Card>
    </Link>
  );
}

function CountTile({ label, value, dot, href }: { label: string; value: number; dot?: string; href: string }) {
  return (
    <Link href={href} className="min-w-[116px] rounded-[18px] bg-white p-3.5 shadow-soft ring-1 ring-sand-100 transition-shadow hover:shadow-lift">
      <p className="flex items-center gap-1.5 text-[12px] text-warm-500">
        {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dot)} /> : null}
        {label}
      </p>
      <p className="tabular mt-1 font-display text-[28px] leading-none text-ink">{value}</p>
    </Link>
  );
}

function ListCard({ title, href, empty, children }: { title: string; href: string; empty: string; children: React.ReactNode[] }) {
  return (
    <Card className="flex flex-col">
      <SectionTitle action={<Link href={href} aria-label={`Ver ${title.toLowerCase()}`} className="text-rose-400 hover:text-rose-700"><ArrowRight className="h-4 w-4" /></Link>}>{title}</SectionTitle>
      {children.length ? <ul className="-mx-2 divide-y divide-sand-100">{children}</ul> : <Empty text={empty} />}
    </Card>
  );
}

function Row({ href, title, sub, right, lead }: { href: string; title: string; sub: string; right: React.ReactNode; lead?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-rose-50">
        {lead}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-ink">{title}</span>
          <span className="block truncate text-[12px] text-warm-500">{sub}</span>
        </span>
        <span className="shrink-0">{right}</span>
      </Link>
    </li>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-4 text-[13.5px] leading-relaxed text-warm-500">{text}</p>;
}
