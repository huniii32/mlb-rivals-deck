import type { Contestant, MatchStat } from "./lineupMatchup";
import { BATTER_STATS, PITCHER_STATS } from "./engine";

export const partNames = {
  base: "기본", train: "훈련", spec: "특훈", position: "포지션 훈련", other: "기타 보너스",
  manual: "입력 기준값", correction: "최종값 보정", own: "내 스킬", opponent: "상대 스킬",
};
export type PartKey = keyof typeof partNames;
export interface StatPart { key: PartKey; value: number }

export function statBar(side: Contestant, row: MatchStat, index: number) {
  const { player, result } = side;
  const parts: StatPart[] = [];
  const add = (key: PartKey, value: number) => { if (value) parts.push({key,value}); };
  const tracked = index < (player.kind === "batter" ? BATTER_STATS.length : PITCHER_STATS.length);
  if (row.base !== undefined) {
    if (!tracked) {
      add("manual", row.base);
    } else {
      add("base", Number(player.base[index]));
      add("train", Number(player.train[index]));
      add("spec", Number(player.spec[index]));
      add("position", (result.poh[index] ?? 0) + Number(player.extra[index]));
      add("other", Math.round((result.auto[index] - parts.reduce((sum,p) => sum+p.value,0))*100)/100);
      if (result.manual[index]) add("correction", Math.round((row.base - result.auto[index])*100)/100);
    }
  }
  add("own", row.own);
  add("opponent", row.opponent);
  const gain = parts.reduce((sum,p) => sum + Math.max(0,p.value),0);
  const net = Math.round(parts.reduce((sum,p)=>sum+p.value,0)*100)/100;
  return { ...row, parts, gain, net, tracked };
}
export type StatBar = ReturnType<typeof statBar>;
