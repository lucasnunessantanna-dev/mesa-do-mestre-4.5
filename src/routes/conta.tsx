import { createFileRoute } from "@tanstack/react-router";
import { AccountData } from "@/components/mesa/data-boundary";
export const Route = createFileRoute("/conta")({head: () => ({meta:[{title:"Mesa do Mestre — Sua conta"},{name:"description",content:"Sua conta no Mesa do Mestre."},{property:"og:title",content:"Mesa do Mestre — Sua conta"},{property:"og:description",content:"Sua conta no Mesa do Mestre."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),component:Page});
function Page() {return <AccountData><p className="py-8 text-center">Você está conectado.</p></AccountData>;}
