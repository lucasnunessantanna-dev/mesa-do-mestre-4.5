import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, Sparkles, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallPrompt = Event & { prompt: () => Promise<void> };

export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  async function install() {
    if (prompt) { await prompt.prompt(); setPrompt(null); return; }
    window.alert('Para instalar no celular: abra o menu do navegador e toque em "Adicionar à tela inicial". No iPhone, use Compartilhar → "Adicionar à Tela de Início". No computador (Chrome ou Edge): clique no ícone de instalar na barra de endereço ou no menu → "Instalar Mesa do Mestre".');
  }
  return installed ? null : <Button size="sm" variant="outline" onClick={() => void install()}>Instalar app</Button>;
}

export function MesaAppChrome() {
  const [splash, setSplash] = useState(true);
  const path = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => { const timer = setTimeout(() => setSplash(false), 1300); return () => clearTimeout(timer); }, []);
  return <>
    {splash && <div className="splash" aria-hidden="true"><div className="text-center"><img src="/icon-192.png" alt="" className="mx-auto h-24 w-24 rounded-3xl" /><p className="mt-4 font-display text-xl text-primary">Mesa do Mestre</p><span className="beta-badge mt-2 inline-block">Beta 0.4</span></div></div>}
    <nav className="app-safe-bottom fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-background/95 backdrop-blur-xl sm:hidden" aria-label="Navegação do app">
      <Link to="/mestre" className={`tab-item ${path === "/mestre" || path.startsWith("/campanha/") ? "tab-item-active" : ""}`}><BookOpen className="h-5 w-5" />Campanhas</Link>
      <Link to="/" className={`tab-item ${path === "/" || path.startsWith("/personagens") ? "tab-item-active" : ""}`}><Swords className="h-5 w-5" />Jogar</Link>
      <button disabled className="tab-item opacity-50" title="Em breve"><Sparkles className="h-5 w-5" />Compêndio</button>
    </nav>
  </>;
}