import { BATTER_STATS, PITCHER_STATS, type Kind, type PlayerInput, type PlayerResult } from "./engine";
import { bullpenRole } from "./bullpen";
import { skillEffects, type MatchRule, type StatEffect } from "./skillEffects";
import { isWbcCard, resolveWbcSkill } from "./wbcSkills";

export const matchStats = {
  batter: [...BATTER_STATS, "인내", "주루", "수비"],
  pitcher: [...PITCHER_STATS, "구속", "제구", "지구력", "수비"],
};
export interface Contestant { player: PlayerInput; result: PlayerResult }
export interface Situation {
  score: "tie" | "ahead" | "behind";
  mode: "rank" | "league" | "live";
  secondPitcher?: boolean;
  batterHome: boolean;
  runners: boolean;
  zone?: "inside" | "outside";
  direction?: "pull" | "center" | "opposite";
  inning: number;
  outs: number;
  faced: number;
  appearance: number;
  specialDeck?: number;
}
export const initialSituation: Situation = {
  score: "tie", mode: "rank", batterHome: true, runners: false, inning: 1, outs: 0, faced: 1, appearance: 1,
};
export function matchupSituation(pitcher: PlayerInput | undefined, overrides: Partial<Situation>): Situation {
  const bulk = pitcher?.skills.find(name => /벌크\s*릴리버/.test(name));
  const effects = bulk && skillEffects("pitcher", bulk)?.effects;
  if (!effects) return {...initialSituation, ...overrides};
  return {
    ...initialSituation,
    score: effects.find(e => e.rule === "tieBehind")?.selected === false ? "ahead" : "tie",
    secondPitcher: effects.find(e => e.rule === "secondPitcher")?.selected,
    ...overrides,
  };
}
type Stats = Partial<Record<string, number>>;
export type ExtraStats = Record<Kind, Stats>;
export interface MatchStat { stat: string; base?: number; own: number; opponent: number }
export interface EffectLine { description: string; status: "applied" | "off" | "unknown" }
export interface MatchSkill { name: string; lines: EffectLine[]; note?: string; source?: string; published?: string }

