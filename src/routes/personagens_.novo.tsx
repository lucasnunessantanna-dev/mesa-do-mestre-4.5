import { createFileRoute } from "@tanstack/react-router";
import { MesaExperience } from "@/components/mesa/experience";

export const Route = createFileRoute("/personagens_/novo")({
  head: () => ({ meta: [
    { title: "Mesa do Mestre — Novo personagem" },
    { name: "description", content: "Escolha Guerreiro, Mago ou Arqueiro e acompanhe a ficha inicial do seu aventureiro." },
    { property: "og:title", content: "Mesa do Mestre — Novo personagem" },
    { property: "og:description", content: "Escolha Guerreiro, Mago ou Arqueiro e acompanhe a ficha inicial do seu aventureiro." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Page,
});

function Page() { return <MesaExperience playerView="create" />; }
