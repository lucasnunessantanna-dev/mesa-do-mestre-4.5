import { describe, expect, it } from "vitest";
import { ITEM_NAME_MAX, MASTER_TEXT_MAX, VITAL_MAX, giveItemInput, itemInput, noteInput, sceneInput, vitalsInput } from "@/lib/room-rules";

const id = "3f2c1b7e-6f0a-4c1d-9a55-0b8f2f6f9a10";
describe("master editing tool", () => {
  it("keeps a note private unless the master chooses to share it", () => {
    expect(noteInput.safeParse({ playerId: id, text: "segredo" }).success).toBe(false);
    expect(noteInput.parse({ playerId: id, text: "segredo", shared: false }).shared).toBe(false);
  });
  it("limits scene and note text", () => {
    expect(sceneInput.safeParse({ id, text: "a".repeat(MASTER_TEXT_MAX) }).success).toBe(true);
    expect(sceneInput.safeParse({ id, text: "a".repeat(MASTER_TEXT_MAX + 1) }).success).toBe(false);
    expect(noteInput.safeParse({ playerId: id, text: "a".repeat(MASTER_TEXT_MAX + 1), shared: true }).success).toBe(false);
  });
  it("needs a name for an item and keeps it short", () => {
    expect(itemInput.safeParse({ id, name: "   " }).success).toBe(false);
    expect(itemInput.parse({ id, name: " Espada de lava " }).name).toBe("Espada de lava");
    expect(itemInput.safeParse({ id, name: "a".repeat(ITEM_NAME_MAX + 1) }).success).toBe(false);
  });
  it("lets the master give an item to a player or take it back", () => {
    expect(giveItemInput.safeParse({ itemId: id, playerId: id }).success).toBe(true);
    expect(giveItemInput.safeParse({ itemId: id, playerId: null }).success).toBe(true);
    expect(giveItemInput.safeParse({ itemId: id }).success).toBe(false);
  });
  it("lets the master make a character lose or gain life or mana, never by zero", () => {
    expect(vitalsInput.safeParse({ playerId: id, stat: "hp", delta: -10 }).success).toBe(true);
    expect(vitalsInput.safeParse({ playerId: id, stat: "mana", delta: 25 }).success).toBe(true);
    expect(vitalsInput.safeParse({ playerId: id, stat: "hp", delta: 0 }).success).toBe(false);
    expect(vitalsInput.safeParse({ playerId: id, stat: "coins", delta: 5 }).success).toBe(false);
    expect(vitalsInput.safeParse({ playerId: id, stat: "hp", delta: -(VITAL_MAX + 1) }).success).toBe(false);
  });
});
