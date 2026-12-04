import index from "../data/portraitIndex.json";
import {portraitKey} from "./hofClubs";
import {findTeam} from "./mlbTeams";

type Entry = typeof index[number];
const entries = new Map<string, Entry | null>();
const bySubject = new Map(index.map(p => [p.team + "/" + p.pid, p]));
const key = (value: string) => portraitKey(value.replace(/'\d\d$/, "")).normalize("NFD").replace(/\p{M}/gu, "");

for (const p of index) {
  const names = new Set(p.names.map(key));
  for (const name of p.names) {
    const last = name.match(/^[A-Z.]+\.\s*([가-힣]+)$/)?.[1];
    if (last) names.add(key(last));
  }
  for (const grade of p.grades) {
    const teams = grade.startsWith("WBC") ? [p.team, "*"] : [p.team];
    for (const team of teams) for (const name of names) {
      const k = [grade, team, name].join("/");
      if (!entries.has(k)) entries.set(k, p);
      else if (entries.get(k) !== p) entries.set(k, null);
    }
  }
}

export function portraitEntry(grade: string, team: string, name: string, enName = "") {
  const club = findTeam(team)?.id || team;
  const scopes = grade.startsWith("WBC") ? [club, "*"] : [club];
  for (const scope of scopes) for (const alias of [enName, name]) {
    const result = entries.get([grade, scope, key(alias)].join("/"));
    if (result) return result;
  }
}

export function portraitEligibility(team: string, pid: number) {
  return bySubject.get(team + "/" + pid)?.grades ?? [];
}
