import assert from "node:assert/strict";
import { openDevelopmentRoster } from "../../src/lib/developmentRoster";
import { rankingEligibility } from "../../src/lib/rankingEligibility";
import { deckPlayerResults } from "../../src/lib/engine";
import { isDeck } from "../../src/lib/deck";

import { existsSync } from "node:fs";
import illustrations from "../../src/data/portraits/hofIllustrations.json";
import official from "../../src/data/portraits/hofOfficialArt.json";
import { hofNotice, hofPlayer, hofPortraitFile } from "../../src/lib/hofClubs";
import { findTeam } from "../../src/lib/mlbTeams";
import clubs from "../../src/data/portraits/hofClubs.json";

const initial = openDevelopmentRoster([]);
const fixture = initial.decks[0];
assert.ok(isDeck(fixture) && rankingEligibility(fixture.players).eligible);
assert.equal(fixture.players.length, 21);
for (const p of fixture.players) {
  assert.ok(Number(p.enhLv) >= 16);
  if (p.kind === "batter") {
    const expected = p.pos === "DH" ? "WBC 시그니처 블랙" : p.pos === "C" ? "모먼트" : "명예의 전당";
    assert.equal(p.card, expected);
    if (expected === "명예의 전당") assert.ok(hofPlayer(p.card, p.name)?.teams.includes(p.team));
    if (p.pos === "DH") assert.ok(p.skills[3] && p.wbcCountry && p.blackBoost?.[0]);
  }
}
assert.deepEqual(fixture.players.filter(p => p.pos.startsWith("SP")).map(p => p.card),
  ["슈프림 모먼트", "슈프림 모먼트", "슈프림 모먼트", "시그니처", "시그니처"]);
for (const player of clubs.players) {
  for (const name of [player.name, player.enName, player.shortName]) {
    const hof = hofPlayer("명예의 전당", name);
    assert.equal(hof?.enName, player.enName);
    assert.ok(hof && hofNotice(hof).startsWith("https://community.withhive.com/"));
  }
  assert.ok(player.teams.every(t => findTeam(t)?.id === t));
}
assert.equal(hofPlayer("시그니처", "B. 루스"), undefined);
assert.equal(hofPlayer("명예의 전당", "로빈슨"), undefined);
assert.deepEqual(hofPlayer("명예의 전당", "R. 애시번")?.teams, ["PHI", "CHC"]);
assert.ok(deckPlayerResults(fixture,{overrides:{},customs:[]}).every(p => p.skill !== null && Number.isFinite(p.total)));
assert.equal(illustrations.length, clubs.players.reduce((sum, player) => sum + player.teams.length, 0));
assert.equal(new Set(illustrations.map(i => i.file)).size, illustrations.length);
for (const p of clubs.players) {
  const variants = illustrations.filter(i => i.enName === p.enName);
  assert.deepEqual(variants.map(i => i.team).sort(), [...p.teams].sort(), p.name);
  for (const i of variants) {
    assert.equal(hofPortraitFile(p, i.team), i.file);
    assert.ok(existsSync("public/media/hof/" + i.file));
    assert.ok(i.url.startsWith("https://") && i.credit && i.caption);
    if (i.reference && !i.reference.startsWith("https://")) {
      assert.ok(existsSync("public/media/hof/reference/" + i.reference));
    }
    if ("embedUrl" in i && i.embedUrl) assert.equal(new URL(i.embedUrl).origin, "https://embed.gettyimages.com");
  }
  const art = official[p.name as keyof typeof official];
  assert.ok(art && existsSync("public/media/hof/official/" + art.file));
}
const saved = {...fixture, name:"수정한 테스트 구단"};
const other = {...fixture, id:"other", name:"다른 덱"};
const previous = {...fixture, id:"old", name:"오탄희와함께라면"};
assert.deepEqual(openDevelopmentRoster([other,previous,saved]),{decks:[other,saved],activeId:saved.id});
const legacy = structuredClone(saved);
for (const id of ["dev-roster-synthetic-v1", "dev-roster-synthetic-v2"]) {
  legacy.id = id;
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
}
console.log("개발 덱 포지션별 카드와 고강 21명, HOF 선수별 선택 구단, 이전 버전 전환 확인");
