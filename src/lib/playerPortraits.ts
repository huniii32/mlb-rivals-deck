import { hofPlayer, hofPortraitFile, portraitKey } from "./hofClubs";
import { findTeam } from "./mlbTeams";

import {cardDisplayName} from "./cardNames";
import {portraitEntry, portraitForTeam} from "./portraitCatalog";
import {portraitGrades} from "./portraitGrades";
const gradeKeys = new Map(Object.entries(portraitGrades).map(([code, label]) => [label, code]));

const portraits = [
  { team: "NYY", pid: 121578, file: "babe-ruth-upper.webp", aliases: ["루스", "베이브 루스", "B. 루스", "Babe Ruth"] },
  { team: "MIN", pid: 117051, aliases: ["킬러브루", "하먼 킬러브루", "하몬 킬러브루", "H. 킬러브루", "Harmon Killebrew"] },
  { team: "LAD", pid: 660271, aliases: ["오타니", "오타니 쇼헤이", "쇼헤이 오타니", "S. 오타니", "Shohei Ohtani"] },
  { team: "LAD", pid: 477132, aliases: ["커쇼", "클레이턴 커쇼", "클레이튼 커쇼", "C. 커쇼", "Clayton Kershaw"] },
];

const byName = new Map(portraits.flatMap(p =>
  p.aliases.map(alias => [portraitKey(alias), p] as const)));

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
  const fallback = byName.get(portraitKey(enName)) ?? byName.get(portraitKey(name));
  if (!fallback) return undefined;
  const club = findTeam(team)?.id || team || fallback.team;
  const file = portraitForTeam(club, fallback.pid)?.file ?? (club === fallback.team ? fallback.file : undefined);
  return file ? {url: `${import.meta.env.BASE_URL}media/${file}`, fullBody: false, themed: false} : undefined;
}
