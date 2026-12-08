import { useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BookOpen, Check, Copy, Crown, Plus, Share2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createCampaign, deleteCampaign, deleteCharacter, getCampaign, joinCampaign, leaveCampaign, listCampaigns, listCharacters } from "@/lib/campaigns.functions";
import { MAX_PLAYERS, roomCodeSchema } from "@/lib/room-rules";
import { className } from "@/lib/character-classes";
import { AccountData } from "./data-boundary";
import { useAccount } from "./account";
import { clanLabel } from "@/lib/clans";
import { GameTable } from "./game-table";
import { setPlaying } from "@/lib/campaigns.functions";
import { Dices, Swords } from "lucide-react";
import { rollAttribute } from "@/lib/campaigns.functions";
import { ATTRIBUTE_DIE, attributes, classDiscount, type AttributeId } from "@/lib/attributes";

const charactersQuery = () => queryOptions({ queryKey: ["characters"], queryFn: () => listCharacters() });
const campaignsQuery = () => queryOptions({ queryKey: ["campaigns"], queryFn: () => listCampaigns() });
export { charactersQuery };

export function MasterCampaigns() {
  const [view, setView] = useState<"choice" | "create" | "continue">("choice");
  return <section className="mx-auto mt-8 max-w-4xl lg:max-w-5xl">
    <div className="mb-6 flex items-center gap-3"><Crown className="h-6 w-6 text-primary" /><div><p className="eyebrow !justify-start">Caminho do mestre</p><h2 className="font-display text-2xl">Suas campanhas</h2></div></div>
    {view === "choice" ? <div className="grid gap-4 sm:grid-cols-2">
      <Button variant="outline" className="mesa-button action-card" onClick={() => setView("create")}><Plus className="mb-5 text-primary" /><span className="block font-display text-xl">Criar campanha</span><span className="mt-3 block text-sm text-muted-foreground">Uma nova aventura · 6 jogadores</span></Button>
      <Button variant="outline" className="mesa-button action-card" onClick={() => setView("continue")}><BookOpen className="mb-5 text-primary" /><span className="block font-display text-xl">Continuar campanha</span><span className="mt-3 block text-sm text-muted-foreground">Retome uma mesa já criada</span></Button>
    </div> : <><Button variant="ghost" onClick={() => setView("choice")} className="mb-5"><ArrowLeft />Voltar</Button><AccountData>{view === "create" ? <CreateCampaignForm /> : <CampaignList masterOnly />}</AccountData></>}
  </section>;
}
function CreateCampaignForm() {
  const [name, setName] = useState("");
  const navigate = useNavigate();
  const client = useQueryClient();
  const create = useServerFn(createCampaign);
  const mutation = useMutation({ mutationFn: () => create({ data: { name } }), onSuccess: async (id) => { await client.invalidateQueries({ queryKey: ["campaigns"] }); await navigate({ to: "/campanha/$id", params: { id } }); }, onError: (e) => toast.error(e.message) });
  return <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="max-w-lg space-y-5"><h3 className="font-display text-xl">Nova campanha</h3><label className="field-label" htmlFor="campaign-name">Nome da campanha</label><input id="campaign-name" className="field-input" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} /><p className="text-sm text-muted-foreground">6 vagas de jogador + o mestre</p><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Criando…" : "Criar sala"}<Plus /></Button></form>;
}
function CampaignList({ masterOnly = false }: { masterOnly?: boolean }) {
  const { playerId } = useAccount();
  const { data } = useSuspenseQuery(campaignsQuery());
  const rooms = masterOnly ? data.filter((r) => r.master_id === playerId) : data;
  return <div className="space-y-4"><h3 className="font-display text-xl">{masterOnly ? "Continuar campanha" : "Minhas campanhas"}</h3>{rooms.length === 0 ? <p className="py-6 text-muted-foreground">Nenhuma campanha por aqui.</p> : <div className="grid gap-3 sm:grid-cols-2">{rooms.map((room) => <Button asChild variant="outline" className="mesa-button action-card" key={room.id}><Link to="/campanha/$id" params={{ id: room.id }}><span className="block break-words font-display text-lg">{room.name}</span><span className="mt-3 block text-xs text-primary">{room.master_id === playerId ? "Mestre" : "Jogador"} · Código {room.code}</span></Link></Button>)}</div>}</div>;
}
export function SavedCharacters() { return <AccountData><CharacterGallery /></AccountData>; }
function CharacterGallery() {
  const { data } = useSuspenseQuery(charactersQuery());
  // A shared invite link (/personagens?codigo=1234) pre-fills the join code.
  const { codigo } = useSearch({ from: "/personagens" });
  const [selected, setSelected] = useState("");
  const [code, setCode] = useState(() => codigo ?? "");
  const navigate = useNavigate();
  const client = useQueryClient();
  const join = useServerFn(joinCampaign);
  const remove = useServerFn(deleteCharacter);
  const removal = useMutation({ mutationFn: (id: string) => remove({ data: { id } }), onSuccess: async (_r, id) => { if (selected === id) setSelected(""); await client.invalidateQueries({ queryKey: ["characters"] }); await client.invalidateQueries({ queryKey: ["campaigns"] }); toast.success("Personagem excluído."); }, onError: (e) => toast.error(e.message) });
  const mutation = useMutation({ mutationFn: () => join({ data: { code, characterId: selected } }), onSuccess: async (id) => { await client.invalidateQueries({ queryKey: ["campaigns"] }); await navigate({ to: "/campanha/$id", params: { id } }); }, onError: (e) => toast.error(e.message) });
  return <div className="space-y-8 p-5 sm:p-7">
    {data.length > 0 && <Button asChild variant="outline"><Link to="/personagens/novo"><Plus />Criar outro personagem</Link></Button>}
    {data.length === 0 ? <div className="py-6 text-center"><BookOpen className="mx-auto mb-5 text-primary"/><h3 className="font-display text-xl">Nenhum personagem por aqui</h3><Button asChild className="mt-5"><Link to="/personagens/novo">Criar meu personagem</Link></Button></div> : <>
    <div className="grid gap-3 sm:grid-cols-2">{data.map((hero) => <div key={hero.id}><div className="relative"><Button variant="outline" aria-pressed={selected === hero.id} className={`mesa-button action-card w-full ${selected === hero.id ? "border-primary bg-accent/20" : ""}`} onClick={() => setSelected(hero.id)}><span className="flex items-center justify-between gap-2"><span className="break-words font-display text-xl">{hero.name}</span>{selected === hero.id && <Check className="text-primary" />}</span><span className="mt-2 block text-sm text-muted-foreground">{className(hero.class_id)} · {clanLabel(hero.clan)} · Vida {hero.hp} · Mana {hero.mana}</span></Button><Button type="button" size="icon" variant="ghost" className="absolute right-2 bottom-2 text-muted-foreground hover:text-destructive" aria-label={`Excluir ${hero.name}`} title="Excluir personagem" disabled={removal.isPending} onClick={() => { if (window.confirm(`Excluir ${hero.name}? Ele também sai das campanhas.`)) removal.mutate(hero.id); }}><Trash2 /></Button></div><HeroAttributes hero={hero} /></div>)}</div>
    <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-end"><div className="min-w-0 flex-1"><label htmlFor="join-code" className="field-label">Código da sala</label><input id="join-code" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="0000" className="field-input room-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} /></div><Button type="submit" disabled={!selected || !roomCodeSchema.safeParse(code).success || mutation.isPending}>{mutation.isPending ? "Entrando…" : "Entrar na campanha"}<Users /></Button></form>
    </>}
    <CampaignList />
  </div>;
}
type Hero = { id: string; name: string; class_id: string } & Record<AttributeId, number | null>;
// Each attribute is rolled once by the player: one die minus the class discount.
function HeroAttributes({ hero }: { hero: Hero }) {
  const client = useQueryClient();
  const roll = useServerFn(rollAttribute);
  // The die face of the most recent roll, kept so the player sees the actual result.
  const [lastRoll, setLastRoll] = useState<Partial<Record<AttributeId, number>>>({});
  const rolling = useMutation({
    mutationFn: (attr: AttributeId) => roll({ data: { characterId: hero.id, attr } }),
    onSuccess: async (r, attr) => {
      const label = attributes.find((a) => a.id === attr)?.name ?? attr;
      toast.success(`${label} de ${hero.name}: tirou ${r.roll} no dado, −${r.penalty} da classe = ${r.value}.`);
      setLastRoll((prev) => ({ ...prev, [attr]: r.roll }));
      await client.invalidateQueries({ queryKey: ["characters"] });
    },
    onError: async (e) => { toast.error(e.message); await client.invalidateQueries({ queryKey: ["characters"] }); },
  });
  const pending = attributes.some((a) => hero[a.id] === null);
  return <div className="attr-board mt-2" aria-label={`Atributos de ${hero.name}`}>
    <p className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">{pending ? `Atributos · role um dado de ${ATTRIBUTE_DIE} lados para cada um (só uma vez)` : "Atributos"}</p>
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{attributes.map((a) => {
      const value = hero[a.id];
      const die = lastRoll[a.id];
      const discount = classDiscount(hero.class_id, a.id);
      return <li key={a.id} className={`attr-tile ${value !== null ? "attr-tile-set" : ""}`}>
        <span className="attr-tile-name">{a.name}</span>
        {value === null ? <>
          <span className="attr-tile-pen">d{ATTRIBUTE_DIE} −{discount}</span>
          <Button type="button" size="sm" variant="outline" className="h-7 shrink-0 px-2" disabled={rolling.isPending} aria-label={`Rolar ${a.name} de ${hero.name}`} onClick={() => rolling.mutate(a.id)}><Dices />{rolling.isPending ? "Rolando…" : "Rolar"}</Button>
        </> : <>
          {die !== null && die !== undefined ? <span className="attr-tile-die" title={`Dado: ${die} − ${discount}`}><span className="attr-tile-die-face">{die}</span><span className="attr-tile-pen">−{discount}</span></span> : <span className="attr-tile-pen">−{discount} da classe</span>}
          <span className="attr-tile-value">{value}</span>
        </>}
      </li>;
    })}</ul>
  </div>;
}
export function CampaignRoom({ id }: { id: string }) { return <main className="mx-auto max-w-4xl px-5 py-10 lg:max-w-7xl"><AccountData><Room id={id} /></AccountData></main>; }
function Room({ id }: { id: string }) {
  const { data: room } = useSuspenseQuery({ queryKey: ["campaign", id], queryFn: () => getCampaign({ data: { id } }), refetchInterval: 3000, retry: false });
  const navigate = useNavigate();
  const client = useQueryClient();
  const leave = useServerFn(leaveCampaign);
  const removeRoom = useServerFn(deleteCampaign);
  const removal = useMutation({ mutationFn: () => removeRoom({ data: { id } }), onSuccess: async () => { client.removeQueries({ queryKey: ["campaign", id] }); await client.invalidateQueries({ queryKey: ["campaigns"] }); toast.success("Campanha excluída."); await navigate({ to: "/mestre" }); }, onError: (e) => toast.error(e.message) });
  const mutation = useMutation({ mutationFn: () => leave({ data: { id } }), onSuccess: async () => { await client.invalidateQueries({ queryKey: ["campaigns"] }); client.removeQueries({ queryKey: ["campaign", id] }); await navigate({ to: "/personagens" }); }, onError: (e) => toast.error(e.message) });
  async function copy() { try { await navigator.clipboard.writeText(room.code); toast.success("Código copiado."); } catch { toast.error("Não foi possível copiar. Código: " + room.code); } }
  const inviteText = `Entre na campanha "${room.name}" no Mesa do Mestre. Código ${room.code}.`;
  async function share() {
    const url = `${window.location.origin}/personagens?codigo=${room.code}`;
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: "Mesa do Mestre", text: inviteText, url }); return; }
      catch (error) { if ((error as DOMException)?.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(`${inviteText} ${url}`); toast.success("Convite copiado. Cole no chat do seu grupo."); }
    catch { toast.error("Não foi possível compartilhar. Código: " + room.code); }
  }
  const start = useServerFn(setPlaying);
  const starting = useMutation({ mutationFn: () => start({ data: { id, playing: true } }), onSuccess: () => client.invalidateQueries({ queryKey: ["campaign", id] }), onError: (e) => toast.error(e.message) });
  if (room.status === "playing") return <GameTable room={room} />;
  return <div>
    <Button asChild variant="ghost" className="mb-8"><Link to={room.isMaster ? "/mestre" : "/personagens"}><ArrowLeft />{room.isMaster ? "Minhas campanhas" : "Meus personagens"}</Link></Button>
    <p className="eyebrow !justify-start">{room.isMaster ? "Mesa do mestre" : "Sua aventura"}</p>
    <h1 className="mt-2 break-words font-display text-3xl">{room.name}</h1>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-6"><div><p className="text-xs uppercase text-muted-foreground">Código da sala</p><div className="mt-2 flex flex-wrap items-center gap-3"><strong className="room-code font-display text-4xl text-primary">{room.code}</strong><Button size="icon" variant="outline" title="Copiar código" aria-label="Copiar código" onClick={() => void copy()}><Copy /></Button><Button size="sm" variant="outline" className="gap-2" title="Compartilhar sala" onClick={() => void share()}><Share2 />Compartilhar</Button></div></div><div className="flex items-center gap-2 text-primary"><Users />{room.players.length}/{MAX_PLAYERS} jogadores</div></div>
    <h2 className="mt-8 font-display text-xl">Jogadores da campanha</h2>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: MAX_PLAYERS }, (_, index) => { const player = room.players[index]; return <div key={player?.id ?? index} className={`min-h-36 rounded-lg border p-5 ${player ? "border-primary/50 bg-card" : "border-dashed border-border"}`}>{player ? <><p className="break-words font-display text-lg">{player.character_name}</p><p className="mt-2 text-sm text-primary">{className(player.class_id)} · {clanLabel(player.clan)}</p><p className="mt-4 text-xs text-muted-foreground">Vida {player.hp} · Mana {player.mana}</p></> : <><Users className="mb-4 text-muted-foreground"/><p className="text-sm text-muted-foreground">Vaga {index + 1} · Aguardando jogador</p></>}</div>; })}</div>
    {room.isMaster
      ? <div className="mt-8 flex flex-wrap gap-3"><Button disabled={starting.isPending} onClick={() => starting.mutate()}><Swords />Jogar</Button><Button asChild variant="outline"><Link to="/mestre">Sair da sala</Link></Button><Button variant="destructive" disabled={removal.isPending} onClick={() => { if (window.confirm(`Excluir a campanha "${room.name}"? Todos os jogadores sairão da sala.`)) removal.mutate(); }}><Trash2 />Excluir campanha</Button></div>
      : <><p className="mt-8 text-sm text-muted-foreground">Quando o mestre clicar em Jogar, você entra na mesa automaticamente.</p><Button variant="outline" className="mt-4" disabled={mutation.isPending} onClick={() => mutation.mutate()}>Sair da sala</Button></>}
  </div>;
}
