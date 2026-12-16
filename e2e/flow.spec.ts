import { expect, test } from "@playwright/test";

const NAME = `[TESTE] Air fryer ${Date.now()}`;


test.describe.serial("fluxo completo", () => {
  test("dashboard carrega com a lista base", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Progresso do enxoval")).toBeVisible();
    await expect(page.getByText(/de \d+ itens comprados/)).toBeVisible();
    await expect(page.getByText("Por ambiente", { exact: true })).toBeVisible();
  });

  test("valores do Início abrem o detalhamento", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /^Falta investir:/ }).click();
    await page.waitForURL(/\/investimento\?ver=falta/);
    await expect(page.getByRole("tab", { name: "Falta investir" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Por ambiente")).toBeVisible();
    await expect(page.getByText("Item por item")).toBeVisible();
    await page.getByRole("tab", { name: "Investido" }).click();
    await expect(page.getByRole("tab", { name: "Investido" })).toHaveAttribute("aria-selected", "true");
  });

  test("cadastro rápido pelo botão +", async ({ page }) => {
    await page.goto("/lista");
    await page.getByRole("button", { name: "Novo produto" }).click();
    await page.getByRole("dialog").getByLabel("Produto", { exact: true }).fill(NAME);
    await page.getByRole("dialog").getByRole("button", { name: "Cozinha" }).click();
    await page.getByRole("dialog").getByLabel("Subcategoria", { exact: true }).selectOption({ label: "Eletroportáteis" });
    await page.getByRole("dialog").getByRole("button", { name: "Alta" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText(`${NAME} adicionado`)).toBeVisible();
    await page.getByLabel("Buscar produto").fill("[TESTE]");
    await expect(page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) })).toBeVisible();
  });

  test("links agrupados por modelo, favorita e menor preço", async ({ page }) => {
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(NAME);

    // Modelo X com dois links
    await page.getByRole("button", { name: "Modelo", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Marca", { exact: true }).fill("Mondial");
    await page.getByRole("dialog").getByLabel("Modelo", { exact: true }).fill("AFN-50");
    await page.getByRole("dialog").getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Mondial AFN-50")).toBeVisible();

    const addOffer = async (store: string, price: string, model: string) => {
      await page.getByRole("button", { name: "Link", exact: true }).click();
      await expect(page.getByRole("dialog").getByLabel("Link do produto", { exact: true })).toBeFocused();
      await page.getByRole("dialog").getByLabel("Loja", { exact: true }).fill(store);
      await page.getByRole("dialog").getByLabel(/^Preço/).fill(price);
      await page.getByRole("dialog").getByLabel("Modelo", { exact: true }).selectOption({ label: model });
      await page.getByRole("dialog").getByRole("button", { name: "Salvar", exact: true }).click();
      await expect(page.getByText("Opção adicionada")).toBeVisible();
    };
    await addOffer("Amazon", "450,00", "Mondial AFN-50");
    await addOffer("Mercado Livre", "399,00", "Mondial AFN-50");

    // Modelo Y criado direto no formulário do link
    await page.getByRole("button", { name: "Link", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Loja", { exact: true }).fill("Magalu");
    await page.getByRole("dialog").getByLabel(/^Preço/).fill("429,00");
    await page.getByRole("dialog").getByLabel("Modelo", { exact: true }).selectOption({ label: "+ Novo modelo…" });
    await page.getByRole("dialog").getByLabel("Marca", { exact: true }).fill("Philips Walita");
    await page.getByRole("dialog").getByLabel("Modelo", { exact: true }).last().fill("RI9252");
    await page.getByRole("dialog").getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Philips Walita RI9252")).toBeVisible();

    await expect(page.getByText("Menor preço", { exact: true }).locator("..")).toContainText("399,00");
    await expect(page.getByText("menor preço", { exact: true })).toHaveCount(1);

    // Favorita define o estimado
    await page.getByRole("listitem").filter({ hasText: "Magalu" }).getByRole("button", { name: "Marcar como escolhida" }).click();
    await expect(page.getByText("Magalu marcada como escolhida")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Estimado", { exact: true }).locator("..")).toContainText("429,00");
    await expect(page.getByText("Escolhida", { exact: true }).locator("..")).toContainText("Magalu");
  });

  test("leitura automática de link (página bloqueada cai para a loja)", async ({ page }) => {
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await page.getByRole("button", { name: "Link", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Link do produto", { exact: true }).fill("https://www.magazineluiza.com.br/produto-inexistente-teste/p/000/");
    await page.getByRole("dialog").getByLabel("Loja", { exact: true }).click();
    await expect(page.getByRole("dialog").getByLabel("Loja", { exact: true })).toHaveValue("Magalu", { timeout: 20_000 });
    await page.keyboard.press("Escape");
  });

  test("edição, status comprado e indicadores", async ({ page }) => {
    await page.goto("/");
    const before = await page.getByText("Investido", { exact: true }).first().locator("..").textContent();
    const boughtBefore = Number((await page.getByText(/de \d+ itens comprados/).textContent())!.match(/^(\d+)/)![1]);

    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await page.getByLabel("Comentários").fill("Cesto de 5 L ou mais");
    // Sem botão de salvar: os detalhes gravam sozinhos, mesmo indo direto para "Comprado"

    // Status fica no fim da tela; ao marcar comprado, volta para a lista
    const etapa = page.locator("#etapa");
    await etapa.getByRole("button", { name: /Comprado/ }).click();
    await expect(etapa.getByLabel(/^Valor pago/)).toHaveValue("429,00");
    await etapa.getByLabel(/^Valor pago/).fill("410,00");
    await etapa.getByRole("button", { name: "Marcar como comprado" }).click();
    await expect(page.getByText(`${NAME}: comprado`)).toBeVisible();
    await page.waitForURL(/\/lista/);
    await expect(page.getByRole("button", { name: /Status: Comprado/ })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await expect(page.getByText("Pago", { exact: true }).first().locator("..")).toContainText("410,00");
    await expect(page.getByLabel("Comentários")).toHaveValue("Cesto de 5 L ou mais");

    await page.goto("/");
    await expect(page.getByText(new RegExp(`^${boughtBefore + 1} de \\d+ itens comprados`))).toBeVisible();
    await expect(page.getByText("Últimas compras").locator("../..")).toContainText(NAME);
    const after = await page.getByText("Investido", { exact: true }).first().locator("..").textContent();
    expect(after).not.toEqual(before);
  });

  test("troca rápida de status na lista e filtros", async ({ page }) => {
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("button", { name: /Status: Comprado/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: /Aguardando/ }).click();
    await expect(page.getByRole("button", { name: /Status: Aguardando/ })).toBeVisible();
    await expect(page.getByText(`${NAME}: aguardando`)).toBeVisible();
    await page.goto("/lista?status=aguardando");
    await expect(page.getByText(NAME)).toBeVisible();
    await page.goto("/lista?compra=comprados");
    await expect(page.getByText(NAME)).toHaveCount(0);
  });

  test("prioridade direto no card, subcategorias e seleção em massa", async ({ page }) => {
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("button", { name: /Prioridade: Alta/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Baixa/ }).click();
    await expect(page.getByText(`${NAME}: prioridade baixa`)).toBeVisible();
    await expect(page.getByRole("button", { name: /Prioridade: Baixa/ })).toBeVisible();

    // Subcategoria aparece como filtro dentro do ambiente
    await page.goto("/lista");
    await page.getByRole("button", { name: "Cozinha" }).click();
    await page.getByLabel("Subcategorias").getByRole("button", { name: /Eletroportáteis/ }).click();
    await expect(page).toHaveURL(/sub=/);
    await expect(page.getByText(NAME)).toBeVisible();
    await expect(page.getByText("Geladeira", { exact: true })).toHaveCount(0);

    // Toque longo (aqui, clique direito) abre o menu rápido
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click({ button: "right" });
    await page.getByRole("dialog").getByRole("button", { name: "Prioridade", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Alta/ }).click();
    await expect(page.getByText(`${NAME}: prioridade alta`)).toBeVisible();
    await expect(page.getByRole("button", { name: /Prioridade: Alta/ })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click({ button: "right" });
    await page.getByRole("dialog").getByRole("button", { name: "Selecionar", exact: true }).click();
    await expect(page.getByText("1 selecionado")).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();

    // Seleção em massa
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("button", { name: "Selecionar", exact: true }).click();
    await page.getByRole("button", { name: `Selecionar ${NAME}` }).click();
    await expect(page.getByText("1 selecionado")).toBeVisible();
    await page.getByRole("button", { name: "Prioridade", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Média/ }).click();
    await expect(page.getByText("1 item: prioridade média")).toBeVisible();
    await expect(page.getByRole("button", { name: /Prioridade: Média/ })).toBeVisible();
  });

  test("aba Links mostra os links de itens ainda não comprados", async ({ page }) => {
    await page.goto("/links");
    await page.getByLabel("Buscar links").fill(NAME);
    const card = page.getByRole("listitem").filter({ hasText: NAME }).first();
    await expect(card).toContainText("Magalu");
    await expect(card).toContainText("Mercado Livre");
    await expect(card.getByRole("link", { name: /Magalu/ })).toHaveCount(0); // Magalu foi cadastrado sem URL
    await card.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await page.waitForURL(/\/produto\//);
  });

  test("cadastro completo: já comprado, com link, valor e data", async ({ page }) => {
    const bought = `[TESTE] Toalhas ${Date.now()}`;
    await page.goto("/lista");
    await page.getByRole("button", { name: "Novo produto" }).click();
    const d = page.getByRole("dialog");
    await d.getByLabel("Produto", { exact: true }).fill(bought);
    await d.getByRole("button", { name: "Banheiro" }).click();
    await d.getByLabel("Status", { exact: true }).selectOption({ label: "Já comprei" });
    await d.getByLabel(/^Valor pago/).fill("120,00");
    await d.getByLabel("Data da compra").fill("2026-12-10");
    await d.getByLabel("Link da loja").fill("https://www.magazineluiza.com.br/produto-inexistente-teste/p/000/");
    await d.getByLabel("Marca", { exact: true }).click();
    await expect(d.getByLabel("Loja", { exact: true })).toHaveValue("Magalu", { timeout: 20_000 });
    await d.getByLabel("Marca", { exact: true }).fill("Buddemeyer");
    await d.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText(`${bought} adicionado`)).toBeVisible();

    await page.goto("/lista?q=" + encodeURIComponent(bought));
    await expect(page.getByRole("button", { name: /Status: Comprado/ })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(bought.replace(/[[\]]/g, "\\$&")) }).click();
    await expect(page.getByText("Pago", { exact: true }).first().locator("..")).toContainText("120,00");
    await expect(page.getByLabel("Data da compra")).toHaveValue("2026-12-10");
    await expect(page.getByText("Buddemeyer")).toBeVisible();
    await expect(page.getByText("Magalu").first()).toBeVisible();

    // Comprado não aparece na aba Links
    await page.goto("/links");
    await expect(page.getByRole("heading", { name: "Links salvos" })).toBeVisible();
    await expect(page.getByText(bought)).toHaveCount(0);
  });

  test("ambientes: criar fora do escopo, subcategoria e excluir", async ({ page }) => {
    await page.goto("/categorias");
    await page.getByRole("button", { name: "Ambiente" }).click();
    await page.getByRole("dialog").getByLabel("Nome", { exact: true }).fill("[TESTE] Quarto de solteiro");
    await page.getByText("Faz parte do escopo atual").click();
    await page.getByRole("dialog").getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Ambiente criado")).toBeVisible();
    const card = page.locator("article", { hasText: "[TESTE] Quarto de solteiro" });
    await expect(card).toContainText("fora do escopo");
    await card.getByRole("button", { name: /Editar/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByPlaceholder("Nova subcategoria").fill("Cama");
    await expect(page.getByRole("dialog").getByPlaceholder("Nova subcategoria")).toHaveValue("Cama");
    await page.getByRole("dialog").getByRole("button", { name: "Adicionar subcategoria" }).click();
    await expect(page.getByRole("dialog").getByText("Cama", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Excluir ambiente" }).click();
    await page.getByRole("button", { name: "Excluir" }).last().click();
    await expect(page.getByText("Ambiente excluído")).toBeVisible();
    await expect(page.locator("article", { hasText: "[TESTE] Quarto de solteiro" })).toHaveCount(0);
  });

  test("excluir produto pede confirmação", async ({ page }) => {
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await page.getByRole("link", { name: new RegExp(NAME.replace(/[[\]]/g, "\\$&")) }).click();
    await page.getByRole("button", { name: "Excluir produto" }).click();
    await expect(page.getByText("Excluir produto?")).toBeVisible();
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    await page.waitForURL("**/lista");
    await page.goto("/lista?q=" + encodeURIComponent(NAME));
    await expect(page.getByText("Nada por aqui")).toBeVisible();
  });
});
