import { createFileRoute } from "@tanstack/react-router";
import { CampaignRoom } from "@/components/mesa/campaigns";
export const Route = createFileRoute("/campanha/$id")({head: () => ({meta:[{title:"Mesa do Mestre — Sala da campanha"},{name:"description",content:"Sala da campanha no Mesa do Mestre."},{property:"og:title",content:"Mesa do Mestre — Sala da campanha"},{property:"og:description",content:"Sala da campanha no Mesa do Mestre."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),component:Page});
function Page() {return <CampaignRoom id={Route.useParams().id} />;}
