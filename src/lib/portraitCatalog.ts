import hof from "../data/portraits/hofClubs.json";
import {hofCandidates, hofNameKey, hofPortraitFile} from "./hofClubs";
import index from "../data/portraits/portraitIndex.json";
import {portraitKey, portraitClub} from "./portraitIdentity";
import {WBC_COUNTRIES} from "./wbcSkills";

type Entry = typeof index[number];
const entries = new Map<string, Entry[]>();
const bySubject = new Map(index.map(p => [p.team + "/" + p.pid, p]));
const namesById = new Map<number, Set<string>>();

// The same person's Korean full name may only be listed on one club or national card.
const legacyNames: Record<number, string[]> = {
  120191: ["라파엘 팔메이로"], 276545: ["마이클 영"], 115114: ["러스티 그리어"],
  694973: ["폴 스킨스"], 656641: ["제이크 라츠"], 430606: ["마이크 애덤스"],
};
for (const p of index) {
  const names = namesById.get(p.pid) ?? new Set<string>();
  for (const name of [...p.names, ...(legacyNames[p.pid] ?? [])]) {
    names.add(portraitKey(name));
    const surname = name.match(/^[A-Z.]+\.\s*(.+)$/)?.[1];
    if (surname) names.add(portraitKey(surname));
  }
  // Some official entries only supply Korean and English full names, without an initialled alias.
  for (const fullName of [p.names[0], p.names[1]]) {
    const surname = fullName?.trim().match(/^[\p{L}’-]+\s+([\p{L}’-]+)$/u)?.[1];
    if (surname && surname.length > 1 && !/^(Jr|Sr|II|III|IV)$/i.test(surname)) names.add(portraitKey(surname));
  }
  namesById.set(p.pid, names);
}
for (const p of index) {
  const family = p.grades.some(g => g.startsWith("WBC")) ? "wbc" : "club";
  for (const name of namesById.get(p.pid)!) {
    const key = family + "/" + name;
    const matches = entries.get(key);
    if (matches) matches.push(p);
    else entries.set(key, [p]);
  }
}
function candidates(wbc: boolean, name: string, enName: string, scope: string) {
  for (const input of [enName, name]) {
    if (!input.trim()) continue;
    const rows = entries.get((wbc ? "wbc/" : "club/") + portraitKey(input));
    const matches = rows?.filter(p => !scope || p.team === scope);
    if (matches?.length) return matches;
  }
  return [];
}
function scopeOf(wbc: boolean, team: string, country: string) {
  return wbc ? (WBC_COUNTRIES[country] || country).replace(/\s/g, "") : portraitClub(team);
}

// Official grade eligibility is kept for the scout list.
export function portraitEntry(grade: string, team: string, name: string, enName = "", country = "") {
  const wbc = grade.startsWith("WBC");
  const scope = scopeOf(wbc, team, country);
  if (!wbc && !scope) return undefined;
  const rows = candidates(wbc, name, enName, scope).filter(p => p.grades.includes(grade));
  return rows.length === 1 ? rows[0] : undefined;
}

// Club artwork is per player and uniform. Card grades only change its frame.
export function displayPortraitEntry(grade: string, team: string, name: string, enName: string, country: string) {
  const wbc = grade.startsWith("WBC");
  const scope = scopeOf(wbc, team, country);
  const rows = candidates(wbc, name, enName, scope);
  // A uniform or card grade cannot distinguish two people with the same name on a team.
  if (rows.some(p => p.pid !== rows[0].pid)) return undefined;
  const eligible = rows.filter(p => p.grades.includes(grade));
  const pool = eligible.length ? eligible : rows;
  if (!pool.length) return undefined;
  if (wbc && pool.length > 1) return undefined;
  return pool.reduce((a, b) => a.team < b.team ? a : b);
}

export function portraitForTeam(team: string, pid: number) {
  return bySubject.get(team + "/" + pid);
}

export function portraitEligibility(team: string, pid: number) {
  return portraitForTeam(team, pid)?.grades ?? [];
}

function clubChoice(p: Entry) {
  return {name:p.names[0], en:p.names[1], team:p.team, file:p.file};
}
function hofChoice(p: typeof hof.players[number], team: string) {
  return {name:p.name, en:p.enName, team, file:"hof/"+hofPortraitFile(p, team)};
}

// Offer exact candidates from the same scope used for automatic matching.
export function ambiguousPortraitChoices(card: string, name: string, enName: string, team: string, country: string, preferredTeam: string) {
  if (!name.trim() && !enName.trim()) return [];
  if (card === "명예의 전당" || card.toUpperCase() === "HOF") {
    let players = hofCandidates(card, name, enName, team || preferredTeam);
    if (!players.length && !team.trim()) players = hofCandidates(card, name, enName);
    return players.length > 1 ? players.flatMap(p => p.teams.filter(t => !team || portraitClub(team) === t)
      .map(t => hofChoice(p, t))) : [];
  }
  const wbc = card.toUpperCase().startsWith("WBC");
  const scope = scopeOf(wbc, team || preferredTeam, country);
  let rows = candidates(wbc, name, enName, scope);
  if (!wbc && !team.trim() && !rows.length) rows = candidates(false, name, enName, "");
  return rows.length > 1 ? rows.map(clubChoice) : [];
}

export function searchPortraits(card: string, query: string, preferredClub = "") {
  const key = portraitKey(query.trim());
  if (!key) return [];
  const club = portraitClub(preferredClub);
  if (card === "명예의 전당" || card.toUpperCase() === "HOF") {
    const hofKey = hofNameKey(query);
    return hof.players.filter(p => [p.name, p.shortName, p.enName].some(n => portraitKey(n).includes(hofKey)))
      .flatMap(p => p.teams.map(team => hofChoice(p, team)));
  }
  const wbc = card.toUpperCase().startsWith("WBC");
  const matchingIds = new Set<number>();
  for (const [pid, aliases] of namesById) {
    for (const alias of aliases) {
      if (alias.includes(key)) {
        matchingIds.add(pid);
        break;
      }
    }
  }
  return index.filter(p => matchingIds.has(p.pid) && p.grades.some(g => g.startsWith("WBC")) === wbc)
    .map(clubChoice).sort((a,b) => Number(b.team === club) - Number(a.team === club));
}
