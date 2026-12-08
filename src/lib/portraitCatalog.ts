import hof from "../data/portraits/hofClubs.json";
import {hofCandidates, searchHofPlayers, hofPortraitFile} from "./hofClubs";
import yearLookup from "../data/portraits/signaturePortraitYears.json";
import {cardDisplayName} from "./cardNames";
import {portraitGrades} from "./portraitGrades";
import momentPositions from "../data/portraits/momentPortraitPositions.json";
import momentAliases from "../data/portraits/momentNameAliases.json";
import portraitIndex from "../data/portraits/portraitIndex.json";
import {portraitKey, portraitClub, nameWithClub} from "./portraitIdentity";
import {WBC_COUNTRIES} from "./wbcSkills";

type Entry = {
  team: string;
  pid: number;
  names: string[];
  grades: string[];
  displayGrades?: string[];
  file: string;
};
const index: Entry[] = portraitIndex;
function artworkGrades(p: Entry): string[] {
  return [...new Set([...p.grades, ...(p.displayGrades ?? [])])];
}
const entries = new Map<string, Entry[]>();
const bySubject = new Map(index.map(p => [p.team + "/" + p.pid, p]));
const listedShortNames = new Map<number, string>();
const initialled = /^(?:[A-Z]+\.\s*)+[가-힣]/;
for (const row of index) {
  const listed = row.names[0];
  if (initialled.test(listed)) listedShortNames.set(row.pid, listed);
}

export function clubShortName(row: Entry) {
  const short = initialled.test(row.names[0]) ? row.names[0] : listedShortNames.get(row.pid) ?? row.names.find(name => initialled.test(name));
  if (short) return short.replace(/\.\s*(?=[가-힣])/, ". ");
  const [ko, en] = row.names;
  // These Korean listings put the family name first.
  if (en === "Roki Sasaki") return "R. 사사키";
  if (en === "Yu Darvish") return "Y. 다르빗슈";
  const parts = ko.split(/\s+/);
  if (parts.length < 2 || !/^[A-Za-z]/.test(en)) return ko;
  const given = parts.shift()!;
  const initial = /^[A-Z]{2,3}$/.test(given) ? given : en[0].toUpperCase();
  return initial + ". " + parts.join(" ");
}
const namesById = new Map<number, Set<string>>();

