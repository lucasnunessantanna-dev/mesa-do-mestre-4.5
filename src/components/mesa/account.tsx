import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getGuestSession, startGuestSession, endGuestSession } from "@/lib/guest.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AccountContext = createContext<{ user: User | null; guest: { id: string } | null; playerId: string | null; loading: boolean; enterGuest: () => Promise<void>; exitGuest: () => Promise<void> }>({ user: null, guest: null, playerId: null, loading: true, enterGuest: async () => {}, exitGuest: async () => {} });
export const useAccount = () => useContext(AccountContext);
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [guest, setGuest] = useState<{ id: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();
  const startGuest = useServerFn(startGuestSession);
  const endGuest = useServerFn(endGuestSession);
  async function enterGuest() {
    await queryClient.cancelQueries();
    queryClient.clear();
    setGuest(await startGuest());
    await router.invalidate();
  }
  async function exitGuest() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await endGuest();
    setGuest(null);
    await router.invalidate();
  }
  useEffect(() => {
    let alive = true;
    void Promise.all([supabase.auth.getUser(), getGuestSession()]).then(([{ data }, session]) => { if (alive) { setUser(data.user); setGuest(session); setLoading(false); } }).catch(() => { if (alive) setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") queryClient.clear();
      setUser(session?.user ?? null);
      setLoading(false);
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [queryClient, router]);
  return <AccountContext value={{ user, guest, playerId: user?.id ?? guest?.id ?? null, loading, enterGuest, exitGuest }}>{children}</AccountContext>;
}
export function SignInPrompt() {
  const [busy, setBusy] = useState(false);
  const { enterGuest } = useAccount();
  const navigate = useNavigate();
  async function playGuest() {
    setBusy(true);
    try { await enterGuest(); if (window.location.pathname === "/conta") await navigate({ to: "/" }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível entrar como convidado."); }
    finally { setBusy(false); }
  }
  async function signIn(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) toast.error("Não foi possível entrar. Tente novamente.");
    } catch { toast.error("Não foi possível entrar. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-sm py-8 text-center">
    <LogIn className="mx-auto mb-4 h-7 w-7 text-primary" />
    <h2 className="font-display text-xl">Sua conta de aventureiro</h2>
    <p className="my-4 text-sm text-muted-foreground">Entre para guardar seus personagens e participar das campanhas.</p>
    <div className="grid gap-3">
      <Button variant="outline" className="google-sign-in" disabled={busy} onClick={() => void signIn("google")}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continuar com Google
      </Button>
      <Button variant="outline" className="h-10" disabled={busy} onClick={() => void signIn("lovable")}><LovableMark />Continuar com Lovable</Button>
      <div className="my-1 border-t border-border" />
      <Button disabled={busy} onClick={() => void playGuest()}><UserRound />Jogar como convidado</Button>
      <p className="text-xs leading-5 text-muted-foreground">Sem cadastro. Seus personagens ficam ligados a este navegador; sair do modo convidado ou limpar os dados encerra esse acesso.</p>
    </div>
  </div>;
}
export function AccountButton() {
  const { user, guest, loading, exitGuest } = useAccount();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    if (user) await supabase.auth.signOut();
    else await exitGuest();
    await navigate({ to: "/conta", replace: true });
  }
  return user || guest ? <div className="flex items-center gap-2">{!user && <span className="text-xs text-primary">Convidado</span>}<Button variant="outline" size="icon" title={user ? "Sair da conta" : "Sair do modo convidado"} aria-label={user ? "Sair da conta" : "Sair do modo convidado"} onClick={() => void signOut().catch(() => toast.error("Não foi possível sair. Tente novamente."))}><LogOut /></Button></div> : <Button variant="outline" size="icon" disabled={loading} title="Entrar na conta" aria-label="Entrar na conta" onClick={() => void navigate({ to: "/conta" })}><LogIn /></Button>;
}
