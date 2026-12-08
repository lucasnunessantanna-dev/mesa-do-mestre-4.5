import { describe, expect, it } from "vitest";
import { MAX_PLAYERS, roomCodeSchema, joinInput } from "@/lib/room-rules";

describe("Campaign admission rules", () => {
  it("provides exactly six player seats, excluding the master", () => {
    expect(MAX_PLAYERS).toBe(6);
  });
  it("accepts only a code with four digits, including leading zeroes", () => {
    expect(roomCodeSchema.safeParse("0123").success).toBe(true);
    expect(roomCodeSchema.safeParse("123").success).toBe(false);
    expect(roomCodeSchema.safeParse("12345").success).toBe(false);
    expect(roomCodeSchema.safeParse("12a4").success).toBe(false);
  });
  it("requires a saved character identity before joining", () => {
    expect(joinInput.safeParse({ code: "1234", characterId: "" }).success).toBe(false);
    expect(joinInput.safeParse({ code: "1234", characterId: "b4925ae8-2b12-4f36-9a08-7dbf694e2041" }).success).toBe(true);
  });
});
