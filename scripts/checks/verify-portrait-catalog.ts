import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import entries from "../../src/data/portraits/portraitIndex.json";
import {ambiguousPortraitChoices, displayPortraitEntry, searchPortraits, portraitEntry} from "../../src/lib/portraitCatalog";
import {blankPlayer} from "../../src/lib/deck";
import {playerPortrait, unresolvedChoices, withCatalogName} from "../../src/lib/playerPortraits";
import {portraitGrades} from "../../src/lib/portraitGrades";
import {gradeTheme} from "../../src/components/card/theme";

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

assert.ok(playerPortrait("루스", "", "명예의 전당")?.url.includes("/hof/babe-ruth-"));
assert.ok(playerPortrait("로빈슨", "", "명예의 전당", "LAD")?.url.endsWith("jackie-robinson-lad.webp"));
assert.equal(playerPortrait("로빈슨", "", "명예의 전당"), undefined);
assert.equal(playerPortrait("루스", "", "명예의 전당", "TOR"), undefined);
assert.equal(playerPortrait("저지", "", "WBC 시그니처 블랙")?.url, playerPortrait("저지", "", "WBC 시그니처")?.url);
assert.ok(playerPortrait("저지", "", "WBC 시그니처 블랙")?.url.endsWith("usa-592450.webp"));
assert.equal(playerPortrait("라파엘 팔메이로", "", "모먼트", "TEX")?.url, playerPortrait("Rafael Palmeiro", "", "시그니처", "TEX")?.url);
assert.ok(playerPortrait("커쇼", "", "라이브/시즌", "다저스")?.url.includes("lad-477132.webp"));

for (const entry of entries) {
  const wbc = entry.grades[0].startsWith("WBC");
  const row = displayPortraitEntry(wbc ? "WBC Signature Black" : "Moment",
    wbc ? "" : entry.team, entry.names[0], entry.names[1], wbc ? entry.team : "");
  assert.equal(row?.file, entry.file, entry.team + "/" + entry.names[1]);
}
for (const card of ["시그니처", "명예의 전당", "WBC 시그니처"]) {
  for (const blank of ["", "   ", "."]) assert.deepEqual(searchPortraits(card, blank), []);
}
assert.ok(searchPortraits("명예의 전당", "로빈슨").some(p => p.en === "Jackie Robinson" && p.team === "LAD"));
assert.ok(searchPortraits("WBC 시그니처 블랙", "저지").every(p => p.team === "미국"));
assert.equal(playerPortrait("R. 가르시아", "", "WBC 시그니처 블랙"), undefined);

assert.ok(playerPortrait("스미스", "", "모먼트", "LAD")?.url.includes("lad-669257.webp"));
assert.equal(playerPortrait("스미스", "", "모먼트"), undefined);
assert.equal(playerPortrait("로빈슨", "", "HOF"), undefined);
assert.ok(playerPortrait("로빈슨", "", "HOF", "다저스")?.url.endsWith("jackie-robinson-lad.webp"));
assert.ok(playerPortrait("로빈슨", "", "HOF", "BAL")?.url.endsWith("brooks-robinson-bal.webp"));
assert.ok(playerPortrait("로빈슨", "", "HOF", "", "", "LAD")?.url.endsWith("jackie-robinson-lad.webp"));
assert.ok(playerPortrait("로빈슨", "", "HOF", "BAL", "", "LAD")?.url.endsWith("brooks-robinson-bal.webp"));
assert.ok(playerPortrait("스미스", "", "모먼트", "", "", "LAD")?.url.includes("lad-669257.webp"));
assert.equal(playerPortrait("로빈슨", "", "HOF", "", "", "CLE"), undefined);

for (const name of ["A. 저지26", "A. 저지 2026", "A. 저지’26"]) {
  assert.equal(playerPortrait(name, "", "WBC 시그니처")?.url, playerPortrait("A. 저지", "", "WBC 시그니처")?.url);
}
assert.equal(playerPortrait("B. 루스", "", "HOF", "NNY")?.url, playerPortrait("B. 루스", "", "HOF", "NYY")?.url);
assert.ok(playerPortrait("루스", "", "HOF", "", "", "BOS")?.url.endsWith("babe-ruth-nyy.webp"));
assert.ok(playerPortrait("루스", "", "HOF", "BOS")?.url.endsWith("babe-ruth-bos.webp"));
assert.ok(playerPortrait("엔리케스", "", "슈프림 모먼트", "LAD")?.url.endsWith("lad-683618.webp"));
assert.ok(playerPortrait("메덕스", "", "HOF")?.url.endsWith("greg-maddux-atl.webp"));
assert.equal(playerPortrait("허드슨", "", "모먼트", "LAD"), undefined);
assert.deepEqual(ambiguousPortraitChoices("모먼트", "허드슨", "", "", "", "LAD").map(p => p.en).sort(),
  ["Bryan Hudson", "Orlando Hudson"]);
assert.equal(ambiguousPortraitChoices("모먼트", "네일러", "", "CLE", "", "").length, 2);
assert.equal(playerPortrait("크루스", "", "모먼트", "CIN")?.url, playerPortrait("Fernando Cruz", "", "모먼트", "CIN")?.url);
assert.equal(playerPortrait("Maddux26", "", "HOF")?.url, playerPortrait("메덕스", "", "HOF")?.url);

const legacyJudge = {...blankPlayer(18, "batter", "RF", 1), name:"A. 저지26", card:"WBC 시그니처", team:"NYY"};
const canonicalJudge = withCatalogName(legacyJudge);
assert.equal(canonicalJudge.name, "A. 저지");
assert.equal(canonicalJudge.enName, "Aaron Judge");
assert.deepEqual(canonicalJudge, {...legacyJudge, name:"A. 저지", enName:"Aaron Judge"});
assert.equal(withCatalogName(canonicalJudge), canonicalJudge);
const hudson = {...legacyJudge, name:"허드슨", card:"모먼트", team:"LAD"};
assert.equal(withCatalogName(hudson), hudson);
assert.equal(unresolvedChoices(hudson).length, 2);
const ownerPhoto = {...legacyJudge, photoUrl:"https://example.com/portrait.jpg"};
assert.equal(withCatalogName(ownerPhoto), ownerPhoto);
