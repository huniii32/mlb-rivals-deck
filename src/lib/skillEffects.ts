import { currentSkillName } from "./skillLabels";
import type { Kind } from "./engine";
import { WBC_SOURCE } from "./wbcSkills";

export type EffectTarget = "본인" | "상대 투수" | "상대 타자" | "팀 타자" | "등판 중인 팀 투수";
export type MatchRule = "always" | "country2" | "country4" | "leadoff" | "firstStarter" | "keystone" | "catcher" | "hitOrder"
  | "relief" | "secondPitcher" | "tieBehind" | "tieAhead" | "firstThreeOuts" | "velocity" | "firstThreeBatters"
  | "starter" | "relieverRole" | "closer" | "topTwo" | "emptyBases" | "inZone" | "pull" | "opposite" | "bullpen" | "rankLive"
  | "leagueLive" | "runner" | "league" | "home" | "away" | "firstTwoPA" | "firstSevenBatters";
export type MatchFormula = "specialDeck" | "maestro" | "contact2" | "frontLoadedPA" | { perAppearance: number } | { byInning: [number,number,number] } | { reliefStart: number } | { percent: number; basis: "stamina" | "runField" };
export interface StatEffect {
  rule: MatchRule;
  formula?: MatchFormula;
  target: EffectTarget;
  stats: string[];
  change: number | string;
  when: string;
  selected?: boolean;
}
interface Description { source: string; published?: string; note?: string; effects: StatEffect[] }
export function effectSourceLabel(url: string, published?: string) {
  if (url.startsWith("https://gamewith.jp/")) return "GameWith · S레벨 공략";
  return published ? published + " 공지 당시 효과" : "공식 효과 설명";
}

const pitch = "구위 변화", hit = "파워 정확 선구", all = "전체";
const row = (target: EffectTarget, stats: string, change: number | string, when = "기본 효과", selected?: boolean, rule: MatchRule = "always", formula?: MatchFormula): StatEffect =>
  ({ target, stats: stats.split(" "), change, when, selected, rule, formula });
const source = (id: number, board = 9) => `https://community.withhive.com/MLB9IRIVALS/ko/board/${board}/${id}`;
const matchVariant = (variant: string, yes: RegExp, no: RegExp) =>
  yes.test(variant) ? true : no.test(variant) ? false : undefined;

