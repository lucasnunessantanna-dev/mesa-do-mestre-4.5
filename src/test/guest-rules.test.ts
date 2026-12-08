import { describe, expect, it } from "vitest";
import { guestIdentitySchema, guestTokenSchema } from "@/lib/guest-rules";

describe("Guest session boundary", () => {
  it("requires an opaque 256-bit session credential instead of a room code or player ID", () => {
    expect(guestTokenSchema.safeParse("a".repeat(64)).success).toBe(true);
    expect(guestTokenSchema.safeParse("1234").success).toBe(false);
    expect(guestTokenSchema.safeParse("b4925ae8-2b12-4f36-9a08-7dbf694e2041").success).toBe(false);
    expect(guestTokenSchema.safeParse("a".repeat(63)).success).toBe(false);
  });
  it("requires a verified identity for guests to own characters and join campaigns", () => {
    expect(guestIdentitySchema.safeParse({ id: "b4925ae8-2b12-4f36-9a08-7dbf694e2041" }).success).toBe(true);
    expect(guestIdentitySchema.safeParse({ id: "" }).success).toBe(false);
  });
});