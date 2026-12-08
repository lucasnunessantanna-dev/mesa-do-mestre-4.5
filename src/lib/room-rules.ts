import { z } from "zod";
import { attributeIds } from "./attributes";
export const MAX_PLAYERS = 6;
export const roomCodeSchema = z.string().regex(/^\d{4}$/, "Informe um código de 4 dígitos.");
// A shared invite link carries the code as ?codigo=; keep only a usable 4-digit code.
// The router JSON-parses query values, so ?codigo=4882 arrives as the number 4882.
export const inviteCode = (value: unknown): string => {
  const raw = typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : "";
  return raw.replace(/\D/g, "").slice(0, 4);
};
export const characterInput = z.object({ name: z.string().trim().min(1, "Escolha um nome.").max(80), classId: z.enum(["guerreiro", "mago", "arqueiro"]) });
export const campaignInput = z.object({ name: z.string().trim().min(1, "Informe o nome da campanha.").max(80) });
export const joinInput = z.object({ code: roomCodeSchema, characterId: z.uuid() });
export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;
export const rollInput = z.object({ id: z.uuid(), dice: z.number().int().min(1).max(20), sides: z.number().int().refine((n) => (DICE_SIDES as readonly number[]).includes(n), "Dado inválido.") });
export const moveInput = z.object({ id: z.uuid(), x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

// The master's editing tool: one scene for the whole table, one note per character.
export const MASTER_TEXT_MAX = 2000;
export const sceneInput = z.object({ id: z.uuid(), text: z.string().max(MASTER_TEXT_MAX) });
export const noteInput = z.object({ playerId: z.uuid(), text: z.string().max(MASTER_TEXT_MAX), shared: z.boolean() });

// Items the master writes and hands to players; a backpack holds BACKPACK_SLOTS of them.
export const ITEM_NAME_MAX = 40;
export const itemInput = z.object({ id: z.uuid(), name: z.string().trim().min(1, "Escreva o nome do item.").max(ITEM_NAME_MAX) });
export const giveItemInput = z.object({ itemId: z.uuid(), playerId: z.uuid().nullable() });

// The master can take or give back life and mana; a single change is 1 to VITAL_MAX points.
export const VITAL_MAX = 999;
export const vitalsInput = z.object({ playerId: z.uuid(), stat: z.enum(["hp", "mana"]), delta: z.number().int().min(-VITAL_MAX).max(VITAL_MAX).refine((n) => n !== 0, "Informe uma quantidade.") });


// A player rolls each of their character's attributes once.
export const attributeRollInput = z.object({ characterId: z.uuid(), attr: z.enum(attributeIds) });
export const attributeRollResult = z.object({ roll: z.number(), penalty: z.number(), value: z.number() });
