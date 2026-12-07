import index from "../data/portraitIndex.json";
import {portraitKey} from "./hofClubs";
import {WBC_COUNTRIES} from "./wbcSkills";
import {findTeam} from "./mlbTeams";

type Entry = typeof index[number];
const entries = new Map<string, Entry[]>();
const bySubject = new Map(index.map(p => [p.team + "/" + p.pid, p]));
const key = (value: string) => portraitKey(value.replace(/'\d\d$/, "")).normalize("NFD").replace(/\p{M}/gu, "");

for (const p of index) {
  const names = new Set(p.names.map(key));
  for (const name of p.names) {
    const last = name.match(/^[A-Z.]+\.\s*([가-힣]+)$/)?.[1];
    if (last) names.add(key(last));
  }
  const teams = p.grades.some(g => g.startsWith("WBC")) ? [p.team, "*"] : [p.team];
  for (const team of teams) for (const name of names) {
    const k = team + "/" + name;
    const matches = entries.get(k);
    if (matches) matches.push(p);
    else entries.set(k, [p]);
  }
}

export function portraitEntry(grade: string, team: string, name: string, enName = "", country = "") {
  const club = findTeam(team)?.id || team;
  const nationalTeam = (WBC_COUNTRIES[country] || country).replace(/\s/g, "");
  const scopes = grade.startsWith("WBC") ? (nationalTeam ? [nationalTeam] : [club, "*"]) : [club];
  for (const scope of scopes) for (const alias of [enName, name]) {
    if (!alias) continue;
    const matches = entries.get(scope + "/" + key(alias))?.filter(p => p.grades.includes(grade));
    if (matches?.length === 1) return matches[0];
  }
}

export function portraitForTeam(team: string, pid: number) {
  return bySubject.get(team + "/" + pid);
}

export function portraitEligibility(team: string, pid: number) {
  return portraitForTeam(team, pid)?.grades ?? [];
}
