import assert from "node:assert/strict";
import { openDevelopmentRoster } from "../src/lib/developmentRoster";
import { rankingEligibility } from "../src/lib/rankingEligibility";
import { deckPlayerResults } from "../src/lib/engine";
import { isDeck } from "../src/lib/deck";

const initial = openDevelopmentRoster([]);
const fixture = initial.decks[0];
assert.ok(isDeck(fixture) && rankingEligibility(fixture.players).eligible);
const allowed = new Set(["명예의 전당","시그니처","시그니처 블랙","모먼트","슈프림 모먼트","WBC 시그니처"]);
assert.equal(fixture.players.length,21);
for (const kind of ["batter","pitcher"]) {
  assert.deepEqual(new Set(fixture.players.filter(p => p.kind === kind).map(p => p.card)), allowed);
}
assert.ok(fixture.players.every(p => p.name.startsWith("테스트 ") && Number(p.enhLv) >= 16));
assert.ok(deckPlayerResults(fixture,{overrides:{},customs:[]}).every(p => p.skill !== null && Number.isFinite(p.total)));
const saved = {...fixture, name:"수정한 테스트 구단"};
const other = {...fixture, id:"other", name:"다른 덱"};
const previous = {...fixture, id:"old", name:"오탄희와함께라면"};
assert.deepEqual(openDevelopmentRoster([other,previous,saved]),{decks:[other,saved],activeId:saved.id});
const legacy = structuredClone(saved);
legacy.id = "dev-roster-synthetic-v1";
legacy.players[1].card = "프라임";
legacy.players[1].base[0] = 113;
legacy.players[0].skills[3] = "[S0] 해결사";
const upgraded = openDevelopmentRoster([other,legacy]);
assert.deepEqual(upgraded.decks.map(d => d.id), [other.id,fixture.id]);
assert.equal(upgraded.decks[1].name, saved.name);
assert.equal(upgraded.decks[1].players[1].base[0],113);
assert.equal(upgraded.decks[1].players[1].card,fixture.players[1].card);
assert.deepEqual(upgraded.decks[1].players[0].skills,fixture.players[0].skills);
assert.deepEqual(openDevelopmentRoster(upgraded.decks),upgraded);
console.log("개발 덱 6종·21명·고강·점수 및 저장된 덱의 일회성 전환 확인");
