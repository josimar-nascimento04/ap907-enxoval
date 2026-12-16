import { describe, expect, it } from "vitest";
import { brandFromTitle, modelFromTitle, parseProductHtml, storeFromUrl } from "../link-parser";

describe("storeFromUrl", () => {
  it("reconhece lojas conhecidas", () => {
    expect(storeFromUrl("https://www.amazon.com.br/dp/B0ABC")).toBe("Amazon");
    expect(storeFromUrl("https://produto.mercadolivre.com.br/MLB-123")).toBe("Mercado Livre");
    expect(storeFromUrl("https://www.magazineluiza.com.br/air-fryer/p/123")).toBe("Magalu");
  });
  it("usa o domínio para lojas desconhecidas", () => {
    expect(storeFromUrl("https://www.lojadacasa.com.br/x")).toBe("Lojadacasa");
  });
});

describe("parseProductHtml", () => {
  it("lê JSON-LD Product", () => {
    const html = `<html><head><title>x</title>
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Fritadeira Air Fryer Mondial AFN-50-BI 5L","brand":{"@type":"Brand","name":"Mondial"},"model":"AFN-50-BI","offers":{"@type":"Offer","price":"399.90","priceCurrency":"BRL"}}</script>
      </head></html>`;
    const info = parseProductHtml(html, "https://www.magazineluiza.com.br/p/1");
    expect(info).toMatchObject({ store: "Magalu", brand: "Mondial", model: "AFN-50-BI", price: 399.9 });
  });

  it("lê @graph e preço em formato brasileiro nas meta tags", () => {
    const html = `<script type="application/ld+json">{"@graph":[{"@type":"WebPage"},{"@type":"Product","name":"Liquidificador Philips Walita RI2240","brand":"Philips Walita"}]}</script>
      <meta property="product:price:amount" content="1.299,90">`;
    const info = parseProductHtml(html, "https://www.casasbahia.com.br/x");
    expect(info.brand).toBe("Philips Walita");
    expect(info.model).toBe("RI2240");
    expect(info.price).toBe(1299.9);
  });

  it("cai para og:title e deduz marca e modelo", () => {
    const html = `<meta property="og:title" content="Fritadeira Elétrica Sem Óleo 5L Preta 127V Mondial AFN-50">`;
    const info = parseProductHtml(html, "https://www.amazon.com.br/dp/B0");
    expect(info.brand).toBe("Mondial");
    expect(info.model).toBe("AFN-50");
    expect(info.price).toBeNull();
  });
});

describe("heurísticas", () => {
  it("prefere a marca mais específica", () => {
    expect(brandFromTitle("Cafeteira Philips Walita HD7447")).toBe("Philips Walita");
  });
  it("ignora medidas ao procurar modelo", () => {
    expect(modelFromTitle("Smart TV 55 Polegadas 4K LG 55UR8750", "LG")).toBe("55UR8750");
    expect(modelFromTitle("Panela 20cm 5L 127V", null)).toBeNull();
  });
});
