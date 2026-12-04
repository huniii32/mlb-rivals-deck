import { hofPlayer, hofPortraitFile, portraitKey } from "./hofClubs";
import { findTeam } from "./mlbTeams";

import {cardDisplayName} from "./cardNames";
import {portraitEntry} from "./portraitCatalog";
import {portraitGrades} from "./portraitGrades";
const gradeKeys = new Map(Object.entries(portraitGrades).map(([code, label]) => [label, code]));

const portraits = [
  { file: "babe-ruth-full-body.webp", fullBody: true, aliases: ["루스", "베이브 루스", "B. 루스", "Babe Ruth"] },
  { file: "harmon-killebrew.png", aliases: ["킬러브루", "하먼 킬러브루", "하몬 킬러브루", "H. 킬러브루", "Harmon Killebrew"] },
  { file: "shohei-ohtani.jpg", aliases: ["오타니", "오타니 쇼헤이", "쇼헤이 오타니", "S. 오타니", "Shohei Ohtani"] },
  { file: "clayton-kershaw.jpg", aliases: ["커쇼", "클레이턴 커쇼", "클레이튼 커쇼", "C. 커쇼", "Clayton Kershaw"] },
];

const byName = new Map(portraits.flatMap(({ file, aliases, fullBody }) =>
  aliases.map(alias => [portraitKey(alias), { url: `${import.meta.env.BASE_URL}media/${file}`, fullBody, themed: false }] as const)));

export function playerPortrait(name: string, enName = "", card = "", team = "", wbcCountry = "") {
  const hof = hofPlayer(card, name, enName);
  if (hof) {
    const file = hofPortraitFile(hof, findTeam(team)?.id);
    return file ? {url: `${import.meta.env.BASE_URL}media/hof/${file}`, fullBody: true, themed: false} : undefined;
  }
  const grade = gradeKeys.get(cardDisplayName(card));
  if (grade) {
    const entry = portraitEntry(grade, team, name, enName, wbcCountry);
    return entry ? {url: `${import.meta.env.BASE_URL}media/${entry.file}`, fullBody: true, themed: true} : undefined;
  }
  return byName.get(portraitKey(enName)) ?? byName.get(portraitKey(name));
}
