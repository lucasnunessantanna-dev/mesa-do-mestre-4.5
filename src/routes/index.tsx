import { createFileRoute } from "@tanstack/react-router";
import { MesaExperience } from "@/components/mesa/experience";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Mesa do Mestre — Como você deseja jogar?" },
    { name: "description", content: "Escolha seu papel no Mesa do Mestre e inicie a jornada como jogador ou mestre." },
    { property: "og:title", content: "Mesa do Mestre — Como você deseja jogar?" },
    { property: "og:description", content: "Escolha seu papel no Mesa do Mestre e inicie a jornada como jogador ou mestre." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Page,
});

function Page() { return <MesaExperience />; }
