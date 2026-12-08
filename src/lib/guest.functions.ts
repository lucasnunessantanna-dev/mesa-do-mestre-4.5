import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, getRequestIP, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { guestIdentitySchema } from "./guest-rules";

export const getGuestSession = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const { guestToken, guestAction } = await import("./guest.server");
  const token = guestToken();
  if (!token) return null;
  try { return guestIdentitySchema.parse(await guestAction(token, "identity")); }
  catch { return null; }
});
export const startGuestSession = createServerFn({ method: "POST" }).handler(async () => {
  const { guestToken, guestAction, hashToken, GUEST_COOKIE } = await import("./guest.server");
  const existing = guestToken();
  if (existing) {
    try { return guestIdentitySchema.parse(await guestAction(existing, "identity")); }
    catch { /* Expired sessions receive a new identity, never somebody else's. */ }
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("create_guest_session", { p_hash: await hashToken(token), p_rate_key: await hashToken(getRequestIP({ xForwardedFor: true }) ?? "unknown") });
  if (result.error) throw new Error("Não foi possível entrar como convidado agora. Tente mais tarde.");
  const identity = guestIdentitySchema.parse({ id: result.data });
  setCookie(GUEST_COOKIE, token, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return identity;
});
export const endGuestSession = createServerFn({ method: "POST" }).handler(async () => {
  const { guestToken, guestAction, GUEST_COOKIE } = await import("./guest.server");
  const token = guestToken();
  if (token) await guestAction(token, "end");
  deleteCookie(GUEST_COOKIE, { path: "/" });
  return true;
});