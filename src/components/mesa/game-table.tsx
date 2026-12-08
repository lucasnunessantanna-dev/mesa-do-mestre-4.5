import { useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Backpack, BookOpen, Crown, Dices, Feather, ScrollText, Flag, Heart, Plus, Sparkles, X, Swords, Map as MapIcon, Users } from "lucide-react";
import { CampaignMap, PLACES, nearestPlace } from "./campaign-map";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addItem, adjustVitals, deleteItem, giveItem, moveParty, rollDice, saveBackstory, saveMasterNote, saveScene, setPlaying } from "@/lib/campaigns.functions";
import { DICE_SIDES, ITEM_NAME_MAX, MASTER_TEXT_MAX, VITAL_MAX } from "@/lib/room-rules";
import { className } from "@/lib/character-classes";
import { clanLabel } from "@/lib/clans";
import { useAccount } from "./account";
import { BACKPACK_SLOTS, equipmentFor } from "@/lib/equipment";

type Player = { id: string; user_id: string; character_name: string; class_id: string; hp: number; mana: number; clan: string | null; backstory: string };
type Roll = { id: string; roller_name: string; dice: number; sides: number; results: number[]; total: number };
type Note = { player_id: string; body: string; shared: boolean };
type Item = { id: string; player_id: string | null; name: string };
type Room = { id: string; name: string; isMaster: boolean; map_x: number; map_y: number; players: Player[]; rolls: Roll[]; scene: string; notes: Note[]; items: Item[] };


