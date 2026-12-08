import { describe, expect, it } from "vitest";
import { BACKPACK_SLOTS, equipmentFor } from "@/lib/equipment";

const labels = (c: string, k: string) => equipmentFor(c).filter((s) => s.kind === k).map((s) => s.label);

describe("equipamento", () => {
  it("mochila tem 6 slots", () => expect(BACKPACK_SLOTS).toBe(6));
  it("guerreiro: 2 armas e capacete/peitoral/calça", () => {
    expect(labels("guerreiro", "arma")).toEqual(["Arma 1", "Arma 2"]);
    expect(labels("guerreiro", "armadura")).toEqual(["Capacete", "Peitoral", "Calça"]);
  });
  it("mago: cajado e orbe, chapéu e manto com calça ligada ao manto", () => {
    expect(labels("mago", "arma")).toEqual(["Cajado", "Orbe"]);
    expect(equipmentFor("mago").find((s) => s.id === "calca")?.linkedTo).toBe("manto");
  });
  it("arqueiro: arco e flecha, tiara no lugar do capacete", () => {
    expect(labels("arqueiro", "arma")).toEqual(["Arco", "Flecha"]);
    expect(labels("arqueiro", "armadura")).toEqual(["Tiara", "Peitoral", "Calça"]);
  });
});
