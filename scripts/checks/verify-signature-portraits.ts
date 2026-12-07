import assert from "node:assert/strict";
import {existsSync, readdirSync, readFileSync} from "node:fs";
import type {Portrait} from "../../src/admin/portraits/PortraitCollection";
import samples from "../../src/data/portraits/portraitSamples.json";
import roster from "../../src/data/portraits/portraitRoster.json";
import {portraitEntry} from "../../src/lib/portraitCatalog";
import {findTeam} from "../../src/lib/mlbTeams";

const dir = "src/data/portraits/signaturePortraits";
const keys = new Set(samples.map(sample => sample.team + "/" + sample.pid));
const eligible = new Set(roster.cards.filter(c => c.grade === "Signature")
  .flatMap(c => c.teams.map(t => t + "/" + c.ko.replace(/'\d{2}$/, ""))));
for (const name of readdirSync(dir).filter(file => file.endsWith(".json"))) {
  const batch: Portrait[] = JSON.parse(readFileSync(dir + "/" + name, "utf8"));
  assert.ok(batch.length > 0 && batch.length <= 200, name);
  if (name === "01.json") assert.equal(batch.length, 200);
  for (const p of batch) {
    const key = p.team + "/" + p.pid;
    assert.ok(!keys.has(key), key);
    keys.add(key);
    assert.ok(findTeam(p.team) && eligible.has(p.team + "/" + p.ko), key);
    assert.ok(existsSync("public/media/" + p.file), p.file);
    assert.ok(["L", "R"].includes(p.throws) && ["R", "L", "S"].includes(p.bats), key);
    assert.equal(p.action, "portrait", key);
    assert.equal(p.stance, "", key);
    assert.equal(portraitEntry("Signature", p.team, p.ko, p.en)?.file, p.file, key);
  }
}
console.log("시그니처 원화 구단·선수 중복, 명단, 투타, 이미지 파일 확인 완료");
