import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const requirePlaySession = createMiddleware({ type: "function" }).server(async ({ next }) => {
  setResponseHeader("Cache-Control", "no-store");
  type PlaySession = { guestToken: string; userId: string; supabase: null } | { guestToken: null; userId: string; supabase: SupabaseClient<Database> };
  const context = await (async (): Promise<PlaySession> => {
  const { guestToken, guestAction } = await import("./guest.server");
  const { guestIdentitySchema } = await import("./guest-rules");
  const token = guestToken();
  if (token) {
    const identity = guestIdentitySchema.parse(await guestAction(token, "identity"));
    return { guestToken: token, userId: identity.id, supabase: null };
  }
  const header = getRequestHeader("authorization");
  if (!header?.startsWith("Bearer ")) throw new Error("Entre na sua conta ou jogue como convidado.");
  const bearer = header.slice(7);
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Não foi possível conectar ao jogo.");
  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: header }, fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await supabase.auth.getClaims(bearer);
  if (error || !data?.claims.sub) throw new Error("Sua sessão expirou. Entre novamente.");
  return { guestToken: null, userId: data.claims.sub, supabase };
  })();
  return next({ context });
});