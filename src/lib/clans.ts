// Clan is rolled on the server when a character is created (create_character_with_clan).
// Keep these numbers in sync with the latest drizzle migration that defines the roll.
export const rarities = [
  { id: "comum", name: "Comum", chance: 70, bonus: 10 },
  { id: "raro", name: "Raro", chance: 25, bonus: 20 },
  { id: "mitico", name: "Mítico", chance: 5, bonus: 35 },
] as const;
export type RarityId = (typeof rarities)[number]["id"];

export const clans = [
  { id: "viking", name: "Viking", rarity: "comum", classId: "guerreiro" },
  { id: "bruxo", name: "Bruxo", rarity: "comum", classId: "mago" },
  { id: "cacador", name: "Caçador", rarity: "comum", classId: "arqueiro" },
  { id: "bardo", name: "Bardo", rarity: "raro", classId: "guerreiro" },
  { id: "curandeiro", name: "Curandeiro", rarity: "raro", classId: "mago" },
  { id: "druida", name: "Druida", rarity: "raro", classId: "arqueiro" },
  { id: "dragao", name: "Dragão", rarity: "mitico", classId: null },
  { id: "elemental", name: "Elemental", rarity: "mitico", classId: null },
  { id: "vampiro", name: "Vampiro", rarity: "mitico", classId: null },
] as const;

const legacy: Record<string, string> = { lobo_cinzento: "Lobo Cinzento", lua_prateada: "Lua Prateada", chama_rubra: "Chama Rubra" };

export const clanName = (id: string | null) => clans.find((c) => c.id === id)?.name ?? (id ? legacy[id] : undefined) ?? "Sem clã";
export const clanRarity = (id: string | null) => {
  const clan = clans.find((c) => c.id === id);
  return clan ? rarities.find((r) => r.id === clan.rarity) : undefined;
};
export const clanLabel = (id: string | null) => {
  const rarity = clanRarity(id);
  return rarity ? `${clanName(id)} (${rarity.name})` : clanName(id);
};
/** Clans a class can roll, grouped by rarity. */
export const clansForClass = (classId: string) =>
  rarities.map((r) => ({ ...r, clans: clans.filter((c) => c.rarity === r.id && (c.classId === null || c.classId === classId)) }));
/** Starting value after the rarity bonus, rounded like the server. */
export const withBonus = (base: number, rarity: RarityId) => Math.round(base * (1 + (rarities.find((r) => r.id === rarity)?.bonus ?? 0) / 100));
