import aliases from "../data/portraits/hofNameAliases.json";
import catalog from "../data/portraits/hofClubs.json";

import {portraitKey, portraitClub} from "./portraitIdentity";
export {portraitKey} from "./portraitIdentity";
type HofPlayer = typeof catalog.players[number];
const extraNames: Record<string, string[]> = aliases;
const byName = new Map<string, HofPlayer[]>();
const searchKeys = new Map<HofPlayer, Set<string>>();

for (const player of catalog.players) {
  const [first, ...rest] = player.enName.split(" ");
  const surname = rest.join(" ");
  const koSurname = player.shortName.replace(/^[A-Z]+\.\s*/, "");
  const keys = new Set([
    player.name, player.enName, player.shortName, surname, koSurname,
    first[0] + surname, ...(extraNames[player.enName] ?? []),
  ].flatMap(name => [name, name.replace(/\s+(?:Jr\.?|주니어)$/i, "")]).map(portraitKey));
  searchKeys.set(player, keys);
  for (const key of keys) {
    const matches = byName.get(key);
    if (matches) matches.push(player);
    else byName.set(key, [player]);
  }
}

// Game-card positions used only to break ties between catalog namesakes.
const positions: Record<string, string[]> = {
  "Jackie Robinson": ["2B", "3B"],
  "Brooks Robinson": ["3B"],
  "Chipper Jones": ["3B", "LF"],
  "Andruw Jones": ["CF"],
};

const positionLabels: Record<string, string> = {
  "1루": "1B", "2루": "2B", "3루": "3B", "좌익": "LF", "중견": "CF",
};
function positionCode(pos: string) {
  const key = pos.trim().toUpperCase().replace(/수$/, "");
  return positionLabels[key] ?? key;
}

function lookupKey(name: string, position: string) {
  const key = portraitKey(name);
  // This abbreviation is only used for McGriff on a first-base HOF card.
  return key === "맥구" && position === "1B" ? "fredmcgriff" : key;
}

export function searchHofPlayers(query: string, pos = "") {
  const key = lookupKey(query, positionCode(pos));
  if (!key) return [];
  return catalog.players.filter(p => [...searchKeys.get(p)!].some(alias => alias.includes(key)));
}

export function hofCandidates(card: string, name: string, enName = "", team = "", pos = "", preferredTeam = "") {
  if (card !== "명예의 전당" && card.toUpperCase() !== "HOF") return [];
  const position = positionCode(pos);
  let matches = byName.get(lookupKey(enName, position)) ?? byName.get(lookupKey(name, position)) ?? [];
  if (matches.length > 1 && position && matches.every(p => positions[p.enName])) {
    const eligible = matches.filter(p => positions[p.enName].includes(position));
    if (eligible.length > 1 && !team.trim()) return eligible;
    if (eligible.length) matches = eligible;
  }
  if (matches.length < 2) return matches;
  const club = portraitClub(team.trim() || preferredTeam);
  const eligible = matches.filter(p => p.teams.includes(club));
  return eligible.length ? eligible : matches;
}

export function hofTeamFor(player: HofPlayer, team: string) {
  const club = portraitClub(team);
  return player.teams.includes(club) ? club : player.teams[0];
}

export function hofPlayer(card: string, name: string, enName = "", team = "", pos = "") {
  const matches = hofCandidates(card, name, enName, team, pos);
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
