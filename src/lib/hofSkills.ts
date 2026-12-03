import type { Kind, PlayerInput } from "./engine";
import { bullpenRole } from "./bullpen";

export const HOF19_NOTICE = "https://community.withhive.com/MLB9IRIVALS/ko/board/10/18709";
const levels = ["D", "C", "B", "A", "S0", "S1"] as const;
const rows: {kind: Kind; name: string; score: number; formula: string; source: string}[] = [];
function add(kind: Kind, name: string, score: number, formula: string) {
  rows.push({kind, name, score: Math.round(score * 100) / 100, formula, source: HOF19_NOTICE});
}

levels.forEach((level, i) => {
  // Four plate appearances matches the existing ranked-offense average.
  const early = 12 + 2 * i;
  for (const cf of [false, true]) {
    const field = cf ? 6 + i : 0;
    add("batter", `[${level}] 퀴라소 키드 (CF ${cf ? "O" : "X"}, 평균 4타석)`,
      (field + early / 2) * 2.4, `(${field} + ${early} × 2/4타석) × 2.4 · 수비·인내는 평가 가중치 제외`);
  }
  for (const active of [false, true]) {
    const buff = active ? 2 * (i + 1) : 0;
    add("pitcher", `[${level}] 후트 (구속>인내 ${active ? "O" : "X"})`,
      (3 + i) * 2.4 + buff * 2.35, `상대 파워·정확·선구 −${3+i} × 2.4 (감소 이득) + 구위·변화 ${buff} × 2.35`);
  }
  const own = level === "S1" ? 13 : 2 * (i + 1);
  add("pitcher", `[${level}] 핸들바 히어로`, own * 2.35,
    `구위·변화 ${own} × 2.35 · CP 배치 시 6회부터 팀 효과는 덱에 별도 반영`);
});
export const HOF19_SKILLS = rows;

const normalized = (s: string) => s.normalize("NFKC").replace(/\s/g, "").toLowerCase();
const byName = new Map(rows.map(row => [normalized(row.name),row]));
const isHof = (p: PlayerInput) => /명예의전당|hof/i.test(p.card.replace(/\s/g, ""));

export function resolveHofSkill(p: PlayerInput, name: string) {
  const row = byName.get(normalized(name));
  if (!row) return;
  if (p.kind !== row.kind || !isHof(p)) return {name: row.name, inactive: true, note: "HOF 전용 스킬 미적용"};
  if (row.name.includes("퀴라소 키드")) {
    const cf = p.pos === "CF";
    return {name: row.name.replace(/CF [OX]/, cf ? "CF O" : "CF X"), note: `실제 배치 ${p.pos} · 4타석 평균`};
  }
  return {name: row.name, note: row.name.includes("후트") ? "상대 인내 조건은 선택값 기준" : "개인 효과"};
}

/** Ranked nine-inning estimate. Count an overlapping team buff once at its strongest level. */
export function handlebarTeamLevel(players: PlayerInput[]) {
  let amount = 0;
  for (const p of players) {
    if (!p.name.trim() || !isHof(p) || bullpenRole(p) !== "closer") continue;
    for (const skill of p.skills) {
      const row = byName.get(normalized(skill));
      if (row?.name.endsWith("핸들바 히어로")) amount = Math.max(amount, row.name.startsWith("[S1]") ? 2 : 1);
    }
  }
  return amount;
}
