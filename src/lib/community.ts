export const RECOMMEND_KINDS = ["anime", "manga", "cosplay", "vtuber"] as const;
export type RecommendKind = (typeof RECOMMEND_KINDS)[number];

export const RECOMMEND_LABELS: Record<RecommendKind, string> = {
  anime: "Anime",
  manga: "Manga",
  cosplay: "Cosplay",
  vtuber: "Estilo VTuber",
};

export const QUICK_PROMPTS: Record<RecommendKind, string[]> = {
  anime: ["Me gustó Frieren, ¿qué veo ahora?", "Anime corto de acción para un fin de semana", "Romance con buena animación"],
  manga: ["Manga de fantasía oscura terminado", "Algo parecido a Chainsaw Man", "Seinen psicológico"],
  cosplay: ["Cosplay fácil para mi primera convención", "Cosplay de bajo presupuesto con armadura", "Outfit cyberpunk anime"],
  vtuber: ["Crea un concepto de VTuber zorro neón", "Estilo VTuber para streams de terror", "Lore y estética para VTuber de música"],
};

export const FEEDBACK_KINDS = { suggestion: "Sugerencia", bug: "Error / bug", comment: "Comentario" } as const;
export const FEEDBACK_STATUS = { new: "Nuevo", reviewing: "En revisión", resolved: "Resuelto" } as const;
export const GROUP_TOPICS = ["Anime", "Manga", "Cosplay", "VTubers", "FanArts", "Figuras", "Gaming"] as const;
export const CHAT_EMOJIS = ["😀", "😂", "😍", "🥺", "😭", "🔥", "✨", "💜", "💙", "🎌", "⛩️", "🌸", "🦊", "🎮", "👏", "🙌"];

/** Chat attachments are images only: never audio, video or voice notes. */
export function isAllowedChatImage(file: { type: string; size: number }) {
  return ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) && file.size <= 10 * 1024 * 1024;
}
