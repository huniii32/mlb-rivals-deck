import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import entries from "../src/data/portraitIndex.json";
import {portraitEntry} from "../src/lib/portraitCatalog";
import {playerPortrait} from "../src/lib/playerPortraits";
import {portraitGrades} from "../src/lib/portraitGrades";
import {gradeTheme} from "../src/components/card/theme";

const subjects = new Set<string>();
for (const p of entries) {
  const subject = p.team + "/" + p.pid;
  assert.ok(!subjects.has(subject), subject);
  subjects.add(subject);
  assert.ok(p.grades.length && p.grades.every(g => g in portraitGrades), subject);
  if (!p.grades.some(grade => grade.startsWith("WBC"))) {
    const filename = `${p.team.toLowerCase()}-${p.pid}.webp`;
    assert.ok([`club/${filename}`, `club/upper/${filename}`].includes(p.file), subject);
  }
  assert.ok(existsSync("public/media/" + p.file), p.file);
}
assert.equal(new Set(Object.values(portraitGrades).map(g => gradeTheme(g).frame[1])).size, Object.keys(portraitGrades).length);
assert.equal(new Set(entries.map(p => p.file)).size, entries.length, "원화 파일은 선수·소속 단위로 고유해야 합니다.");
const robinsonClub = portraitEntry("Signature", "LAD", "재키 로빈슨");
assert.equal(robinsonClub?.file, "club/upper/lad-121314.webp");
assert.ok(playerPortrait("재키 로빈슨", "Jackie Robinson", "명예의 전당", "LAD")?.url.endsWith("/hof/jackie-robinson-lad.webp"));
const angels = playerPortrait("오타니", "", "시그니처", "LAA")?.url;
assert.ok(angels);
assert.equal(playerPortrait("오타니 쇼헤이", "", "", "LAA")?.url, angels);
assert.equal(playerPortrait("오타니", "", "", "NYY"), undefined);
assert.equal(playerPortrait("S. 오타니", "", "시그니처 블랙", "LAA")?.url, angels);
assert.equal(playerPortrait("오타니", "", "프라임", "LA 에인절스")?.url, angels);
assert.equal(playerPortrait("오타니", "", "시그니처", "NYY"), undefined);
assert.notEqual(playerPortrait("오타니", "", "시그니처", "LAD")?.url, angels);
const japan = portraitEntry("WBC Signature", "LAD", "오타니");
assert.equal(japan?.team, "일본");
assert.equal(portraitEntry("WBC Signature", "LAA", "오타니", "", "USA"), undefined);
assert.equal(portraitEntry("WBC Signature", "LAA", "오타니", "", "JPN")?.file, japan?.file);
assert.equal(portraitEntry("WBC Prime", "LAA", "오타니")?.file, japan?.file);
assert.equal(portraitEntry("WBC Signature", "TEX", "R. 가르시아"), undefined);
assert.equal(portraitEntry("WBC Signature", "TEX", "R. 가르시아", "", "MEX")?.pid, 676395);
assert.equal(portraitEntry("WBC Signature", "TEX", "R. 가르시아", "", "PUR")?.pid, 670329);
assert.equal(portraitEntry("Live", "LAA", "오타니"), undefined);
console.log("선수·구단 미페, 대표팀 원화, 등급별 배경 확인 완료");
