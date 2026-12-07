import catalog from "../data/portraits/hofClubs.json";

import {portraitKey, portraitClub} from "./portraitIdentity";
export {portraitKey} from "./portraitIdentity";
type HofPlayer = typeof catalog.players[number];
const byName = new Map<string, HofPlayer>();
const bySurname = new Map<string, HofPlayer[]>();
for (const player of catalog.players) {
  for (const alias of [player.name, player.enName, player.shortName]) byName.set(portraitKey(alias), player);
  const surnames = new Set([portraitKey(player.shortName.split(". ")[1]), portraitKey(player.enName.split(" ").slice(1).join(" "))]);
  for (const surname of surnames) {
    if (surname) bySurname.set(surname, [...(bySurname.get(surname) ?? []), player]);
  }
}

// Common Korean spelling used in older decks.
export function hofNameKey(name: string) {
  return portraitKey(name).replace(/^(그렉|g)?메덕스$/, (_, prefix) => (prefix ?? "") + "매덕스");
}

export function hofCandidates(card: string, name: string, enName = "", team = "") {
  if (card !== "명예의 전당" && card.toUpperCase() !== "HOF") return [];
  const exact = byName.get(hofNameKey(enName)) ?? byName.get(hofNameKey(name));
  if (exact) return [exact];
  const matches = bySurname.get(hofNameKey(enName)) ?? bySurname.get(hofNameKey(name)) ?? [];
  if (matches.length < 2 || !team.trim()) return matches;
  return matches.filter(p => p.teams.includes(portraitClub(team)));
}

export function hofPlayer(card: string, name: string, enName = "", team = "") {
  const matches = hofCandidates(card, name, enName, team);
  return matches.length === 1 ? matches[0] : undefined;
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
