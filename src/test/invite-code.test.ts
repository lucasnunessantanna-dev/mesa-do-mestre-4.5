import { describe, expect, it } from "vitest";
import { inviteCode } from "@/lib/room-rules";

describe("invite code from a shared link", () => {
  it("keeps a plain 4-digit code", () => {
    expect(inviteCode("4821")).toBe("4821");
  });

  it("drops digits beyond four", () => {
    expect(inviteCode("4821993")).toBe("4821");
  });

  it("removes non digits", () => {
    expect(inviteCode("48-2a1")).toBe("4821");
  });

  it("accepts the number the router parses out of ?codigo=4882", () => {
    expect(inviteCode(4882)).toBe("4882");
    expect(inviteCode(4882993)).toBe("4882");
  });

  it("returns empty for a missing or unusable code", () => {
    expect(inviteCode(undefined)).toBe("");
    expect(inviteCode(null)).toBe("");
    expect(inviteCode("")).toBe("");
    expect(inviteCode(Number.NaN)).toBe("");
    expect(inviteCode({})).toBe("");
  });

  it("returns empty for a code with no digits", () => {
    expect(inviteCode("abcd")).toBe("");
  });
});
