import { generateResponse } from "@lovable.dev/ai-gateway";
import { hasOtakuSignal } from "./otaku-filter";

/** Returns true when the post is about otaku culture. Falls back to keywords if the AI is unavailable. */
export async function isOtakuContent(text: string, category: string, imageUrl?: string): Promise<boolean> {
  try {
    const content: Array<
      { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "low" }
    > = [{ type: "input_text", text: `Categoría elegida: ${category}\nTexto de la publicación:\n"""${text}"""` }];
    if (imageUrl) content.push({ type: "input_image", image_url: imageUrl, detail: "low" });
    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Eres el moderador de TsuGWeb, una red social exclusiva de cultura otaku: anime, manga, manhwa, fanarts, cosplay, VTubers, figuras coleccionables, videojuegos/gaming de estética o cultura otaku, música japonesa/anisong y eventos/convenciones. Decide si la publicación trata de estos temas. Publicaciones de política, ventas no relacionadas, deportes, finanzas, spam o temas generales sin relación otaku NO son válidas. Responde solo el JSON.",
      input: [{ role: "user", content }],
      text: {
        format: {
          type: "json_schema",
          name: "otaku_check",
          strict: true,
          schema: {
            type: "object",
            properties: { otaku: { type: "boolean" } },
            required: ["otaku"],
            additionalProperties: false,
          },
        },
      },
    });
    let out = "";
    for (const item of res.output ?? []) {
      if (item.type === "message") for (const c of item.content) if (c.type === "output_text") out += c.text;
    }
    const parsed = JSON.parse(out) as { otaku?: boolean };
    return parsed.otaku === true;
  } catch (e) {
    console.error("otaku filter AI failed, using keywords", e);
    return hasOtakuSignal(text);
  }
}
