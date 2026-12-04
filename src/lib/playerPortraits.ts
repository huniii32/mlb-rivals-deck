import illustrations from "../data/hofIllustrations.json";
import { hofPlayer, portraitKey } from "./hofClubs";
import { findTeam } from "./mlbTeams";

const portraits = [
  { file: "babe-ruth-full-body.webp", fullBody: true, aliases: ["루스", "베이브 루스", "B. 루스", "Babe Ruth"] },
  { file: "harmon-killebrew.png", aliases: ["킬러브루", "하먼 킬러브루", "하몬 킬러브루", "H. 킬러브루", "Harmon Killebrew"] },
  { file: "shohei-ohtani.jpg", aliases: ["오타니", "오타니 쇼헤이", "쇼헤이 오타니", "S. 오타니", "Shohei Ohtani"] },
  { file: "clayton-kershaw.jpg", aliases: ["커쇼", "클레이턴 커쇼", "클레이튼 커쇼", "C. 커쇼", "Clayton Kershaw"] },
];

const byName = new Map(portraits.flatMap(({ file, aliases, fullBody }) =>
  aliases.map(alias => [portraitKey(alias), { url: `${import.meta.env.BASE_URL}media/${file}`, fullBody }] as const)));

export function playerPortrait(name: string, enName = "", card = "", team = "") {
  const hof = hofPlayer(card, name, enName);
  if (hof) {
    const club = findTeam(team)?.id;
    if (hof.enName === "Harmon Killebrew" && club === "MIN") return byName.get(portraitKey(hof.enName));
    const image = illustrations.find(i => i.enName === hof.enName && i.team === club);
    return image ? {url: `${import.meta.env.BASE_URL}media/hof/${image.file}`, fullBody: true} : undefined;
  }
  return byName.get(portraitKey(enName)) ?? byName.get(portraitKey(name));
}
