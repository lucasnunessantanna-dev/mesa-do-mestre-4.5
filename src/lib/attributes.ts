// The five attributes every character has. Each is rolled once on the server (roll_attribute):
// one die minus the class discount, never below ATTRIBUTE_MIN.
// Keep the discounts in sync with attribute_penalty in the latest drizzle migration that defines it.
export const ATTRIBUTE_DIE = 20;
export const ATTRIBUTE_MIN = 1;
export const attributes = [
  { id: "forca", name: "Força" },
  { id: "defesa", name: "Defesa" },
  { id: "agilidade", name: "Agilidade" },
  { id: "pericia", name: "Perícia" },
  { id: "percepcao", name: "Percepção" },
] as const;
export type AttributeId = (typeof attributes)[number]["id"];
export const attributeIds = attributes.map((a) => a.id) as [AttributeId, ...AttributeId[]];

const discounts: Record<string, Record<AttributeId, number>> = {
  guerreiro: { forca: 2, defesa: 3, agilidade: 8, pericia: 5, percepcao: 5 },
  mago: { forca: 8, defesa: 6, agilidade: 4, pericia: 2, percepcao: 3 },
  arqueiro: { forca: 7, defesa: 7, agilidade: 2, pericia: 4, percepcao: 3 },
};
/** Points the class takes off the die for an attribute. Unknown classes follow the warrior, like the server. */
export const classDiscount = (classId: string, attr: AttributeId) => (discounts[classId] ?? discounts["guerreiro"]!)[attr];
/** Final attribute value for a die result. */
export const attributeValue = (roll: number, classId: string, attr: AttributeId) => Math.max(ATTRIBUTE_MIN, roll - classDiscount(classId, attr));
