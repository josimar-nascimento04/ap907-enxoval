import { expect, test } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("entra com o PIN e a sessão fica salva", async ({ page, context }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);

  await page.getByLabel("Senha de acesso").fill("0000");
  await expect(page.locator("#pin-erro")).toHaveText("Senha incorreta.");

  await page.getByLabel("Senha de acesso").fill(process.env.APP_PIN!);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(/Progresso|Concluído|itens/i).first()).toBeVisible();

  const cookies = await context.cookies();
  const session = cookies.find((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  expect(session?.expires ?? 0).toBeGreaterThan(Date.now() / 1000 + 300 * 24 * 3600);

  const fresh = await context.newPage();
  await fresh.goto("/lista");
  await expect(fresh).toHaveURL(/\/lista/);
});
