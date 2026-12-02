const portraits = [
  { file: "babe-ruth-character.webp", aliases: ["루스", "베이브 루스", "B. 루스", "Babe Ruth"] },
  { file: "harmon-killebrew.png", aliases: ["킬러브루", "하먼 킬러브루", "하몬 킬러브루", "H. 킬러브루", "Harmon Killebrew"] },
  { file: "shohei-ohtani.jpg", aliases: ["오타니", "오타니 쇼헤이", "쇼헤이 오타니", "S. 오타니", "Shohei Ohtani"] },
  { file: "clayton-kershaw.jpg", aliases: ["커쇼", "클레이턴 커쇼", "클레이튼 커쇼", "C. 커쇼", "Clayton Kershaw"] },
];

const key = (name: string) => name.normalize("NFKC").replace(/[\s.]/g, "").toLowerCase();
const byName = new Map(portraits.flatMap(({ file, aliases }) =>
  aliases.map(alias => [key(alias), file] as const)));

export function playerPortraitUrl(name: string, enName = "") {
  const file = byName.get(key(enName.trim() || name));
  return file ? `${import.meta.env.BASE_URL}media/${file}` : "";
}
