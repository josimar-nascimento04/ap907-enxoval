# AP907 — Meu Enxoval

Painel pessoal para planejar o enxoval do apartamento AP907: lista de produtos por ambiente, comparação de preços por modelo e loja, registro de compras e indicadores de progresso e investimento.

Feito com Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4, Lucide e Supabase (Postgres + Auth). Hospedagem na Vercel.

## Funcionalidades

- **Início**: progresso, contagem por status, valor total estimado, investido e falta investir, itens por status, gastos por ambiente, estimado × investido, prioritários pendentes, últimas compras e últimos cadastrados. Tudo calculado dos dados reais.
- **Lista**: cards com ícone de cada produto, busca, filtros (ambiente, subcategoria, status, prioridade, comprados/não comprados) e ordenação. Agrupa por ambiente ou por subcategoria. Status e prioridade mudam direto no card, e o modo **Selecionar** muda prioridade, status ou exclui vários itens de uma vez (inclusive um grupo inteiro). Segurar um item (ou clicar com o botão direito) abre um menu rápido. Filtros ficam na URL.
- **Produto**: o status da compra fica no fim da tela; ao marcar como comprado, o app volta para a lista. Detalhes editáveis, modelos (marca + modelo) com os links de cada um, menor preço em destaque, opção escolhida (★), abrir o link na loja, registro de compra (valor pago e data).
- **Leitura de link**: ao colar uma URL, o servidor lê a página e sugere loja, marca, modelo e preço (Schema.org `Product`, meta tags ou título). Lojas que bloqueiam leitura automática caem para "só a loja".
- **Ambientes**: progresso e valores por ambiente, criar/editar/excluir ambientes e subcategorias, e marcar um ambiente como fora do escopo (não entra nos indicadores).
- **Acesso por senha única** (PIN de 4 dígitos). O servidor confere o PIN e entra na conta da casa no Supabase Auth; a sessão fica salva no aparelho (cookies de 400 dias), então o PIN só é pedido de novo depois de sair. 10 erros em 15 minutos bloqueiam novas tentativas. As tabelas usam RLS por membro da casa.

## Regras dos indicadores

- Entram só produtos de ambientes **no escopo** e com status diferente de **Não comprar**.
- Preço de referência (unitário): estimativa manual → opção escolhida (★) → menor preço entre as opções.
- **Investido**: soma do valor pago dos itens comprados (sem valor pago, usa referência × quantidade).
- **Falta investir**: referência × quantidade dos itens não comprados. Itens sem preço aparecem no contador "sem preço".
- **% concluído**: comprados ÷ itens válidos.

## Banco de dados

Migrações em [`supabase/migrations`](supabase/migrations):

- `homes`, `home_members` — a casa e quem tem acesso.
- `categories` (ambientes, com `in_scope`) e `subcategories`.
- `products` → `product_models` (marca/modelo) → `product_offers` (loja, URL, preço, observação, favorita).
- View `product_overview` com o preço de referência; funções `claim_home()` e `set_favorite_offer()`.
- `20261216131000_seed_base.sql` cria a casa, os 4 ambientes iniciais (Sala, Cozinha, Banheiro, Quarto de casal), as subcategorias e a lista base de 132 itens. `20261216160000_area_de_servico.sql` adiciona a Área de serviço e move para ela os itens de lavanderia e limpeza.

Para aplicar num projeto novo: `supabase link` e `supabase db push`, ou cole os arquivos em ordem no SQL Editor.

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública (publishable). Segura no navegador por causa da RLS |
| `APP_PIN` | Senha de acesso (só no servidor) |
| `APP_ACCOUNT_EMAIL` | E-mail da conta da casa no Supabase Auth (só no servidor) |
| `APP_ACCOUNT_PASSWORD` | Senha longa e aleatória dessa conta (só no servidor, marcar como *sensitive* na Vercel) |

Nenhuma chave secreta (service role) é usada. A conta da casa é membro (`owner`) da casa AP907 em `home_members`.

## Deploy

O projeto `ap907-enxoval` na Vercel (time PACE) está ligado a este repositório e roda na região `gru1` (São Paulo, mesma região do banco; veja `vercel.json`): cada push em `main` publica em produção, e outros branches geram prévias. As variáveis acima ficam em **Settings → Environment Variables** do projeto.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha os valores
npm run dev                  # http://localhost:3000
```

## Testes

```bash
npm test                     # unitários (leitura de links e indicadores)
# ponta a ponta: usa a conta da casa (APP_ACCOUNT_EMAIL/APP_ACCOUNT_PASSWORD do .env.local)
npx playwright test
```

Os testes de ponta a ponta criam itens marcados `[TESTE]` e apagam tudo no fim e no começo de cada execução.