// The same person's Korean full name may only be listed on one club or national card.
const legacyNames: Record<number, string[]> = {
  120191: ["라파엘 팔메이로"], 276545: ["마이클 영"], 115114: ["러스티 그리어"],
  694973: ["폴 스킨스"], 656641: ["제이크 라츠"], 430606: ["마이크 애덤스"],
};
for (const p of index) {
  const names = namesById.get(p.pid) ?? new Set<string>();
  for (const name of [clubShortName(p), ...p.names, ...(legacyNames[p.pid] ?? [])]) {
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
const positionBySubject: Record<string, string> = momentPositions;
const aliasesById: Record<string, string[]> = momentAliases;
const momentEntries = new Map<string, Entry[]>();
const positionsById = new Map<number, Set<string>>();
for (const p of index) {
  if (p.grades.some(g => g.startsWith("WBC"))) continue;
  const all = positionsById.get(p.pid) ?? new Set<string>();
  for (const pos of (positionBySubject[p.team + "/" + p.pid] ?? "").split("/")) {
    if (pos) all.add(pos);
  }
  positionsById.set(p.pid, all);
  for (const alias of aliasesById[p.pid] ?? []) {
    const key = portraitKey(alias);
    const rows = momentEntries.get(key) ?? [...(entries.get("club/" + key) ?? [])];
    if (!rows.includes(p)) rows.push(p);
    momentEntries.set(key, rows);
  }
}

const displayCodes = new Map(Object.entries(portraitGrades).map(([code, label]) => [label, code]));
const yearBySubject: Record<string, number[]> = yearLookup;
function gradeCode(card: string) {
  return displayCodes.get(cardDisplayName(card)) ?? card;
}
function clubSignature(card: string) {
  return card.includes("Signature") && !card.startsWith("WBC");
}
export function usesClubPositions(card: string) {
  const code = gradeCode(card);
  return code === "Moment" || code === "Supreme Moment" || clubSignature(code);
}

// Unknown eligibility must not eliminate a namesake. A generic P or OF can be
// corroborated by an exact role for the same person in another uniform.
function positionMatch(row: Entry, pos: string, hasSavedClub: boolean): boolean | undefined {
  const value = positionBySubject[row.team + "/" + row.pid];
  if (!value) return undefined;
  const positions = value.split("/");
  if (positions.includes(pos)) return true;
  const pitcher = ["SP", "RP", "CP"].includes(pos);
  if (pos === "DH") return positions.some(p => !["SP", "RP", "CP", "P"].includes(p));
  if ((pitcher && positions.includes("P")) || (["CF", "LF", "RF"].includes(pos) && positions.includes("OF"))) {
    // A saved club and pitcher slot distinguish a P-only card from a
    // same-club batter, even when the catalog does not specify its relief role.
    if (hasSavedClub && pitcher && positions.length === 1 && positions[0] === "P") return true;
    return positionsById.get(row.pid)?.has(pos) || undefined;
  }
  return false;
}

function clubCandidates(grade: string, name: string, enName: string, team: string, pos: string, preferredTeam: string, year: number | string = "") {
  grade = gradeCode(grade);
  const embedded = clubSignature(grade) ? nameWithClub(name) : undefined;
  const club = portraitClub(team) || embedded?.team || "";
  const position = pos.trim().toUpperCase().replace(/^(SP|RP|CP)\d+$/, "$1");
  for (const input of [enName, embedded?.name ?? name]) {
    const key = portraitKey(input);
    let named = momentEntries.get(key) ?? entries.get("club/" + key) ?? [];
    if (clubSignature(grade) && key === "닉" && position === "RF" && year !== "" && Number(year) % 100 === 3) {
      named = entries.get("club/" + portraitKey("Trot Nixon")) ?? [];
    }
    let rows = named.filter(p => !club || p.team === club);
    // FA cards may be equipped on a different club from the original uniform.
    if (!rows.length && grade.startsWith("FA Signature")) rows = named;
    if (clubSignature(grade) && rows.length > 1 && year !== "" && Number.isInteger(Number(year))) {
      const season = Number(year) % 100;
      const dated = rows.filter(p => yearBySubject[p.team + "/" + p.pid]?.includes(season));
      if (dated.length) rows = dated;
    }
    if (!rows.length) {
      if (input === enName && named.length) return [];
      continue;
    }
    if (position && club && named.some(p => p.pid !== rows[0].pid) &&
        rows.every(p => positionMatch(p, position, true) === false && !positionsById.get(p.pid)?.has(position)) &&
        named.some(p => p.team !== club && positionMatch(p, position, false) === true)) return [];
    if (position && rows.length > 1) {
      const evidence = rows.map(row => positionMatch(row, position, !!club));
      if (evidence.includes(true)) {
        const compatible = rows.filter((_, i) => evidence[i] !== false);
        const officialGrade = grade;
        const hasGradeAndPosition = rows.some((row, i) => evidence[i] === true && artworkGrades(row).includes(officialGrade));
        rows = hasGradeAndPosition ? compatible.filter(row => artworkGrades(row).includes(officialGrade)) : compatible;
      }
    }
    if (!club && preferredTeam) {
      const preferred = portraitClub(preferredTeam);
      const scoped = rows.filter(p => p.team === preferred);
      if (scoped.length) return scoped;
    }
    return rows;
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
  const rows = candidates(wbc, name, enName, scope).filter(p => p.grades.some(g => g === grade));
  return rows.length === 1 ? rows[0] : undefined;
}

// Club artwork is per player and uniform. Card grades only change its frame.
export function displayPortraitEntry(grade: string, team: string, name: string, enName: string, country: string, pos = "", preferredTeam = "", year: number | string = "") {
  const wbc = grade.startsWith("WBC");
  const scope = scopeOf(wbc, team, country);
  const rows = usesClubPositions(grade) ? clubCandidates(grade, name, enName, team, pos, preferredTeam, year) : candidates(wbc, name, enName, scope);
  // A uniform or card grade cannot distinguish two people with the same name on a team.
  if (rows.some(p => p.pid !== rows[0].pid)) return undefined;
  const eligible = rows.filter(p => artworkGrades(p).includes(grade));
  const pool = eligible.length ? eligible : rows;
  if (!pool.length) return undefined;
  if ((wbc || clubSignature(gradeCode(grade))) && pool.length > 1) return undefined;
  return pool.reduce((a, b) => a.team < b.team ? a : b);
}

export function portraitForTeam(team: string, pid: number) {
  return bySubject.get(team + "/" + pid);
}

export function portraitDisplayGrades(team: string, pid: number) {
  const entry = portraitForTeam(team, pid);
  return entry ? artworkGrades(entry) : [];
}

export function portraitEligibility(team: string, pid: number) {
  return portraitForTeam(team, pid)?.grades ?? [];
}

function clubChoice(p: Entry) {
  return {name:p.names[0], shortName:clubShortName(p), en:p.names[1], team:p.team, file:p.file};
}
function hofChoice(p: typeof hof.players[number], team: string) {
  return {name:p.name, shortName:p.shortName, en:p.enName, team, file:"hof/"+hofPortraitFile(p, team)};
}

// Offer exact candidates from the same scope used for automatic matching.
export function ambiguousPortraitChoices(card: string, name: string, enName: string, team: string, country: string, preferredTeam: string, pos = "", year: number | string = "") {
  if (!name.trim() && !enName.trim()) return [];
  if (card === "명예의 전당" || card.toUpperCase() === "HOF") {
    const players = hofCandidates(card, name, enName, team, pos, preferredTeam);
    if (players.length < 2) return [];
    const club = portraitClub(team);
    const limitToClub = players.some(p => p.teams.includes(club));
    return players.flatMap(p => p.teams.filter(t => !limitToClub || t === club).map(t => hofChoice(p, t)));
  }
  if (usesClubPositions(card)) {
    const rows = clubCandidates(card, name, enName, team, pos, preferredTeam, year);
    if (rows.some(p => p.pid !== rows[0].pid)) return rows.map(clubChoice);
    const eligible = rows.filter(row => artworkGrades(row).includes(gradeCode(card)));
    const pool = eligible.length ? eligible : rows;
    return clubSignature(gradeCode(card)) && pool.length > 1 ? pool.map(clubChoice) : [];
  }
  const wbc = card.toUpperCase().startsWith("WBC");
  const scope = scopeOf(wbc, team || preferredTeam, country);
  let rows = candidates(wbc, name, enName, scope);
  if (!wbc && !team.trim() && !rows.length) rows = candidates(false, name, enName, "");
  return rows.length > 1 ? rows.map(clubChoice) : [];
}

export function searchPortraits(card: string, query: string, preferredClub = "", pos = "") {
  const key = portraitKey(query.trim());
  if (!key) return [];
  const club = portraitClub(preferredClub);
  if (card === "명예의 전당" || card.toUpperCase() === "HOF") {
    return searchHofPlayers(query, pos)
      .flatMap(p => p.teams.map(team => hofChoice(p, team)));
  }
  const wbc = card.toUpperCase().startsWith("WBC");
  if (usesClubPositions(card) && pos) {
    const exact = clubCandidates(card, query, "", "", pos, "");
    if (exact.length) return exact.map(clubChoice).sort((a,b) => Number(b.team === club) - Number(a.team === club));
  }
  const matchingIds = new Set<number>();
  for (const [pid, aliases] of namesById) {
    for (const alias of aliases) {
      if (alias.includes(key)) {
        matchingIds.add(pid);
        break;
      }
    }
  }
  if (usesClubPositions(card)) {
    for (const [alias, rows] of momentEntries) {
      if (alias.includes(key)) for (const p of rows) matchingIds.add(p.pid);
    }
  }
  return index.filter(p => matchingIds.has(p.pid) && p.grades.some(g => g.startsWith("WBC")) === wbc)
    .map(clubChoice).sort((a,b) => Number(b.team === club) - Number(a.team === club));
}