export function GameTable({ room }: { room: Room }) {
  const { playerId } = useAccount();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["campaign", room.id] });
  const move = useServerFn(moveParty);
  const stop = useServerFn(setPlaying);
  // Show the party at the new spot right away; the server answer confirms or corrects it.
  const moving = useMutation({ mutationFn: (p: { x: number; y: number }) => move({ data: { id: room.id, ...p } }), onMutate: async (p) => { await client.cancelQueries({ queryKey: ["campaign", room.id] }); client.setQueryData(["campaign", room.id], (old: Room | undefined) => old && { ...old, map_x: p.x, map_y: p.y }); }, onSettled: refresh, onError: (e) => toast.error(e.message) });
  const ending = useMutation({ mutationFn: () => stop({ data: { id: room.id, playing: false } }), onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const me = room.players.find((p) => p.user_id === playerId);
  const here = nearestPlace(room.map_x, room.map_y);
  const myNote = me && room.notes.find((n) => n.player_id === me.id && n.shared && n.body);

  return <div className="enter">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-card/60 p-4 backdrop-blur">
      <Button asChild variant="ghost" className="mesa-button"><Link to={room.isMaster ? "/mestre" : "/personagens"}><ArrowLeft />Sair da mesa</Link></Button>
      <div className="min-w-0 text-center">
        <p className="eyebrow !justify-center">Mesa em jogo</p>
        <h1 className="min-w-0 break-words font-display text-2xl">{room.name}</h1>
      </div>
      {room.isMaster && <Button variant="outline" disabled={ending.isPending} onClick={() => ending.mutate()}><Flag />Encerrar sessão</Button>}
    </div>
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
      <aside className="space-y-3">
        <p className="eyebrow !justify-start"><Users className="h-3.5 w-3.5" />Jogadores</p>
        {room.players.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">Nenhum jogador na mesa.</p>}
        {room.players.map((p) => <div key={p.id} className={`player-card ${p.user_id === playerId ? "player-card-me" : ""}`}>
          <div className="flex items-start justify-between gap-2">
            <p className="break-words font-display text-lg leading-tight">{p.character_name}</p>
            {p.user_id === playerId && <span className="you-badge">você</span>}
          </div>
          <p className="mt-1 text-xs text-primary">{className(p.class_id)} · {clanLabel(p.clan)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <span className="vital-pill vital-hp"><Heart className="h-3.5 w-3.5" />{p.hp}<small>vida</small></span>
            <span className="vital-pill vital-mana"><Sparkles className="h-3.5 w-3.5" />{p.mana}<small>mana</small></span>
          </div>
        </div>)}
      </aside>

      <section>
        <CampaignMap x={room.map_x} y={room.map_y} canMove={room.isMaster} onMove={(p) => moving.mutate(p)} />
        <p className="mt-2 text-center text-sm text-muted-foreground">O grupo está perto de <strong className="text-foreground">{here.name}</strong>{room.isMaster ? " · clique num local para ver de perto, ou no mapa para mover o grupo" : " · clique num local para ver de perto"}</p>
        {room.scene && <div className="scene-banner mt-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold"><ScrollText className="h-4 w-4 text-primary" />Cena atual</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">{room.scene}</p>
        </div>}
      </section>

      <aside className="space-y-4">
        <p className="eyebrow !justify-start"><Crown className="mr-1 inline h-4 w-4" />{room.isMaster ? "Painel do mestre" : "Sua ficha"}</p>
        {!room.isMaster && me && <div className="player-card player-card-me">
          <p className="font-display text-lg leading-tight">{me.character_name}</p>
          <p className="mt-1 text-xs text-primary">{className(me.class_id)} · {clanLabel(me.clan)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <span className="vital-pill vital-hp"><Heart className="h-3.5 w-3.5" />{me.hp}<small>vida</small></span>
            <span className="vital-pill vital-mana"><Sparkles className="h-3.5 w-3.5" />{me.mana}<small>mana</small></span>
          </div>
        </div>}
        {!room.isMaster && me && <Inventory classId={me.class_id} items={room.items.filter((i) => i.player_id === me.id)} />}
        {!room.isMaster && me && <BackstoryEditor roomId={room.id} initial={me.backstory} onSaved={refresh} />}
        {!room.isMaster && myNote && <div className="master-note"><p className="mb-1 flex items-center gap-2 text-sm font-semibold"><Feather className="h-4 w-4 text-primary" />Recado do mestre</p><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{myNote.body}</p></div>}
        {room.isMaster && <MasterEditor room={room} onSaved={refresh} />}
        {room.isMaster && <div className="tool-card"><p className="tool-card-title"><MapIcon className="h-4 w-4 text-primary" />Levar o grupo para</p><div className="grid gap-2">{PLACES.map((pl) => <Button key={pl.name} size="sm" variant={here.name === pl.name ? "default" : "outline"} onClick={() => moving.mutate({ x: pl.x, y: pl.y })}>{pl.name}</Button>)}</div></div>}
        <DicePanel roomId={room.id} onRolled={refresh} />
        <RollLog rolls={room.rolls} />
      </aside>
    </div>
  </div>;
}

// One die result as a polygon chip: gold on the best face, red on the worst.
function DieChip({ value, sides }: { value: number; sides: number }) {
  const tone = value === sides ? "die-chip-crit" : value === 1 ? "die-chip-min" : "";
  return <span className={`die-chip ${tone}`} aria-label={`d${sides}: ${value}`}><svg viewBox="0 0 24 24" aria-hidden className="die-chip-shape"><polygon points="12,2 21.5,7 21.5,17 12,22 2.5,17 2.5,7" /></svg><b>{value}</b></span>;
}

function RollLog({ rolls }: { rolls: Roll[] }) {
  return <div className="tool-card">
    <p className="tool-card-title"><Dices className="h-4 w-4 text-primary" />Rolagens da mesa</p>
    {rolls.length === 0 ? <p className="text-xs text-muted-foreground">Ninguém rolou ainda.</p> : <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">{rolls.map((r) => <li key={r.id} className="roll-entry">
      <p className="flex items-baseline justify-between gap-2 text-xs"><strong className="break-words">{r.roller_name}</strong><span className="text-muted-foreground">{r.dice}d{r.sides}</span></p>
      <p className="mt-1.5 flex flex-wrap items-center gap-1.5">{r.results.map((v, i) => <DieChip key={i} value={v} sides={r.sides} />)}<span className="ml-auto font-display text-base text-primary">= {r.total}</span></p>
    </li>)}</ul>}
  </div>;
}

function DicePanel({ roomId, onRolled }: { roomId: string; onRolled: () => void }) {
  const [dice, setDice] = useState(1);
  const [sides, setSides] = useState<number>(20);
  const [latest, setLatest] = useState<number[] | null>(null);
  const roll = useServerFn(rollDice);
  const m = useMutation({
    mutationFn: () => roll({ data: { id: roomId, dice, sides } }),
    onSuccess: (r) => { setLatest(r); toast.success(`${dice}d${sides}: ${r.join(", ")} = ${r.reduce((a, b) => a + b, 0)}`); onRolled(); },
    onError: (e) => toast.error(e.message),
  });
  const total = latest?.reduce((a, b) => a + b, 0) ?? 0;
  return <div className="tool-card tool-card-featured">
    <p className="tool-card-title"><Dices className="h-4 w-4 text-primary" />Dados</p>
    <div className="flex flex-wrap gap-1.5">{DICE_SIDES.map((s) => <Button key={s} size="sm" variant={sides === s ? "default" : "outline"} className={`die-pick ${sides === s ? "die-pick-on" : ""}`} onClick={() => setSides(s)}>d{s}</Button>)}</div>
    <div className="mt-3 flex items-center gap-2"><label htmlFor="dice-count" className="text-sm">Quantidade</label><input id="dice-count" type="number" min={1} max={20} value={dice} onChange={(e) => setDice(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} className="field-input w-20" /></div>
    {latest && <div className="mt-3 rounded-lg border border-primary/25 bg-background/50 p-3" aria-live="polite">
      <p className="flex flex-wrap items-center gap-2">{latest.map((v, i) => <DieChip key={i} value={v} sides={sides} />)}</p>
      <p className="mt-2 text-right font-display text-xl text-primary">{latest.length > 1 && <span className="text-xs text-muted-foreground">total </span>}{total}</p>
    </div>}
    <Button className="mt-3 w-full" disabled={m.isPending} onClick={() => m.mutate()}><Dices />{m.isPending ? "Rolando…" : `Rolar ${dice}d${sides}`}</Button>
  </div>;
}

function BackstoryEditor({ roomId, initial, onSaved }: { roomId: string; initial: string; onSaved: () => void }) {
  const [text, setText] = useState(initial);
  const save = useServerFn(saveBackstory);
  const m = useMutation({ mutationFn: () => save({ data: { id: roomId, text } }), onSuccess: () => { toast.success("História salva. O mestre já pode ver."); onSaved(); }, onError: (e) => toast.error(e.message) });
  return <div className="tool-card">
    <label htmlFor="backstory" className="tool-card-title"><BookOpen className="h-4 w-4 text-primary" />História do personagem</label>
    <textarea id="backstory" rows={5} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="De onde ele vem? O que busca? Quem são seus inimigos?" className="field-input min-h-28 w-full" />
    <Button className="mt-2 w-full" size="sm" disabled={m.isPending || text === initial} onClick={() => m.mutate()}>{m.isPending ? "Salvando…" : "Salvar história"}</Button>
  </div>;
}

// The master's tools, shown only in the master's panel of the table (not over the place pictures).
function MasterEditor({ room, onSaved }: { room: Room; onSaved: () => void }) {
  const [playerId, setPlayerId] = useState(room.players[0]?.id ?? "");
  const uid = useId();
  const chosen = room.players.find((p) => p.id === playerId) ?? room.players[0];
  return <div className="master-editor">
    <p className="tool-card-title"><Swords className="h-4 w-4 text-primary" />Edição do mestre</p>
    {room.players.length > 0 && <ul className="mb-4 space-y-1.5" aria-label="Jogadores na mesa">{room.players.map((p) => <li key={p.id}>
      <button type="button" aria-pressed={chosen?.id === p.id} onClick={() => setPlayerId(p.id)} className={`player-pick ${chosen?.id === p.id ? "player-pick-on" : ""}`}>
        <span className="block break-words text-sm font-semibold">{p.character_name}</span>
        <span className="mt-0.5 block text-[11px] text-muted-foreground">{className(p.class_id)} · Vida {p.hp} · Mana {p.mana} · {room.items.filter((i) => i.player_id === p.id).length} itens</span>
      </button>
    </li>)}</ul>}
    <div className="tool-card">
      <SceneEditor key={room.scene} room={room} onSaved={onSaved} />
    </div>
    <div className="tool-card">
      {!chosen ? <p className="text-xs text-muted-foreground">Quando os jogadores entrarem, você escolhe um personagem aqui para escrever o papel dele, mudar vida e mana e dar itens.</p> : <>
        <label htmlFor={`${uid}-player`} className="text-xs text-muted-foreground">Personagem</label>
        <select id={`${uid}-player`} value={chosen.id} onChange={(e) => setPlayerId(e.target.value)} className="field-input mb-2 w-full">{room.players.map((p) => <option key={p.id} value={p.id}>{p.character_name}</option>)}</select>
        <p className="text-xs text-muted-foreground">O que o jogador contou</p>
        <p className="mb-3 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded border border-border p-2 text-xs">{chosen.backstory || "Este jogador ainda não escreveu a história."}</p>
        {(() => { const note = room.notes.find((n) => n.player_id === chosen.id); return <NoteEditor key={`${chosen.id}|${note?.shared}|${note?.body}`} player={chosen} note={note} onSaved={onSaved} />; })()}
        <VitalsEditor key={chosen.id} player={chosen} onChanged={onSaved} />
      </>}
      <ItemsEditor room={room} player={chosen} onChanged={onSaved} />
    </div>
  </div>;
}

function SceneEditor({ room, onSaved }: { room: Room; onSaved: () => void }) {
  const [scene, setScene] = useState(room.scene);
  const id = useId();
  const save = useServerFn(saveScene);
  const m = useMutation({ mutationFn: () => save({ data: { id: room.id, text: scene } }), onSuccess: () => { toast.success("Cena salva. Todos na mesa já veem."); onSaved(); }, onError: (e) => toast.error(e.message) });
  return <>
    <label htmlFor={id} className="text-xs text-muted-foreground">Cena atual (todos na mesa veem)</label>
    <textarea id={id} rows={4} maxLength={MASTER_TEXT_MAX} value={scene} onChange={(e) => setScene(e.target.value)} placeholder="O que os heróis veem, ouvem e sentem agora?" className="field-input min-h-24 w-full" />
    <Button className="mt-2 w-full" size="sm" disabled={m.isPending || scene === room.scene} onClick={() => m.mutate()}>{m.isPending ? "Salvando…" : "Salvar cena"}</Button>
  </>;
}

function NoteEditor({ player, note, onSaved }: { player: Player; note: Note | undefined; onSaved: () => void }) {
  const [text, setText] = useState(note?.body ?? "");
  const [shared, setShared] = useState(note?.shared ?? false);
  const id = useId();
  const save = useServerFn(saveMasterNote);
  const m = useMutation({ mutationFn: () => save({ data: { playerId: player.id, text, shared } }), onSuccess: () => { toast.success(shared ? `Salvo. ${player.character_name} já pode ler.` : "Salvo. Só você vê."); onSaved(); }, onError: (e) => toast.error(e.message) });
  const unchanged = text === (note?.body ?? "") && shared === (note?.shared ?? false);
  return <div className="border-t border-border pt-3">
    <label htmlFor={id} className="text-xs text-muted-foreground">Papel de {player.character_name} na história</label>
    <textarea id={id} rows={4} maxLength={MASTER_TEXT_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ganchos, segredos, inimigos e o que muda no jogo por causa dessa história." className="field-input min-h-24 w-full" />
    <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />Mostrar para o jogador</label>
    <Button className="mt-2 w-full" size="sm" disabled={m.isPending || unchanged} onClick={() => m.mutate()}>{m.isPending ? "Salvando…" : "Salvar anotação"}</Button>
  </div>;
}

// The master writes how much life or mana the chosen character loses or gains, and it happens.
function VitalsEditor({ player, onChanged }: { player: Player; onChanged: () => void }) {
  const [stat, setStat] = useState<"hp" | "mana">("hp");
  const [amount, setAmount] = useState("");
  const change = useServerFn(adjustVitals);
  const points = Math.floor(Number(amount));
  const valid = Number.isFinite(points) && points >= 1 && points <= VITAL_MAX;
  const label = stat === "hp" ? "vida" : "mana";
  const m = useMutation({ mutationFn: (sign: 1 | -1) => change({ data: { playerId: player.id, stat, delta: sign * points } }), onSuccess: (now, sign) => { toast.success(`${player.character_name} ${sign < 0 ? "perdeu" : "ganhou"} ${points} de ${label}. Agora tem ${now}.`); setAmount(""); onChanged(); }, onError: (e) => toast.error(e.message) });
  return <div className="mt-4 border-t border-border pt-4">
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Heart className="h-4 w-4 text-primary" />Vida e mana</p>
    <div className="mb-3 grid grid-cols-2 gap-2">
      <span className="vital-pill vital-hp"><Heart className="h-3.5 w-3.5" />{player.hp}<small>vida</small></span>
      <span className="vital-pill vital-mana"><Sparkles className="h-3.5 w-3.5" />{player.mana}<small>mana</small></span>
    </div>
    <div className="flex gap-2">
      <select aria-label="Vida ou mana" value={stat} onChange={(e) => setStat(e.target.value === "mana" ? "mana" : "hp")} className="field-input min-w-0 flex-1"><option value="hp">Vida</option><option value="mana">Mana</option></select>
      <input aria-label="Quantidade de pontos" type="number" inputMode="numeric" min={1} max={VITAL_MAX} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Quanto?" className="field-input w-24" />
    </div>
    <div className="mt-2 grid grid-cols-2 gap-2">
      <Button size="sm" variant="outline" disabled={m.isPending || !valid} onClick={() => m.mutate(-1)}>Perder</Button>
      <Button size="sm" disabled={m.isPending || !valid} onClick={() => m.mutate(1)}>Ganhar</Button>
    </div>
  </div>;
}

// Items the master wrote, and the chosen character's backpack to hand them to.
function ItemsEditor({ room, player, onChanged }: { room: Room; player: Player | undefined; onChanged: () => void }) {
  const [name, setName] = useState("");
  const add = useServerFn(addItem);
  const give = useServerFn(giveItem);
  const remove = useServerFn(deleteItem);
  const onError = (e: Error) => toast.error(e.message);
  const adding = useMutation({ mutationFn: () => add({ data: { id: room.id, name } }), onSuccess: () => { setName(""); onChanged(); }, onError });
  const giving = useMutation({ mutationFn: (v: { itemId: string; playerId: string | null }) => give({ data: v }), onSuccess: onChanged, onError });
  const removing = useMutation({ mutationFn: (itemId: string) => remove({ data: { itemId } }), onSuccess: onChanged, onError });
  const busy = adding.isPending || giving.isPending || removing.isPending;
  const stash = room.items.filter((i) => !i.player_id);
  const bag = player ? room.items.filter((i) => i.player_id === player.id) : [];
  const chip = "flex items-center gap-1 rounded border border-border bg-muted py-0.5 pl-2 pr-1 text-xs";
  return <div className="mt-4 border-t border-border pt-4">
    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Backpack className="h-4 w-4 text-primary" />Itens</p>
    {player && <>
      <p className="text-xs text-muted-foreground">Mochila de {player.character_name} ({bag.length}/{BACKPACK_SLOTS})</p>
      {bag.length > 0 && <ul className="mt-1 flex flex-wrap gap-1">{bag.map((i) => <li key={i.id} className={chip}><span className="break-all">{i.name}</span><button type="button" disabled={busy} aria-label={`Tomar ${i.name} de ${player.character_name}`} title="Tomar de volta" onClick={() => giving.mutate({ itemId: i.id, playerId: null })}><X className="h-3 w-3" /></button></li>)}</ul>}
      {bag.length >= BACKPACK_SLOTS ? <p className="mt-2 text-xs text-muted-foreground">Mochila cheia.</p> : stash.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">Crie um item abaixo para poder dar.</p> : <select aria-label={`Dar item para ${player.character_name}`} disabled={busy} value="" onChange={(e) => { if (e.target.value) giving.mutate({ itemId: e.target.value, playerId: player.id }); }} className="field-input mt-2 w-full">
        <option value="">Dar item…</option>
        {stash.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>}
    </>}
    <p className="mb-1 mt-3 text-xs text-muted-foreground">Itens do mestre (ainda sem dono)</p>
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) adding.mutate(); }}>
      <input aria-label="Nome do novo item" value={name} maxLength={ITEM_NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Espada de lava" className="field-input min-w-0 flex-1" />
      <Button type="submit" size="sm" variant="outline" disabled={busy || !name.trim()} aria-label="Criar item" title="Criar item"><Plus /></Button>
    </form>
    {stash.length > 0 && <ul className="mt-2 flex flex-wrap gap-1">{stash.map((i) => <li key={i.id} className={chip}><span className="break-all">{i.name}</span><button type="button" disabled={busy} aria-label={`Apagar ${i.name}`} title="Apagar item" onClick={() => removing.mutate(i.id)}><X className="h-3 w-3" /></button></li>)}</ul>}
  </div>;
}

function Slot({ label, muted }: { label: string; muted?: boolean }) {
  return <div className={`flex aspect-square items-center overflow-hidden break-words justify-center rounded border border-dashed p-1 text-center text-[10px] leading-tight ${muted ? "border-border/50 text-muted-foreground/60" : "border-primary/40 text-muted-foreground"}`}>{label}</div>;
}

function Inventory({ classId, items }: { classId: string; items: Item[] }) {
  const slots = equipmentFor(classId);
  return <div className="tool-card">
    <p className="tool-card-title"><Backpack className="h-4 w-4 text-primary" />Equipamento</p>
    <p className="mb-1 text-xs text-muted-foreground">Armas</p>
    <div className="grid grid-cols-3 gap-2">{slots.filter((s) => s.kind === "arma").map((s) => <Slot key={s.id} label={s.label} />)}</div>
    <p className="mb-1 mt-3 text-xs text-muted-foreground">Armadura</p>
    <div className="grid grid-cols-3 gap-2">{slots.filter((s) => s.kind === "armadura").map((s) => <Slot key={s.id} label={s.label} muted={!!s.linkedTo} />)}</div>
    <p className="mb-1 mt-3 text-xs text-muted-foreground">Mochila</p>
    <div className="grid grid-cols-3 gap-2">{Array.from({ length: BACKPACK_SLOTS }, (_, i) => { const item = items[i]; return item ? <Slot key={item.id} label={item.name} /> : <Slot key={i} label="Vazio" muted />; })}</div>
  </div>;
}