export function calculateMatchup(batter: Contestant | undefined, pitcher: Contestant | undefined, roster: PlayerInput[], s: Situation, extra: ExtraStats) {
  const stats = (kind: Kind, side?: Contestant): MatchStat[] => {
    const tracked = kind === "batter" ? BATTER_STATS.length : PITCHER_STATS.length;
    return matchStats[kind].map((stat, i) => ({
      stat, base: !side ? undefined : i < tracked ? side.result.final[i] : extra[kind][stat], own: 0, opponent: 0,
    }));
  };
  // An unknown opponent has stat names for outgoing effects, but no baseline or skills.
  const totals = { batter: stats("batter", batter), pitcher: stats("pitcher", pitcher) };
  const conditionalReductions: {skill: string; when: string; stats: string[]; delta: number; unknown: boolean}[] = [];
  const skills: Record<Kind, MatchSkill[]> = { batter: [], pitcher: [] };
  const controls = new Set<keyof Situation | "velocity">();
  const relief = pitcher ? bullpenRole(pitcher.player) : null;
  const isRelief = relief !== null && relief !== "closer";
  let partial = false;
  let usesRatio = false;

  function active(rule: MatchRule, p: PlayerInput, selected?: boolean): boolean | undefined {
    switch (rule) {
      case "always": return true;
      case "country2": case "country4": return selected;
      case "firstStarter": return p.pos === "SP1";
      case "keystone": return ["SS", "2B"].includes(p.pos);
      case "catcher": return p.pos === "C";
      case "leadoff": return p.order === "" ? undefined : p.order === 1;
      case "hitOrder": return p.order === "" ? undefined : [1,2,6,7,8,9].includes(p.order);
      case "relief": return isRelief;
      case "firstThreeOuts": controls.add("outs"); return s.outs < 3;
      case "firstThreeBatters": controls.add("faced"); return s.faced <= 3;
      case "firstSevenBatters": controls.add("faced"); return s.faced <= 7;
      case "firstTwoPA": controls.add("appearance"); return s.appearance <= 2;
      case "starter": return p.pos.startsWith("SP");
      case "relieverRole": return isRelief;
      case "closer": return relief === "closer";
      case "bullpen": return relief !== null;
      case "rankLive": controls.add("mode"); return s.mode === "rank" || s.mode === "live";
      case "topTwo": return p.order === "" ? undefined : p.order === 1 || p.order === 2;
      case "inZone": controls.add("zone"); return s.zone === undefined ? undefined : s.zone === "inside";
      case "pull": case "opposite": controls.add("direction"); return s.direction === undefined ? undefined : s.direction === rule;
      case "emptyBases": controls.add("runners"); return !s.runners;
      case "runner": controls.add("runners"); return s.runners;
      case "secondPitcher": controls.add("secondPitcher"); return s.secondPitcher ?? false;
      case "tieBehind": controls.add("score"); return s.score !== "ahead";
      case "tieAhead": controls.add("score"); return s.score !== "behind";
      case "league": controls.add("mode"); return s.mode === "league";
      case "leagueLive": controls.add("mode"); return s.mode !== "rank";
      case "home": case "away": {
        controls.add("batterHome");
        const home = p.kind === "batter" ? s.batterHome : !s.batterHome;
        return rule === "home" ? home : !home;
      }
      case "velocity": {
        controls.add("velocity");
        const speed = extra.pitcher["구속"], patience = extra.batter["인내"];
        return !batter || !pitcher || speed === undefined || patience === undefined ? undefined : speed > patience;
      }
    }
  }
  function amount(effect: StatEffect, name: string, kind: Kind) {
    if (effect.formula === "frontLoadedPA") {
      controls.add("appearance");
      return s.appearance <= 7 ? Math.max(2, 10 - 2 * s.appearance) : 0;
    }
    if (effect.formula === "contact2") {
      const contact = totals.batter.find(r => r.stat === "정확")?.base;
      return contact === undefined ? undefined : contact * 2 / 100;
    }
    if (effect.formula === "specialDeck") {
      controls.add("specialDeck");
      if (s.specialDeck !== undefined) return Math.floor(s.specialDeck / 100);
      const range = /스덱코\s*(\d+)\s*[-~]\s*(\d+)/.exec(name);
      if (range && Math.floor(+range[1] / 100) === Math.floor(+range[2] / 100)) return Math.floor(+range[1] / 100);
      return;
    }
    if (effect.formula === "maestro") { controls.add("outs"); return Math.min(12, s.outs); }
    const formula = effect.formula;
    if (typeof formula === "object") {
      if ("byInning" in formula) {
        controls.add("inning");
        return formula.byInning[Math.floor((s.inning - 1) / 3)] ?? 0;
      }
      if ("perAppearance" in formula) {
        controls.add("appearance");
        return s.appearance <= 7 ? Math.min(10, s.appearance * formula.perAppearance) : 0;
      }
      if ("reliefStart" in formula) { controls.add("outs"); return Math.max(2, formula.reliefStart - s.outs); }
      usesRatio = true;
      const sourceStats = formula.basis === "stamina" ? ["지구력"] : ["주루","수비"];
      const values = sourceStats.map(stat => extra[kind][stat]);
      const scaled = (value: number) => Math.floor(value * formula.percent / 100);
      if (values.every((v): v is number => v !== undefined)) return scaled(values.reduce((a,b)=>a+b,0));
      if (values.some(v => v !== undefined)) return;
      const range = (formula.basis === "stamina" ? /\(지\s*(\d+)-(\d+)/ : /\(주수\s*(\d+)-(\d+)/).exec(name);
      if (range && +range[1] <= +range[2] && scaled(+range[1]) === scaled(+range[2])) return scaled(+range[1]);
      return;
    }
    return typeof effect.change === "number" ? effect.change : undefined;
  }
  for (const side of [batter, pitcher]) {
    if (!side) continue;
    const {player} = side;
    const kind = player.kind;
    const opponent = kind === "batter" ? "pitcher" : "batter";
    for (const [slot, name] of player.skills.entries()) {
      if (!name.trim()) continue;
      const skill: MatchSkill = { name, lines: [] };
      skills[kind].push(skill);
      const wbc = resolveWbcSkill(player, name.replace(/^\[S\]/, "[S0]"), roster, slot);
      const description = skillEffects(kind, wbc?.name ?? name);
      if (!description) {
        partial = true;
        skill.lines.push({status:"unknown", description:"이 스킬·레벨은 그래프 자동 합산 미지원. 스킬 입력란의 ‘능력치 효과’에서 참고 자료를 확인하세요."});
        continue;
      }
      skill.source = description.source;
      skill.note = description.note;
      skill.published = description.published;
      const rpOnly = description.effects.some(e => e.rule === "relief");
      if ((rpOnly && !isRelief) || (/\bWBC\b|WORLD BASEBALL CLASSIC/i.test(name) && !isWbcCard(player.card))) {
        skill.lines.push({status:"off", description:rpOnly ? "중계 투수 전용" : "WBC 카드 전용"});
        continue;
      }
      for (const effect of description.effects) {
        const target = effect.target;
        if (target === "팀 타자" || target === "등판 중인 팀 투수") {
          skill.lines.push({status:"off", description:`${target} ${effect.stats.join("·")} +${effect.change} · 팀 동료 전용`});
          continue;
        }
        const on = active(effect.rule, player, wbc?.name ? effect.selected : undefined);
        const delta = amount(effect, name, kind);
        const self = target === "본인";
        const when = typeof effect.formula === "object" && "reliefStart" in effect.formula ? "중계 등판 후 현재 아웃 수 기준" : effect.when;
        const ratio = typeof effect.formula === "object" && "basis" in effect.formula ? String(effect.change) : "";
        const detail = `${ratio || when} · ${target} ${effect.stats.join("·")}`;
        if ((!batter || !pitcher) && !self && on !== true && delta !== undefined && delta < 0) {
          conditionalReductions.push({skill:name, when, stats:effect.stats, delta, unknown:on === undefined});
        }
        if (on === false) { skill.lines.push({status:"off", description:detail}); continue; }
        if (on === undefined || delta === undefined) {
          partial = true;
          skill.lines.push({status:"unknown", description:detail + " · 조건 또는 수치 미확인"});
          continue;
        }
        let fallback = "";
        if (effect.formula === "specialDeck" && s.specialDeck === undefined) fallback = " (저장된 스덱코 구간)";
        if (ratio && extra[kind][kind === "batter" ? "주루" : "지구력"] === undefined) fallback = " (저장된 능력치 구간)";
        skill.lines.push({status:"applied", description:`${detail} ${delta >= 0 ? "+" : ""}${delta}${fallback}`});
        for (const row of totals[self ? kind : opponent]) {
          if (effect.stats.includes("전체") || effect.stats.includes(row.stat)) row[self ? "own" : "opponent"] += delta;
        }
      }
    }
  }
  return { totals, skills, controls, partial, usesRatio, conditionalReductions };
}
