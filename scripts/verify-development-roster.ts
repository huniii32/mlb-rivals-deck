import assert from "node:assert/strict";
import { openDevelopmentRoster } from "../src/lib/developmentRoster";
import { rankingEligibility } from "../src/lib/rankingEligibility";
import { deckPlayerResults, LOOKUP } from "../src/lib/engine";
import { isDeck } from "../src/lib/deck";

const initial = openDevelopmentRoster([]);
const fixture = initial.decks[0];
assert.ok(isDeck(fixture) && rankingEligibility(fixture.players).eligible);
assert.deepEqual(new Set(fixture.players.map(p => p.card)), new Set(LOOKUP.cards));
assert.ok(fixture.players.every(p => p.name.startsWith("테스트 ") && Number(p.enhLv) >= 16));
assert.ok(deckPlayerResults(fixture,{overrides:{},customs:[]}).every(p => p.skill !== null && Number.isFinite(p.total)));
const saved = {...fixture, name:"수정한 테스트 구단"};
const other = {...fixture, id:"other", name:"다른 덱"};
const previous = {...fixture, id:"old", name:"오탄희와함께라면"};
assert.deepEqual(openDevelopmentRoster([other,previous,saved]),{decks:[other,saved],activeId:saved.id});
console.log("개발 덱 13개 카드 종류·필수 인원·고강·점수 및 기존 복사본 교체 확인");
