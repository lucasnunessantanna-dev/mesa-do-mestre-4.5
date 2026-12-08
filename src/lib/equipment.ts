export const BACKPACK_SLOTS = 6;

export type EquipSlot = { id: string; label: string; kind: "arma" | "armadura"; linkedTo?: string };

const layouts: Record<string, EquipSlot[]> = {
  guerreiro: [
    { id: "arma1", label: "Arma 1", kind: "arma" },
    { id: "arma2", label: "Arma 2", kind: "arma" },
    { id: "capacete", label: "Capacete", kind: "armadura" },
    { id: "peitoral", label: "Peitoral", kind: "armadura" },
    { id: "calca", label: "Calça", kind: "armadura" },
  ],
  mago: [
    { id: "cajado", label: "Cajado", kind: "arma" },
    { id: "orbe", label: "Orbe", kind: "arma" },
    { id: "chapeu", label: "Chapéu", kind: "armadura" },
    { id: "manto", label: "Manto", kind: "armadura" },
    { id: "calca", label: "Calça (parte do manto)", kind: "armadura", linkedTo: "manto" },
  ],
  arqueiro: [
    { id: "arco", label: "Arco", kind: "arma" },
    { id: "flecha", label: "Flecha", kind: "arma" },
    { id: "tiara", label: "Tiara", kind: "armadura" },
    { id: "peitoral", label: "Peitoral", kind: "armadura" },
    { id: "calca", label: "Calça", kind: "armadura" },
  ],
};

export const equipmentFor = (classId: string): EquipSlot[] => layouts[classId] ?? layouts["guerreiro"] ?? [];
