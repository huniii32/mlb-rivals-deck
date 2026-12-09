import assert from "node:assert/strict";
import {blankPlayer, DEFAULT_CHEM} from "../../src/lib/deck";
import {deckPlayerResults, skillScore} from "../../src/lib/engine";
import {handlebarTeamLevel} from "../../src/lib/hofSkills";
import {presetFromPlayer} from "../../src/lib/simulatorPreset";
import {createScoreEvaluator} from "../../src/lib/simulatorScore";
import {availableSkills, POSITIONS, PROBABILITY_DATA, TICKETS, type SimPosition, type Ticket} from "../../src/lib/skillSimulator";

const tables = {overrides:{}, customs:[]};
assert.ok(PROBABILITY_DATA.asOf >= "2026-12-03");
for (const position of Object.keys(POSITIONS) as SimPosition[]) {
  for (const ticket of Object.keys(TICKETS) as Ticket[]) {
    const settings = {card:"hof" as const, position, ticket, protectS:true, momentSkill:""};
    const pool = availableSkills(settings);
    const scores = createScoreEvaluator(settings, tables);
    for (const [name, positions] of [["퀴라소 키드", ["CF"]], ["후트", ["SP","RP","CP"]], ["핸들바 히어로", ["CP"]]] as const) {
      const eligible = (positions as readonly string[]).includes(position);
      assert.equal(pool.some(s => s.name === name), eligible);
      assert.equal(scores.selected.has("HOF:"+name), eligible);
      assert.ok(!availableSkills({...settings, card:"normal"}).some(s => s.name === name));
    }
  }
}
assert.equal(skillScore("pitcher","[S0] 후트 (구속>인내 O)",tables),40.3);
assert.equal(skillScore("pitcher","[S0] 후트 (구속>인내 X)",tables),16.8);
assert.equal(skillScore("pitcher","[D] 핸들바 히어로",tables),4.7);
assert.equal(skillScore("pitcher","[S1] 핸들바 히어로",tables),30.55);

const batter = blankPlayer(17, "batter", "CF", 1);
batter.card = "명예의 전당";
batter.name = "중견수";
batter.skills[0] = "[S0] 퀴라소 키드 (CF X, 평균 4타석)";
const closer = blankPlayer(30, "pitcher", "CP1", "");
closer.card = "명예의 전당";
closer.name = "마무리";
closer.skills[0] = "[S1] 핸들바 히어로";
const deck = {players:[batter,closer], chem:{...DEFAULT_CHEM}, flags:{}, yearInputs:{}};
const calculate = () => deckPlayerResults(deck,tables);
assert.equal(calculate()[0].skill,48);
assert.equal(calculate()[1].skill,30.55);
assert.equal(handlebarTeamLevel([closer,{...closer,skills:["[S0] 핸들바 히어로","","",""]}]),2);
const active = calculate();
closer.bullpenRole = "winning";
const inactive = calculate();
for (const [index,weight] of [2,2.35].entries()) assert.ok(Math.abs(active[index].team-inactive[index].team-2*4/9*weight)<1e-8);
assert.equal(inactive[1].skill,30.55);
closer.bullpenRole = "closer";
assert.equal(handlebarTeamLevel([{...closer,name:""}]),0);
assert.equal(handlebarTeamLevel([{...closer,card:"시그니처"}]),0);
batter.pos = "DH";
assert.equal(calculate()[0].skill,24);
const preset = presetFromPlayer(batter,tables);
assert.equal(preset.settings.position,"CF");
assert.equal(preset.choices["HOF:퀴라소 키드"],batter.skills[0]);
batter.card = "시그니처";
assert.equal(calculate()[0].skill,0);
console.log("19차 HOF 3종 변경권·포지션·선수 편집·팀 효과 검증 통과");
