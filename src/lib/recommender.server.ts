import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { RECOMMEND_LABELS, type RecommendKind } from "./community";

const FOCUS: Record<RecommendKind, string> = {
  anime: "recomienda 3 a 5 anime reales con género, motivo y nivel de compromiso aproximado",
  manga: "recomienda 3 a 5 manga o manhwa reales con género, motivo y estado aproximado",
  cosplay: "recomienda 3 ideas de cosplay o vestuario con piezas, dificultad, presupuesto aproximado y consejos de seguridad",
  vtuber: "propón 2 o 3 estilos VTuber originales con lore, estética visual, paleta y vibra de stream",
};

export async function recommendText(kind: RecommendKind, prompt: string) {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: `Eres IA Recomendadora TsuGWeb. Responde siempre en español, con tono cercano y breve. Para ${RECOMMEND_LABELS[kind]}, ${FOCUS[kind]}. No inventes datos inciertos; si no sabes, dilo. Rechaza temas no otaku. Sin enlaces. Usa viñetas cortas.`,
      input: prompt,
    });
    let text = "";
    for await (const event of stream) if (event.type === "response.output_text.delta") text += event.delta;
    return { ok: true as const, text: text.trim() };
  } catch (e) {
    console.error("recommender failed", e instanceof GatewayError ? e.code : e);
    return { ok: false as const, error: "La IA no está disponible ahora. Inténtalo de nuevo más tarde." };
  }
}
