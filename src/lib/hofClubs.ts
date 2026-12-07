import catalog from "../data/hofClubs.json";

import {portraitKey, portraitClub} from "./portraitIdentity";
export {portraitKey} from "./portraitIdentity";
type HofPlayer = typeof catalog.players[number];
const byName = new Map<string, HofPlayer>();
const bySurname = new Map<string, HofPlayer[]>();
for (const player of catalog.players) {
  for (const alias of [player.name, player.enName, player.shortName]) byName.set(portraitKey(alias), player);
  const surname = portraitKey(player.shortName.split(". ")[1]);
  bySurname.set(surname, [...(bySurname.get(surname) ?? []), player]);
}

export function hofPlayer(card: string, name: string, enName = "", team = "") {
  if (card !== "명예의 전당" && card.toUpperCase() !== "HOF") return undefined;
  const exact = byName.get(portraitKey(enName)) ?? byName.get(portraitKey(name));
  if (exact) return exact;
  const matches = bySurname.get(portraitKey(name)) ?? [];
  if (matches.length === 1) return matches[0];
  const scoped = matches.filter(p => p.teams.includes(portraitClub(team)));
  return scoped.length === 1 ? scoped[0] : undefined;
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
