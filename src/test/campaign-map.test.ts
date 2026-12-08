import { describe, expect, it } from "vitest";
import { PLACES, nearestPlace } from "@/components/mesa/campaign-map";

describe("campaign map", () => {
  it("has exactly the four new places", () => {
    expect(PLACES.map((p) => p.name)).toEqual(["Cavernas Escaldantes", "Geleiras Flutuantes", "Bosque do Trevo", "Brejo do Suspiro"]);
  });
  it("names the closest place to the party", () => {
    expect(nearestPlace(80, 78).name).toBe("Brejo do Suspiro");
    expect(nearestPlace(18, 72).name).toBe("Bosque do Trevo");
  });
});