export function skillEffects(kind: Kind, label: string): Description | undefined {
  const parsed = /^\[(S[0-4]?|[DCBA])\]\s*([^（(]+)(.*)$/i.exec(label.trim());
  if (!parsed) return;
  const [, grade, rawName, variant] = parsed;
  const level = ["D", "C", "B", "A", "S0", "S1", "S2", "S3", "S4"].indexOf(grade === "S" ? "S0" : grade);
  if (level < 0) return;
  const name = currentSkillName(rawName).replace(/WORLD BASEBALL CLASSIC/i, "WBC").replace(/\s/g, "").toUpperCase();
  const batter = kind === "batter";
  const enemy = batter ? "상대 투수" : "상대 타자";
  const own = (stats: string, change: number | string, when?: string, selected?: boolean, rule?: MatchRule, formula?: MatchFormula) => row("본인", stats, change, when, selected, rule, formula);
  const opp = (stats: string, change: number, when?: string, selected?: boolean, rule?: MatchRule) => row(enemy, stats, -change, when, selected, rule);
  const describe = (url: string, ...effects: StatEffect[]) => ({source: url, effects});
  const ox = matchVariant(variant, /O\s*\)?$/, /X\s*\)?$/);
  if (level >= 4 && level <= 6 && ["WBC키스톤", "WBC사령관", "WBC하모니", "WBC스타터"].includes(name)) {
    if (!batter && name !== "WBC하모니") return;
    const tierBonus = level - 4;
    const base = opp(batter ? pitch : "파워 정확", 6 + tierBonus);
    if (name === "WBC하모니") {
      const stats = batter ? hit : pitch;
      return describe(WBC_SOURCE, base,
        own(stats, 5, "자신 포함 동일 국가 WBC 선수 2명 이상", matchVariant(variant, /2~3명|4명 이상/, /1명/), "country2"),
        own(stats, 7, "동일 국가 WBC 선수 4명 이상이면 추가", matchVariant(variant, /4명 이상/, /1명|2~3명/), "country4"));
    }
    if (name === "WBC스타터") return describe(source(16182, 10), base, own(all, 7 + tierBonus, "1번 타순 배치", ox, "leadoff"));
    const keystone = name === "WBC키스톤";
    return describe(WBC_SOURCE, base, own(keystone ? hit + " 수비" : all, 9 + tierBonus, keystone ? "SS 또는 2B 배치" : "포수 배치", ox, keystone ? "keystone" : "catcher"));
  }
  // Notice rows explicitly list D through SS+ (now S2).
  if (level <= 6 && ((!batter && name === "하드트레이닝") || (batter && name === "5툴플레이어"))) {
    const percent = batter ? [1,1,2,2,2,3,3][level] : [5,5,5,5,5,6,6][level];
    const formula: MatchFormula = {percent, basis: batter ? "runField" : "stamina"};
    const effects = batter ? [own("주루 수비", [2,3,4,5,6,7,9][level])] : [own("구속", level + 1), own(pitch + " 제구", 1)];
    effects.push(own(batter ? "파워 정확" : pitch + " 제구", `${batter ? "주루+수비" : "지구력"}의 ${percent}% 증가`, undefined, undefined, "always", formula));
    return {source: source(7711), published: "2024-09-26", effects};
  }
  if (name === "철마" && batter && level <= 5) {
    return describe(source(15811), own(all, [5,7,9,11,13,16][level]));
  }
  if (name === "유일무이" && !batter && level <= 7) {
    return describe(source(11519), opp(hit + " 인내", [1,2,2,3,3,4,5,6][level]),
      own(pitch + " 구속 제구", [1,1,2,3,4,5,7,9][level], "1선발 배치", ox, "firstStarter"));
  }
  if (name === "포수리드" && batter && level <= 7) {
    const team = (stat: string, change: number) => row("등판 중인 팀 투수", stat, change, "포수 배치", undefined, "catcher");
    return describe(source(11519), own("정확 인내", level + 1),
      team("구속", [1,1,1,1,1,1,2,2][level]), team("변화", [0,1,1,1,1,1,1,2][level]),
      team("제구", [0,0,0,1,1,1,1,1][level]), team("구위", [0,0,0,0,0,1,1,1][level]));
  }
  if (name === "결속력") return describe(source(13363), opp(batter ? "변화" : "정확", 2 + level),
    own(batter ? hit : pitch + " 제구", "스페셜 덱스코어의 1% 증가 (소수점 버림)", undefined, undefined, "always", "specialDeck"));
  const rp = "중계 투수로 등판";
  if (!batter && name === "신속한처리") {
    const start = 6 + 2 * level;
    const outs = /\((\d+)아웃 처리\)/.exec(variant);
    return describe(source(17979), own(pitch, outs ? Math.max(2, start - Number(outs[1])) : `+${start}에서 처리한 아웃당 1 감소 (최소 +2)`,
      outs ? `${rp} 후 ${outs[1]}아웃 처리 · 강판 전까지` : `${rp} 후 강판 전까지`, undefined, "relief", { reliefStart: start }));
  }
  if (!batter && level <= 6) {
    const base = [2, 3, 3, 4, 4, 6, 9][level];
    if (name === "컴백플래그") {
      const selected = matchVariant(variant, /열세 O|동점·지고 있음/, /열세 X|\(리드\)/);
      const when = "중계 등판 후 동점 또는 열세";
      return describe(source(17590), own(pitch, base, rp, undefined, "relief"), own(pitch, [2,3,4,5,6,8,11][level], when, selected, "tieBehind"),
        row("팀 타자", "파워 정확", [1,1,2,2,3,3,4][level], when + " · 팀 공격 시", selected, "tieBehind"));
    }
    if (name === "승리공식") return describe(source(17590), own(pitch, base, rp, undefined, "relief"),
      opp(hit, [4,5,6,7,8,10,13][level], "중계 등판 후 동점 또는 리드", matchVariant(variant, /리드 O|동점·리드\)/, /리드 X|지고 있음/), "tieAhead"));
    if (name === "레버리지릴리버") return describe(source(17590), opp(hit, base, rp, undefined, "relief"),
      opp("파워 정확 인내", [7,8,9,10,11,13,16][level], "중계 등판 후 첫 3아웃을 잡기 전", matchVariant(variant, /3아웃 O|3아웃 이전/, /3아웃 X|3아웃 이후/), "firstThreeOuts"));
  }
  if (level <= 7 && (name === "빌드업" || name === "오버페이스")) {
    const building = name === "빌드업";
    const opponent = opp(batter ? (building ? "변화" : "구위") : (building ? "정확" : "파워"),
      batter && building ? [1,1,2,2,3,4,5,6][level] : level + 1);
    if (!batter) return describe(source(13020,10), opponent, own(pitch, building ? "2 / 5 / 7" : "7 / 5 / 2",
      "1~3회 / 4~6회 / 7~9회", undefined, "always", {byInning: building ? [2,5,7] : [7,5,2]}));
    const step = level >= 5 ? 3 : 2;
    return describe(source(13020,10), opponent, building
      ? own(hit, `타석당 +${step} (최대 +10)`, "첫 7타석", undefined, "always", {perAppearance: step})
      : own("파워 정확", "+8 / +6 / +4 / +2", "첫 7타석", undefined, "always", "frontLoadedPA"));
  }
  if (!batter && name === "전문화" && level <= 6) return describe(source(7711), own(pitch, level + 2),
    own("지구력", level + 3, "선발 등판", undefined, "starter"), own("제구", level + 3, "중계 등판", undefined, "relieverRole"),
    own("구속", level + 3, "마무리 등판", undefined, "closer"));
  if (batter && name === "배팅머신" && (level === 4 || level === 6))
    return describe(source(level === 4 ? 178 : 6425, 23), own(hit, level === 4 ? 6 : 8));
  if (!batter && name === "집중력" && level <= 7)
    return describe(source(11519), opp("파워 정확", [1,1,2,2,3,3,4,5][level]),
      own(pitch, level + 1, "주자가 있을 때", undefined, "runner"));
  if (level !== 4) return;
  const hofGuide = "https://gamewith.jp/mlb9inrivals/564730";
  const goldGuide = "https://gamewith.jp/mlb9inrivals/428645";
  const contact = (stats: string) => own(stats, "스킬 적용 전 정확의 2%", "스킬 적용 전 정확의 2%", undefined, "always", "contact2");
  if (batter && name === "하드히터") return describe(hofGuide, opp("구속 변화 구위 제구", 3),
    own("파워", 5, "스트라이크 존 안의 공 타격", undefined, "inZone"),
    own("파워", 10, "당겨치기", undefined, "pull"), own("정확", 10, "밀어치기", undefined, "opposite"));
  if (batter && name === "자유스윙") return describe(hofGuide, own(hit, 5), contact("파워"),
    opp("구속 변화 구위", 3, "주자 없음", undefined, "emptyBases"));
  if (batter && name === "스피드&컨택") return {...describe(hofGuide, opp(pitch, 5), contact("파워 정확"),
    own(hit + " 주루", 6, "1·2번 타순", undefined, "topTwo")), note: "평균 타구 각도 −3"};
  if (name === "순위경쟁") return describe(goldGuide, own(batter ? "파워 정확 인내" : pitch + " 제구", 5),
    own(batter ? "파워 인내 수비" : pitch + " 수비", 1, batter ? "랭킹 대전·랭킹 토너먼트·라이브 매치·타점 배틀·랭킹 슬러거" : "랭킹 대전·랭킹 토너먼트·라이브 매치", undefined, "rankLive"));
  if (!batter && name === "더블스토퍼") return describe(goldGuide, own(pitch, 4),
    opp(hit, 6, "중계 또는 마무리 등판", undefined, "bullpen"));
  switch (name) {
    case "파워피쳐": return batter ? undefined : describe(source(16259), own(pitch, 10),
      opp(hit, 10, "이 투수의 구속이 현재 상대 타자의 인내보다 높을 때", ox, "velocity"));
    case "벌크릴리버": return batter ? undefined : describe(source(18867), opp(hit, 9),
      own(pitch, 8, "동점 또는 열세", matchVariant(variant, /동점·열세/, /리드/), "tieBehind"),
      own(pitch, 6, "팀의 두 번째 투수로 등판", ox, "secondPitcher"));
    case "릴리프앵커": return batter ? undefined : describe(source(15297), own(pitch + " 제구", 6),
      own(pitch, 8, "등판 후 첫 3타자", undefined, "firstThreeBatters"), opp(hit, 9, "동점 또는 리드", undefined, "tieAhead"));
    case "마에스트로": return batter ? undefined : describe(source(16393, 10), opp(all, 11),
      own(pitch, "아웃당 +1 (최대 +12)", "등판 후 처리한 아웃 기준 · 강판 전까지", undefined, "always", "maestro"));
    case "WAR리더": return describe(source(17979), own(batter ? hit : pitch, 9), opp(batter ? pitch : hit, 6));
    case "2026퍼포머트리오": return describe(source(17979), own(all, 10), own(all, 10, "리그 모드 또는 라이브 매치", variant.includes("랭대") ? false : undefined, "leagueLive"));
    case "2025퍼포머트리오": return describe(source(13020, 10), own(all, 7),
      batter ? opp(pitch, 3, "주자가 있을 때", undefined, "runner") : row("팀 타자", "파워 정확", 2, "등판 후 팀 공격 시"));
    case "키플레이어": return describe(source(16259), own(all, 6), own(all, 8, "리그 모드", undefined, "league"));
    case "FREEAGENT": return describe(source(13693, 10), own(all, 5),
      own(batter ? "파워 정확 인내" : pitch + " 지구력", 5, "홈 경기", undefined, "home"), opp(batter ? pitch + " 지구력" : "파워 정확 인내", 5, "원정 경기", undefined, "away"));
    case "히트머신": return !batter ? undefined : describe(source(11960), opp(pitch, 4), own(all, 6, "1·2·6·7·8·9번 타순 배치", ox, "hitOrder"));
    case "커맨더": return !batter ? undefined : describe(source(14056, 10), own(all, 5),
      row("등판 중인 팀 투수", "변화", 1, "포수 배치 시", undefined, "catcher"), row("등판 중인 팀 투수", "구위", 2, "포수 배치 시", undefined, "catcher"));
    case "핫스타트": return describe(source(11141), opp(all, 6),
      own(batter ? hit + " 인내" : pitch + " 구속 제구", 6, batter ? "두 번째 타석까지" : "등판 후 첫 7타자", undefined, batter ? "firstTwoPA" : "firstSevenBatters"));
    default: return;
  }
}
