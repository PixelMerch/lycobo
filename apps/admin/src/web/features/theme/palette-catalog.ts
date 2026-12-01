/** HeroUI 官方主题选择器的名称和强调色。 */
export const accents = [
  { id: "default", label: "Default", color: "#0485f7" },
  { id: "sky", label: "Sky", color: "#7dd3fc" },
  { id: "lavender", label: "Lavender", color: "#c084fc" },
  { id: "mint", label: "Mint", color: "#86efac" },
  { id: "netflix", label: "Netflix", color: "#e50914" },
  { id: "uber", label: "Uber", color: "#000000" },
  { id: "spotify", label: "Spotify", color: "#1ed760" },
  { id: "coinbase", label: "Coinbase", color: "#4f44e0" },
  { id: "airbnb", label: "Airbnb", color: "#ff5a5f" },
  { id: "discord", label: "Discord", color: "#5865f2" },
  { id: "rabbit", label: "Rabbit", color: "#ff6600" },
] as const;
export type AccentId = (typeof accents)[number]["id"];
const aliases: Record<string, AccentId> = {
  blue: "default",
  cyan: "sky",
  purple: "lavender",
  green: "mint",
  red: "netflix",
  orange: "rabbit",
};
/** 校验并规范化主题设定。 */
export function normalizeAccent(value: string): AccentId {
  if (Object.hasOwn(aliases, value)) return aliases[value] ?? "default";
  return accents.find((item) => item.id === value)?.id ?? "default";
}
