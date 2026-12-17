import assert from "node:assert/strict";
import { blankPlayer, DEFAULT_CHEM } from "../../src/lib/deck";
import { deckPlayerResults, type PlayerInput } from "../../src/lib/engine";
import { calculateMatchup, matchupSituation, initialSituation, type Situation, type ExtraStats } from "../../src/lib/lineupMatchup";

const batter = blankPlayer(11, "batter", "C", 1);
const pitcher = blankPlayer(22, "pitcher", "SP1", "");
batter.name = "타자"; pitcher.name = "투수";
batter.finalOv = [150,160,170]; pitcher.finalOv = [180,190,""];
function run(s: Partial<Situation> = {}, extra: ExtraStats = {batter:{},pitcher:{}}, p: PlayerInput = pitcher) {
  const players = [batter,p];
  const results = deckPlayerResults({players,chem:DEFAULT_CHEM,flags:{},yearInputs:{}},{overrides:{},customs:[]});
  return calculateMatchup({player:batter,result:results[0]}, {player:p,result:results[1]}, players, {...initialSituation,...s},extra);
}
batter.skills = ["[S0] WAR 리더","[S0] 커맨더(투수버프X)","",""];
pitcher.skills = ["[S0] 마에스트로(선발)","[S0] 파워 피쳐(구속>인내) X","",""];
let r = run({outs:4},{pitcher:{"구속":170},batter:{"인내":150}});
assert.deepEqual(r.totals.batter[0], {stat:"파워",base:150,own:14,opponent:-21});
assert.deepEqual(r.totals.pitcher[0], {stat:"변화",base:180,own:14,opponent:-6});
assert.equal(r.partial,false);
assert.equal(run().partial,true);
assert.equal(run({}, {pitcher:{"구속":150},batter:{"인내":150}}).totals.batter[0].opponent,-11);
pitcher.skills = ["[S0] 승리 공식 (중계, 동점·리드 O)","[S0] 컴백 플래그 (중계, 동점·열세 O, 팀버프 X)","",""];
assert.equal(run().totals.pitcher[0].own,0);
const rp = {...pitcher,excelRow:27,pos:"RP1"};
r=run({score:"behind"},undefined,rp);
assert.equal(r.totals.pitcher[0].own,14);
assert.equal(r.totals.batter[0].opponent,0);
assert.equal(r.totals.batter[0].own,14);
batter.skills = ["[S1] 결속력 (스덱코 600-699)","[S0] 미등록","",""];
assert.equal(run().totals.batter[1].own,6);
assert.equal(run({specialDeck:702}).totals.batter[1].own,7);
assert.equal(run().partial,true);
batter.skills = ["[S2] WBC 키스톤 (SS·2B O)","","",""];
assert.equal(run().totals.pitcher[0].opponent,0);
batter.card="WBC 시그니처";
assert.equal(run().totals.pitcher[0].opponent,-8);
assert.equal(run().totals.batter[0].own,0);
batter.pos="SS";
assert.equal(run().totals.batter[0].own,11);
batter.skills=["[S0] FREE AGENT","","",""];pitcher.skills=["[S0] FREE AGENT","","",""];
assert.equal(run().totals.batter[0].opponent,-5);
assert.equal(run({batterHome:false}).totals.pitcher[0].opponent,-5);
console.log("Lineup matchup: stacked deltas, opponent routing, missing values, role, situation, dex score, actual WBC eligibility and home sides passed.");
batter.skills=["[S1] 5툴 플레이어 (주수 300-333)","","",""];pitcher.skills=["[S1] 하드 트레이닝 (지 150-166)","","",""];
r=run();
assert.equal(r.totals.batter[0].own,9);
assert.equal(r.totals.pitcher[0].own,10);
r=run({}, {batter:{"주루":150,"수비":190},pitcher:{"지구력":170}});
assert.equal(r.totals.batter[0].own,10);
assert.equal(r.totals.pitcher[0].own,11);

// The selected pitcher can inflict a known debuff before the opposing batter is known.
pitcher.skills = ["[S0] 마에스트로(선발)","[S0] 파워 피쳐(구속>인내) O","",""];
const [soloPitchResult] = deckPlayerResults({players:[pitcher],chem:DEFAULT_CHEM,flags:{},yearInputs:{}},{overrides:{},customs:[]});
const unknownBatter = calculateMatchup(undefined,{player:pitcher,result:soloPitchResult},[pitcher],initialSituation,{batter:{},pitcher:{}});
assert.ok(unknownBatter.totals.batter.every(row=>row.base === undefined && row.opponent === -11));
assert.deepEqual(unknownBatter.conditionalReductions.map(r=>[r.stats,r.delta,r.unknown]),[[["파워","정확","선구"],-10,true]]);

// A lone HOF batter can edit growth and toggle the batted ball without an opposing baseline.
batter.skills = ["[S0] 하드히터 (-)", "[S0] 자유 스윙", "[S0] 스피드&컨택", ""];
batter.order = 2;
const [ruthResult] = deckPlayerResults({players:[batter],chem:DEFAULT_CHEM,flags:{},yearInputs:{}},{overrides:{},customs:[]});
const ruth = (s: Partial<Situation>) => calculateMatchup({player:batter,result:ruthResult},undefined,[batter],{...initialSituation,...s},{batter:{},pitcher:{}});
assert.deepEqual(ruth({}).totals.pitcher.map(row => row.opponent), [-11,-11,-6,-3,0,0]);
assert.equal(ruth({}).totals.batter[0].own, 11 + 2 * (ruthResult.final[1] * .02));
assert.equal(ruth({zone:"inside",direction:"pull"}).totals.batter[0].own - ruth({}).totals.batter[0].own, 15);
assert.equal(ruth({runners:true}).totals.pitcher[0].opponent, -8);
assert.ok(ruth({}).totals.pitcher.every(row => row.base === undefined));
batter.skills = ["[S1] 빌드업","","",""];
assert.equal(ruth({appearance:5}).totals.batter[0].own,10);
assert.equal(ruth({appearance:8}).totals.batter[0].own,0);

import { BULK_RELIEVER_SKILLS } from "../../src/lib/skillUpdates";
import { createScoreEvaluator } from "../../src/lib/simulatorScore";
import { presetFromPlayer } from "../../src/lib/simulatorPreset";
import { skillScore } from "../../src/lib/engine";
const tables={overrides:{},customs:[]};
batter.skills=["","","",""];
assert.deepEqual(BULK_RELIEVER_SKILLS.map(s=>s.score),[21.6,35.7,40.4,54.5]);
for(const [i,skill] of BULK_RELIEVER_SKILLS.entries()) {
 const player: PlayerInput={...rp,card:"모먼트",skills:[skill.name,"","",""]};
 const preset=presetFromPlayer(player,tables,"superior",[player]);
 assert.equal(preset.settings.momentSkill,"벌크 릴리버");
 assert.equal(skillScore("pitcher",skill.name,tables),skill.score);
 assert.equal(createScoreEvaluator(preset.settings,tables,preset.choices).evaluate(preset.board[0]).score,skill.score);
 const graph=run(matchupSituation(player,{}),undefined,player);
 assert.deepEqual(graph.totals.batter.slice(0,3).map(stat=>stat.opponent),[-9,-9,-9]);
 const gain=[0,6,8,14][i];
 assert.deepEqual(graph.totals.pitcher.slice(0,2).map(stat=>stat.own),[gain,gain]);
 assert.equal(run({score:"behind",secondPitcher:true},undefined,player).totals.pitcher[0].own,14);
}
