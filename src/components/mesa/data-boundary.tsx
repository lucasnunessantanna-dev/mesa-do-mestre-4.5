import { Component, Suspense, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useAccount, SignInPrompt } from "./account";
class DataError extends Component<{ children: ReactNode; reset: () => void }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override render() { return this.state.error ? <div className="py-8 text-center"><p role="alert" className="mb-4 text-destructive">{this.state.error.message}</p><Button variant="outline" onClick={() => { this.props.reset(); this.setState({ error: null }); }}>Tentar novamente</Button></div> : this.props.children; }
}
function SignedContent({ children }: { children: ReactNode }) {
  const { playerId, loading } = useAccount();
  if (loading) return <p className="p-8 text-center text-muted-foreground">Carregando sua conta…</p>;
  if (!playerId) return <SignInPrompt />;
  return <QueryErrorResetBoundary>{({ reset }) => <DataError reset={reset}><Suspense fallback={<p className="p-8 text-center text-muted-foreground">Carregando…</p>}>{children}</Suspense></DataError>}</QueryErrorResetBoundary>;
}
export function AccountData({ children }: { children: ReactNode }) { return <ClientOnly fallback={<p className="p-8 text-center text-muted-foreground">Carregando…</p>}><SignedContent>{children}</SignedContent></ClientOnly>; }
