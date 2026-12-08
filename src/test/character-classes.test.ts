import { describe, expect, it } from "vitest";
import { characterClasses } from "@/lib/character-classes";

describe("Exported initial character sheet", () => {
  it("starts a warrior with 120 life and 35 mana", () => {
    expect(characterClasses.find((item) => item.id === "guerreiro")).toMatchObject({ hp: 120, mana: 35 });
  });
  it("starts a mage with 70 life and 130 mana", () => {
    expect(characterClasses.find((item) => item.id === "mago")).toMatchObject({ hp: 70, mana: 130 });
  });
  it("starts an archer with 95 life and 65 mana", () => {
    expect(characterClasses.find((item) => item.id === "arqueiro")).toMatchObject({ hp: 95, mana: 65 });
  });
});
