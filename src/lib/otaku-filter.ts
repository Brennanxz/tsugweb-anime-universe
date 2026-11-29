export const CATEGORIES = [
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
  { id: "fanarts", label: "FanArts" },
  { id: "cosplay", label: "Cosplay" },
  { id: "vtubers", label: "VTubers" },
  { id: "figuras", label: "Figuras" },
  { id: "gaming", label: "Gaming" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const OTAKU_BLOCK_MESSAGE =
  "🚫 Publicación bloqueada: TsuGWeb es exclusivamente para cultura otaku (anime, manga, fanarts, cosplay, VTubers, figuras y gaming). Tu contenido no parece estar relacionado con estos temas.";

const KEYWORDS = [
  "anime", "manga", "manhwa", "manhua", "otaku", "weeb", "fanart", "fan art", "cosplay", "vtuber", "hololive", "nijisanji",
  "figura", "figure", "nendoroid", "figma", "gunpla", "waifu", "husbando", "kawaii", "senpai", "sensei", "chan", "kun",
  "shonen", "shounen", "shojo", "seinen", "isekai", "mecha", "episodio", "temporada", "opening", "ending", "ova", "studio",
  "crunchyroll", "one piece", "naruto", "dragon ball", "jujutsu", "demon slayer", "kimetsu", "attack on titan", "shingeki",
  "evangelion", "my hero", "boku no", "chainsaw", "spy x family", "frieren", "bleach", "hunter x hunter", "pokemon", "pokémon",
  "zelda", "genshin", "honkai", "persona", "final fantasy", "gacha", "jrpg", "nintendo", "konosuba", "sailor moon", "ghibli",
  "miku", "vocaloid", "j-pop", "jpop", "k-pop", "doujin", "mangaka", "akihabara", "convención", "con ", "dibujo", "ilustración",
  "personaje", "arco", "capítulo", "tomo", "volumen", "nakama", "nani", "sugoi", "baka", "itadakimasu", "otome", "light novel",
  "novela ligera", "streamer", "stream", "videojuego", "gaming", "game", "cyberpunk", "samurai", "ninja", "katana", "kaiju", "tsugweb",
];

/** Quick local check: true when the text mentions at least one otaku-culture term. */
export function hasOtakuSignal(text: string): boolean {
  const t = ` ${text.toLowerCase()} `;
  return KEYWORDS.some((k) => t.includes(k));
}
