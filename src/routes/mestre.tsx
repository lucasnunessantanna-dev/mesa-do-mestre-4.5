import { createFileRoute } from "@tanstack/react-router";
import { MesaExperience } from "@/components/mesa/experience";

export const Route = createFileRoute("/mestre")({
  head: () => ({ meta: [
    { title: "Mesa do Mestre — Caminho do mestre" },
    { name: "description", content: "O espaço do mestre para conduzir aventuras no Mesa do Mestre." },
    { property: "og:title", content: "Mesa do Mestre — Caminho do mestre" },
    { property: "og:description", content: "O espaço do mestre para conduzir aventuras no Mesa do Mestre." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Page,
});

function Page() { return <MesaExperience role="mestre" />; }
