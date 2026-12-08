import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requirePlaySession } from "@/lib/play-session.middleware";
import { guestCharacterSchema, guestCampaignSchema, guestRoomSchema, roomStateSchema } from "./guest-rules";
import { campaignInput, characterInput, giveItemInput, attributeRollInput, attributeRollResult, itemInput, joinInput, moveInput, noteInput, rollInput, sceneInput, vitalsInput } from "@/lib/room-rules";

export const listCharacters = createServerFn({ method: "GET" }).middleware([requirePlaySession]).handler(async ({ context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    return z.array(guestCharacterSchema).parse(await guestAction(context.guestToken, "characters"));
  }
  const { data, error } = await context.supabase.from("characters").select("id,name,class_id,hp,mana,coins,clan,forca,defesa,agilidade,pericia,percepcao").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Não foi possível carregar seus personagens.");
  return data;
});
export const saveCharacter = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(characterInput).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    return z.uuid().parse(await guestAction(context.guestToken, "save", data));
  }
  const result = await context.supabase.rpc("create_character_with_clan", { p_name: data.name, p_class: data.classId, p_clan: "sorteio" });
  if (result.error) throw new Error("Não foi possível salvar o personagem.");
  return result.data;
});
export const listCampaigns = createServerFn({ method: "GET" }).middleware([requirePlaySession]).handler(async ({ context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    return z.array(guestCampaignSchema).parse(await guestAction(context.guestToken, "campaigns"));
  }
  const { data, error } = await context.supabase.from("campaigns").select("id,name,code,master_id,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Não foi possível carregar as campanhas.");
  return data;
});
export const createCampaign = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(campaignInput).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    return z.uuid().parse(await guestAction(context.guestToken, "create", data));
  }
  const result = await context.supabase.rpc("create_campaign", { p_name: data.name });
  if (result.error) throw new Error("Não foi possível criar a campanha. Tente novamente.");
  return result.data;
});
export const joinCampaign = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(joinInput).handler(async ({ data, context }) => {
  const result = context.supabase ? await context.supabase.rpc("join_campaign", { p_code: data.code, p_character: data.characterId }) : { data: await (await import("./guest.server")).guestAction(context.guestToken, "join", data), error: null };
  if (result.error) throw new Error("Não foi possível entrar na campanha.");
  const parsed = z.object({ error: z.string().optional(), campaign_id: z.uuid().optional() }).parse(result.data);
  if (parsed.error) throw new Error(parsed.error);
  if (!parsed.campaign_id) throw new Error("Não foi possível entrar na campanha.");
  return parsed.campaign_id;
});
export const getCampaign = createServerFn({ method: "GET" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    return guestRoomSchema.parse(await guestAction(context.guestToken, "room", data));
  }
  const room = await context.supabase.from("campaigns").select("id,name,code,master_id").eq("id", data.id).maybeSingle();
  if (room.error || !room.data) throw new Error("Campanha não encontrada ou sem acesso.");
  const players = await context.supabase.from("campaign_players").select("id,user_id,character_name,class_id,hp,mana,clan,backstory").eq("campaign_id", data.id).order("joined_at").limit(6);
  if (players.error) throw new Error("Não foi possível carregar os jogadores.");
  const state = await context.supabase.rpc("room_state", { p_campaign: data.id });
  if (state.error) throw new Error("Não foi possível carregar a mesa.");
  return { ...room.data, ...roomStateSchema.parse(state.data), players: players.data, isMaster: room.data.master_id === context.userId };
});
export const leaveCampaign = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    await guestAction(context.guestToken, "leave", data);
    return true;
  }
  const result = await context.supabase.rpc("leave_campaign", { p_campaign: data.id });
  if (result.error) throw new Error("Não foi possível sair da campanha.");
  return true;
});
export const deleteCharacter = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    await guestAction(context.guestToken, "delete_character", data);
    return true;
  }
  const result = await context.supabase.rpc("delete_character", { p_id: data.id });
  if (result.error) throw new Error("Não foi possível excluir o personagem.");
  return true;
});
export const deleteCampaign = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data, context }) => {
  if (!context.supabase) {
    const { guestAction } = await import("./guest.server");
    await guestAction(context.guestToken, "delete_campaign", data);
    return true;
  }
  const result = await context.supabase.rpc("delete_campaign", { p_id: data.id });
  if (result.error) throw new Error("Só o mestre pode excluir esta campanha.");
  return true;
});
export const setPlaying = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid(), playing: z.boolean() })).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "start_game", data); return true; }
  const result = await context.supabase.rpc("start_game", { p_campaign: data.id, p_playing: data.playing });
  if (result.error) throw new Error("Só o mestre pode iniciar o jogo.");
  return true;
});
export const moveParty = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(moveInput).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "move_party", data); return true; }
  const result = await context.supabase.rpc("move_party", { p_campaign: data.id, p_x: data.x, p_y: data.y });
  if (result.error) throw new Error("Só o mestre pode mover o grupo.");
  return true;
});
export const rollDice = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(rollInput).handler(async ({ data, context }) => {
  const result = context.supabase ? await context.supabase.rpc("roll_dice", { p_campaign: data.id, p_dice: data.dice, p_sides: data.sides }) : { data: await (await import("./guest.server")).guestAction(context.guestToken, "roll", data), error: null };
  if (result.error) throw new Error("Não foi possível rolar os dados.");
  return z.array(z.number()).parse(result.data);
});
export const saveBackstory = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ id: z.uuid(), text: z.string().max(4000) })).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "backstory", data); return true; }
  const result = await context.supabase.rpc("set_backstory", { p_campaign: data.id, p_text: data.text });
  if (result.error) throw new Error("Não foi possível salvar a história.");
  return true;
});
export const saveScene = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(sceneInput).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "scene", data); return true; }
  const result = await context.supabase.rpc("set_scene", { p_campaign: data.id, p_text: data.text });
  if (result.error) throw new Error("Só o mestre pode editar a cena.");
  return true;
});
export const saveMasterNote = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(noteInput).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "note", data); return true; }
  const result = await context.supabase.rpc("set_master_note", { p_player: data.playerId, p_text: data.text, p_shared: data.shared });
  if (result.error) throw new Error("Só o mestre pode escrever anotações.");
  return true;
});
export const addItem = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(itemInput).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "item_add", data); return true; }
  const result = await context.supabase.rpc("add_item", { p_campaign: data.id, p_name: data.name });
  if (result.error) throw new Error("Não foi possível criar o item.");
  return true;
});
export const giveItem = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(giveItemInput).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "item_give", data); return true; }
  // The generated types mark p_player as required, but the function accepts null to take the item back.
  const result = await context.supabase.rpc("give_item", { p_item: data.itemId, p_player: data.playerId as string });
  if (result.error) throw new Error("Não foi possível entregar o item.");
  return true;
});
export const deleteItem = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(z.object({ itemId: z.uuid() })).handler(async ({ data, context }) => {
  if (!context.supabase) { await (await import("./guest.server")).guestAction(context.guestToken, "item_delete", data); return true; }
  const result = await context.supabase.rpc("delete_item", { p_item: data.itemId });
  if (result.error) throw new Error("Não foi possível apagar o item.");
  return true;
});
export const adjustVitals = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(vitalsInput).handler(async ({ data, context }) => {
  const result = context.supabase ? await context.supabase.rpc("adjust_vitals", { p_player: data.playerId, p_stat: data.stat, p_delta: data.delta }) : { data: await (await import("./guest.server")).guestAction(context.guestToken, "vitals", data), error: null };
  if (result.error) throw new Error("Só o mestre pode mudar vida e mana.");
  return z.number().parse(result.data);
});

export const rollAttribute = createServerFn({ method: "POST" }).middleware([requirePlaySession]).inputValidator(attributeRollInput).handler(async ({ data, context }) => {
  const result = context.supabase ? await context.supabase.rpc("roll_attribute", { p_character: data.characterId, p_attr: data.attr }) : { data: await (await import("./guest.server")).guestAction(context.guestToken, "attr_roll", data), error: null };
  if (result.error) throw new Error("Não foi possível rolar este atributo. Ele pode já ter sido rolado.");
  return attributeRollResult.parse(result.data);
});
