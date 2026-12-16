import { describe, expect, it } from "vitest";
import { Bath, BedDouble, Blinds, Box, Flame, Microwave, Package, Refrigerator, Waves } from "lucide-react";
import { iconFor } from "@/components/product-icon";

describe("iconFor", () => {
  it("escolhe pelo nome do produto", () => {
    expect(iconFor("Geladeira")).toBe(Refrigerator);
    expect(iconFor("Micro-ondas")).toBe(Microwave);
    expect(iconFor("Air fryer")).toBe(Flame);
    expect(iconFor("Cortina blackout")).toBe(Blinds);
    expect(iconFor("Toalhas de banho")).toBe(Waves);
  });
  it("trata casos do banheiro antes de cama e cortina", () => {
    expect(iconFor("Box de vidro ou cortina de box")).toBe(Bath);
    expect(iconFor("Prateleira ou nicho para o box")).toBe(Box);
    expect(iconFor("Cama box ou base")).toBe(BedDouble);
  });
  it("cai para o ícone do ambiente ou um genérico", () => {
    expect(iconFor("Coisa nova", null, "bed-double")).toBe(BedDouble);
    expect(iconFor("Coisa nova")).toBe(Package);
  });
});

describe("iconFor: área de serviço", () => {
  it("separa escovas de limpeza do porta-escova", async () => {
    const { Brush, Droplets, Shirt } = await import("lucide-react");
    expect(iconFor("Escovas de limpeza")).toBe(Brush);
    expect(iconFor("Porta-escova de dentes")).toBe(Droplets);
    expect(iconFor("Escova de lavar roupa")).toBe(Shirt);
    expect(iconFor("Panos de chão")).toBe(Brush);
  });
});
