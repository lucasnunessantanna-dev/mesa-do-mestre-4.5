import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({ cookie: "a".repeat(64), authorization: null as string | null }));
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: () => request.cookie,
  getRequestHeader: () => request.authorization,
  setResponseHeader: vi.fn(),
}));
import { guestAction, guestToken } from "@/lib/guest.server";

describe("Guest authentication", () => {
  beforeEach(() => { request.cookie = "a".repeat(64); request.authorization = null; });
  it("allows the guest session without account login", () => {
    expect(guestToken()).toBe("a".repeat(64));
  });
  it("never substitutes a guest session for a supplied account credential", () => {
    request.authorization = "Bearer invalid";
    expect(guestToken()).toBeNull();
  });
  it("rejects forged guest IDs and room codes before private data access", async () => {
    request.cookie = "1234";
    expect(guestToken()).toBeNull();
    await expect(guestAction("1234", "room", {})).rejects.toThrow("Sessão de convidado inválida.");
  });
});