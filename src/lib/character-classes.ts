export const characterClasses = [
  { id: "guerreiro", name: "Guerreiro", description: "Força e resistência na linha de frente.", hp: 120, mana: 35, icon: "shield" },
  { id: "mago", name: "Mago", description: "Poder arcano e domínio dos elementos.", hp: 70, mana: 130, icon: "mage" },
  { id: "arqueiro", name: "Arqueiro", description: "Mira certeira e ataques à distância.", hp: 95, mana: 65, icon: "swords" },
] as const;

export const className = (id: string) => characterClasses.find((c) => c.id === id)?.name ?? (id === "espadachim" ? "Espadachim" : id);
