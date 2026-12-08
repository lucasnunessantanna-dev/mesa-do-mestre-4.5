import { getCookie, getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { guestTokenSchema } from "./guest-rules";
import type { Json } from "@/integrations/supabase/types";

export const GUEST_COOKIE = "mesa_guest";
export async function hashToken(token: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), (value) => value.toString(16).padStart(2, "0")).join("");
}
export function guestToken() {
  // A present account credential must always be validated, never downgraded to guest.
  if (getRequestHeader("authorization")) return null;
  const parsed = guestTokenSchema.safeParse(getCookie(GUEST_COOKIE));
  return parsed.success ? parsed.data : null;
}
export async function guestAction(token: string, action: string, data: Json = {}) {
  if (!guestTokenSchema.safeParse(token).success) throw new Error("Sessão de convidado inválida.");
  setResponseHeader("Cache-Control", "no-store");
  // This privileged RPC verifies the hashed session before any access or write.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("guest_action", { p_hash: await hashToken(token), p_action: action, p_data: data });
  if (result.error) throw new Error(action === "room" ? "Campanha não encontrada ou sem acesso." : "Não foi possível continuar como convidado. Tente entrar novamente.");
  return result.data;
}