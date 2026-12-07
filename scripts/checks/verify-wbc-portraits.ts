import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import portraits from "../../src/data/portraits/wbcPortraits.json";

assert.equal(portraits.length, 116);
assert.equal(new Set(portraits.map(p => p.team)).size, 15);
assert.equal(new Set(portraits.map(p => p.team + "/" + p.pid)).size, portraits.length);
assert.equal(new Set(portraits.map(p => p.file)).size, portraits.length);
for (const p of portraits) {
  assert.ok(existsSync("public/media/" + p.file), p.file);
  assert.ok(["L", "R"].includes(p.throws), p.en);
  assert.ok(["L", "R", "S"].includes(p.bats), p.en);
  if (p.action === "bat") {
    assert.ok(["L", "R"].includes(p.stance) && (p.stance === p.bats || p.bats === "S"), p.en);
  } else {
    assert.ok(["pitch", "field"].includes(p.action) && !p.stance, p.en);
  }
}
for (const [name, throws, bats] of [["Shohei Ohtani", "R", "L"], ["Tarik Skubal", "L", "R"], ["Ozzie Albies", "R", "S"]]) {
  const p = portraits.find(p => p.en === name);
  assert.deepEqual([p?.throws, p?.bats], [throws, bats], name);
}
console.log("WBC 대표팀별 원화, 파일과 투타 표기 검증 완료");
