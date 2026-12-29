import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import entries from "../../src/data/portraits/portraitIndex.json";
import {ambiguousPortraitChoices, displayPortraitEntry, searchPortraits, portraitEntry} from "../../src/lib/portraitCatalog";
import {blankPlayer} from "../../src/lib/deck";
import {lineupPlayerName, playerPortrait, portraitLookupTeam, unresolvedChoices, withCatalogName} from "../../src/lib/playerPortraits";
import {portraitGrades} from "../../src/lib/portraitGrades";
import {portraitKey} from "../../src/lib/portraitIdentity";
import {gradeTheme} from "../../src/components/card/theme";

const subjects = new Set<string>();
for (const p of entries) {
  const subject = p.team + "/" + p.pid;
  assert.ok(!subjects.has(subject), subject);
  subjects.add(subject);
  assert.ok([...p.grades, ...(p.displayGrades ?? [])].length && [...p.grades, ...(p.displayGrades ?? [])].every(g => g in portraitGrades), subject);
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
assert.ok(playerPortrait("루스", "", "명예의 전당", "TOR")?.url.endsWith("babe-ruth-nyy.webp"));
assert.equal(playerPortrait("저지", "", "WBC 시그니처 블랙")?.url, playerPortrait("저지", "", "WBC 시그니처")?.url);
assert.ok(playerPortrait("저지", "", "WBC 시그니처 블랙")?.url.endsWith("usa-592450.webp"));
assert.equal(playerPortrait("라파엘 팔메이로", "", "모먼트", "TEX")?.url, playerPortrait("Rafael Palmeiro", "", "시그니처", "TEX")?.url);
assert.ok(playerPortrait("커쇼", "", "라이브/시즌", "다저스")?.url.includes("lad-477132.webp"));

for (const entry of entries) {
  const wbc = entry.grades[0]?.startsWith("WBC");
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

const legacyHof = {...legacyJudge, card:"명예의 전당", name:"B.Ruth’26", enName:"", team:"임의 구단"};
const canonicalRuth = withCatalogName(legacyHof);
assert.deepEqual(canonicalRuth, {...legacyHof, name:"베이브 루스", enName:"Babe Ruth", team:"NYY"});
assert.equal(withCatalogName(canonicalRuth), canonicalRuth);
assert.equal(withCatalogName({...legacyHof, team:"보스턴 레드삭스 (BOS)"}).team, "BOS");
const customHof = {...legacyHof, photoUrl:ownerPhoto.photoUrl};
assert.equal(withCatalogName(customHof), customHof);
for (const [name, en] of [["랜존","Randy Johnson"], ["J. 베그월","Jeff Bagwell"], ["T. Perez","Tony Pérez"], ["C.Ripken","Cal Ripken Jr."]]) {
  assert.equal(withCatalogName({...legacyHof, name}).enName, en);
  assert.ok(searchPortraits("HOF", name).some(p => p.en === en));
}
const robinson = {...legacyHof, name:"Robinson", team:"HOU"};
assert.equal(withCatalogName(robinson), robinson);
assert.deepEqual([...new Set(unresolvedChoices(robinson).map(p => p.en))].sort(), ["Brooks Robinson","Jackie Robinson"]);
for (const [name, enName] of [["데일","Don Drysdale"], ["R.워커","Larry Walker"], ["워커","Larry Walker"]]) {
  assert.equal(withCatalogName({...legacyHof, name}).enName, enName);
}
assert.equal(withCatalogName({...robinson, pos:"2B"}).enName, "Jackie Robinson");
assert.equal(withCatalogName({...robinson, pos:"3B", team:"BAL"}).enName, "Brooks Robinson");
assert.equal(withCatalogName({...robinson, pos:"2B", name:"B. 로빈슨"}).enName, "Brooks Robinson");
const thirdBase = {...robinson, pos:"3B", team:""};
assert.equal(withCatalogName(thirdBase), thirdBase);
assert.equal(unresolvedChoices(thirdBase, "LAD").length, 2);
assert.equal(playerPortrait("로빈슨", "", "HOF", "", "", "LAD", "3B"), undefined);
assert.equal(playerPortrait("로빈슨", "", "HOF", "", "", "BAL", "2B")?.en, "Jackie Robinson");

for (const [pos, en] of [["3B", "Chipper Jones"], ["좌익수", "Chipper Jones"], ["CF", "Andruw Jones"]]) {
  assert.equal(withCatalogName({...legacyHof, name:"존스", team:"ATL", pos}).enName, en);
}
assert.equal(playerPortrait("존스", "", "HOF", "ATL", "", "", "DH"), undefined);
assert.equal(playerPortrait("맥구", "", "HOF", "워싱턴", "", "", "1루수")?.en, "Fred McGriff");
assert.equal(playerPortrait("맥구", "", "HOF", "", "", "", "3B"), undefined);
assert.equal(playerPortrait("맥구", "", "시그니처", "", "", "", "1B"), undefined);
assert.equal(searchPortraits("HOF", "맥구", "", "1B")[0]?.en, "Fred McGriff");

// Use the saved club and role to distinguish namesakes.
const momentSlot = {...hudson, pos:"RP2", enName:""};
assert.equal(withCatalogName(momentSlot).enName, "Bryan Hudson");
assert.equal(withCatalogName({...momentSlot, pos:"2B"}).enName, "Orlando Hudson");
assert.equal(playerPortrait("파헤스", "", "슈프림 모먼트", "", "", "STL", "CF")?.en, "Andy Pages");
assert.equal(playerPortrait("파헤스", "", "모먼트", "", "", "", "C")?.en, "Pedro Pagés");
assert.equal(playerPortrait("마이어스", "", "모먼트", "HOU", "", "", "CP1")?.en, "Brett Myers");
assert.equal(playerPortrait("마틴", "", "모먼트", "", "", "", "RP3"), undefined);
assert.equal(playerPortrait("Mustgrove", "", "슈프림 모먼트", "SD", "", "", "SP2")?.en, "Joe Musgrove");
assert.equal(playerPortrait("Mustgrove", "", "슈프림 모먼트", "NYY", "", "", "SP2"), undefined);
assert.equal(playerPortrait("Mustgrove", "", "시그니처", "SD")?.en, "Joe Musgrove");
assert.deepEqual(searchPortraits("슈프림 모먼트", "파헤스", "", "CF").map(p => p.en), ["Andy Pages"]);
assert.equal(playerPortrait("R.프레슬리", "", "모먼트", "HOU", "", "", "CP1")?.en, "Ryan Pressly");
const unclear = {...momentSlot, name:"로드리게스", team:"SF"};
assert.equal(withCatalogName(unclear), unclear);
assert.equal(unresolvedChoices(unclear).length, 2);
const customMoment = {...momentSlot, photoUrl:"my-portrait.jpg"};
assert.equal(withCatalogName(customMoment), customMoment);
assert.equal(playerPortrait("파헤스", "", "슈프림 모먼트", "STL", "", "", "CF"), undefined);
assert.equal(playerPortrait("파헤스", "Andy Pages", "모먼트", "STL", "", "", "C"), undefined);

const nathan = withCatalogName({...momentSlot, card:"시그니처", team:"", pos:"CP1", name:"네이선min"});
assert.equal(nathan.team, "MIN");
assert.equal(nathan.enName, "Joe Nathan");
assert.equal(withCatalogName(nathan).team, "MIN");
assert.equal(playerPortrait("오타니", "", "시그니처", "", "", "", "DH", 24)?.file, "club/upper/lad-660271.webp");
assert.equal(playerPortrait("오타니", "", "시그니처", "", "", "", "DH"), undefined);
assert.equal(playerPortrait("J.벌랜더", "", "WBC 블랙 시그니처", "HOU", "", "", "SP2", 2019), undefined);
assert.equal(playerPortrait("다르빗슈 유", "", "블랙 시그니처", "TEX")?.en, "Yu Darvish");
const cole = withCatalogName({...momentSlot, name:"게릿 콜", card:"FA 시그니처", team:"CWS", year:2019, pos:"SP1"});
assert.equal(cole.team, "CWS");
assert.match(playerPortrait(cole.name, cole.enName, cole.card, cole.team, "", "", cole.pos, cole.year)?.file ?? "", /hou-/);
const chosenFa = withCatalogName({...cole, name:"오타니", enName:"Shohei Ohtani", portraitTeam:"LAA", pos:"DH", year:""});
assert.equal(chosenFa.team, "CWS");
assert.equal(portraitLookupTeam(chosenFa), "LAA");
assert.match(playerPortrait(chosenFa.name, chosenFa.enName, chosenFa.card, portraitLookupTeam(chosenFa))?.file ?? "", /laa-660271/);
assert.equal(unresolvedChoices(chosenFa).length, 0);
assert.equal(portraitLookupTeam({...chosenFa, card:"시그니처"}), "CWS");
assert.deepEqual(ambiguousPortraitChoices("시그니처", "테일러", "", "", "", "", "CF", 17).map(p => p.en).sort(), ["Chris Taylor", "Michael A. Taylor"]);

for (const card of ["명예의 전당", "시그니처"]) {
  const ripken = searchPortraits(card, "립켄", "", "SS").find(p => p.team === "BAL" && p.en === "Cal Ripken Jr.");
  assert.equal(ripken?.shortName, "C. 립켄 주니어");
  assert.equal(lineupPlayerName("칼 립켄 주니어", "", card, "BAL", "", "", "SS"), "C. 립켄 주니어");
}
assert.equal(lineupPlayerName("애런 저지", "Aaron Judge", "시그니처", "NYY"), "A. 저지");
assert.equal(lineupPlayerName("이름 확인 중", "", "시그니처", "NYY"), "이름 확인 중");

// Bulk Reliever cards use official full Korean names, even when the artwork
// index lists only initials. Verify both saved RP slots and player search.
type RosterCard = {ko:string; en:string; teams:string[]; theme?:string};
const roster: {cards:RosterCard[]} = JSON.parse(readFileSync("src/data/portraits/portraitRoster.json", "utf8"));
const bulkCards = roster.cards.filter(card => card.theme === "벌크 릴리버");
assert.equal(bulkCards.length, 150);
let matchedBulk = 0;
for (const {ko, en, teams: [team]} of bulkCards) {
  const expected = entries.filter(p => p.team === team && portraitKey(p.names[1]) === portraitKey(en));
  const actual = playerPortrait(ko, "", "모먼트", team, "", "", "RP2");
  const label = team + " " + ko;
  if (!expected.length) {
    // The same player may have artwork only in another uniform.
    assert.equal(actual, undefined, label);
    continue;
  }
  assert.equal(expected.length, 1, label);
  const {file} = expected[0];
  assert.equal(actual?.file, file, label);
  assert.equal(portraitEntry("Moment", team, ko, en)?.file, file, label);
  assert.ok(searchPortraits("모먼트", ko, team, "RP2").some(p => p.file === file), label);
  const restored = withCatalogName({...momentSlot, name:ko, team});
  assert.equal(restored.team, team, label);
  assert.equal(portraitKey(restored.enName ?? ""), portraitKey(en), label);
  matchedBulk++;
}
assert.ok(matchedBulk >= 119, "기존 벌크 릴리버 미페 유지");
console.log("벌크 릴리버 한글 매칭", matchedBulk, "/", bulkCards.length);
