import { describe, expect, it } from "vitest";
import { clansForClass, rarities, withBonus } from "@/lib/clans";
import { characterInput } from "@/lib/room-rules";

const names = (classId: string, rarity: string) => clansForClass(classId).find((r) => r.id === rarity)!.clans.map((c) => c.name);

describe("Rolled clans by rarity", () => {
  it("common clans: Viking for warrior, Bruxo for mage, Caçador for archer", () => {
    expect(names("guerreiro", "comum")).toEqual(["Viking"]);
    expect(names("mago", "comum")).toEqual(["Bruxo"]);
    expect(names("arqueiro", "comum")).toEqual(["Caçador"]);
  });
  it("rare clans: Bardo for warrior, Curandeiro for mage, Druida for archer", () => {
    expect(names("guerreiro", "raro")).toEqual(["Bardo"]);
    expect(names("mago", "raro")).toEqual(["Curandeiro"]);
    expect(names("arqueiro", "raro")).toEqual(["Druida"]);
  });
  it("mythic clans Dragão, Elemental and Vampiro are open to every class", () => {
    for (const c of ["guerreiro", "mago", "arqueiro"]) expect(names(c, "mitico")).toEqual(["Dragão", "Elemental", "Vampiro"]);
  });
  it("rarity chances add up to 100%", () => {
    expect(rarities.reduce((sum, r) => sum + r.chance, 0)).toBe(100);
  });
  it("higher rarity gives a bigger bonus", () => {
    expect(withBonus(100, "comum")).toBeLessThan(withBonus(100, "raro"));
    expect(withBonus(100, "raro")).toBeLessThan(withBonus(100, "mitico"));
  });
  it("the player cannot choose the clan, only the class", () => {
    expect(characterInput.safeParse({ name: "Arion", classId: "arqueiro" }).success).toBe(true);
    expect(characterInput.safeParse({ name: "Arion", classId: "espadachim" }).success).toBe(false);
  });
});
