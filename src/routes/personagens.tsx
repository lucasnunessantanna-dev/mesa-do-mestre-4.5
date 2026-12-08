import { createFileRoute } from "@tanstack/react-router";
import { MesaExperience } from "@/components/mesa/experience";
import { inviteCode } from "@/lib/room-rules";

export const Route = createFileRoute("/personagens")({
  // A shared invite link arrives as /personagens?codigo=1234. Always return the key so a raw
  // URL value (the router JSON-parses ?codigo=4882 into a number) is replaced, not merged in.
  validateSearch: (search: Record<string, unknown>): { codigo?: string } => ({ codigo: inviteCode(search["codigo"]) }),
  head: () => ({ meta: [
    { title: "Mesa do Mestre — Seus personagens" },
    { name: "description", content: "Escolha um aventureiro para continuar sua jornada no Mesa do Mestre." },
    { property: "og:title", content: "Mesa do Mestre — Seus personagens" },
    { property: "og:description", content: "Escolha um aventureiro para continuar sua jornada no Mesa do Mestre." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Page,
});

function Page() { return <MesaExperience playerView="saved" />; }
