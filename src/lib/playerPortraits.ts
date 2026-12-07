import { hofPlayer, hofPortraitFile, portraitKey } from "./hofClubs";
import { portraitClub } from "./portraitIdentity";

import {cardDisplayName} from "./cardNames";
import {displayPortraitEntry, portraitForTeam} from "./portraitCatalog";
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

// A deck preference is only a display hint for older players with an empty club.
export function playerPortrait(name: string, enName = "", card = "", team = "", wbcCountry = "", preferredTeam = "") {
  // For an identified HOF player the first team in the official list is the default.
  if (!team.trim() && hofPlayer(card, name, enName)) return lookupPortrait(name, enName, card, "", wbcCountry);
  if (!team.trim() && preferredTeam.trim() && !card.toUpperCase().startsWith("WBC")) {
    const club = portraitClub(preferredTeam);
    const preferred = lookupPortrait(name, enName, card, club, wbcCountry);
    if (preferred) return {...preferred, sampleTeam: club};
  }
  return lookupPortrait(name, enName, card, team, wbcCountry);
}

function lookupPortrait(name: string, enName: string, card: string, team: string, wbcCountry: string) {
  const hof = hofPlayer(card, name, enName, team);
  if (hof) {
    const file = hofPortraitFile(hof, portraitClub(team) || hof.teams[0]);
    return file ? {url: `${import.meta.env.BASE_URL}media/hof/${file}`, fullBody: true, themed: false, sampleTeam: team.trim() ? undefined : hof.teams[0]} : undefined;
  }
  const grade = gradeKeys.get(cardDisplayName(card));
  if (card === "명예의 전당" || card.toUpperCase() === "HOF") return undefined;
  const entry = displayPortraitEntry(grade ?? card, team, name, enName, wbcCountry);
  if (entry) return {url: `${import.meta.env.BASE_URL}media/${entry.file}`, fullBody: true, themed: true, sampleTeam: team.trim() || grade?.startsWith("WBC") ? undefined : entry.team};
  if (grade) return undefined;
  const fallback = byName.get(portraitKey(enName)) ?? byName.get(portraitKey(name));
  if (!fallback) return undefined;
  const club = portraitClub(team) || fallback.team;
  const file = portraitForTeam(club, fallback.pid)?.file ?? (club === fallback.team ? fallback.file : undefined);
  return file ? {url: `${import.meta.env.BASE_URL}media/${file}`, fullBody: false, themed: false, sampleTeam: undefined} : undefined;
}
