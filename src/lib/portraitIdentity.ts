import {findTeam, TEAMS} from "./mlbTeams";

// Older decks used city names, nicknames and the label printed by the club dropdown.
export function portraitClub(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  const direct = findTeam(raw);
  if (direct) return direct.id;
  const label = TEAMS.find(t => raw === `${t.name} (${t.id})`);
  if (label) return label.id;
  const oldCodes: Record<string,string> = {NNY:"NYY", PHL:"PHI", "시컵":"CHC"};
  if (oldCodes[raw.toUpperCase()]) return oldCodes[raw.toUpperCase()];
  const teams = TEAMS.filter(t => t.name.split(" ").includes(raw));
  return teams.length === 1 ? teams[0].id : raw;
}

export const portraitKey = (text: string) => text.normalize("NFKC").trim()
  .replace(/([\p{L}.])\s*['’]?\s*(?:(?:19|20)\d{2}|\d{2})$/u, "$1").normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC")
  .replace(/[\s.'’·-]/g, "").toLowerCase();
