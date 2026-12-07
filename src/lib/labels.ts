export const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export const SLOTS = ["6–9h", "9–12h", "12–15h", "15–18h", "18–21h"] as const;

export const PET_SIZES = { pequeno: "Pequeno", medio: "Médio", grande: "Grande" } as const;
export type PetSize = keyof typeof PET_SIZES;

export const VERIFICATION = {
  pendente: { label: "Documentos pendentes", tone: "brand" },
  em_analise: { label: "Em análise", tone: "brand" },
  aprovado: { label: "Verificado", tone: "park" },
  recusado: { label: "Verificação recusada", tone: "mute" },
} as const;
export type Verification = keyof typeof VERIFICATION;
