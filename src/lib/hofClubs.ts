import catalog from "../data/hofClubs.json";

export const portraitKey = (value: string) => value.normalize("NFKC").replace(/[\s.]/g, "").toLowerCase();
type HofPlayer = typeof catalog.players[number];
const byName = new Map<string, HofPlayer>();
const bySurname = new Map<string, HofPlayer | null>();
for (const player of catalog.players) {
  for (const alias of [player.name, player.enName, player.shortName]) byName.set(portraitKey(alias), player);
  const surname = portraitKey(player.shortName.split(". ")[1]);
  bySurname.set(surname, bySurname.has(surname) ? null : player);
}

export function hofPlayer(card: string, name: string, enName = "") {
  if (card !== "명예의 전당" && card.toUpperCase() !== "HOF") return undefined;
  return byName.get(portraitKey(name)) ?? byName.get(portraitKey(enName)) ?? bySurname.get(portraitKey(name)) ?? undefined;
}

export function hofNotice(player: HofPlayer) {
  return catalog.sources[String(player.source) as keyof typeof catalog.sources];
}

export function hofPortraitFile(player: HofPlayer, club: string | undefined) {
  if (!club || !player.teams.includes(club)) return undefined;
  const slug = player.enName.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug}-${club.toLowerCase()}.webp`;
}
