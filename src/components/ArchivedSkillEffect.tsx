import type { Kind } from "../lib/engine";
import { archivedSkillEffect } from "../lib/archivedSkillEffect";
import webEffects from "../data/skills/webSkillEffects.json";

const normalize = (name: string) => name.replace(/WORLD BASEBALL CLASSIC/gi, "WBC").replace(/\s/g, "").toUpperCase();

export default function ArchivedSkillEffect({ kind, name }: {kind: Kind; name: string}) {
  const entry = archivedSkillEffect(kind, name);
  if (entry) return <>
    <p>{entry.text}</p>
    <a href={entry.source} target="_blank" rel="noreferrer">{entry.date} 공지 당시 효과 ↗</a>
  </>;
  const parsed = /^\[([^\]]+)\]\s*([^（(]+)/.exec(name);
  if (!parsed) return null;
  const matches = webEffects.filter(row =>
    row.role === (kind === "batter" ? "타자" : "투수") && normalize(row.name) === normalize(parsed[2]));
  if (!matches.length) return <p>이 스킬·레벨의 능력치 효과는 확인 중입니다.</p>;
  return <>{!["S","S0"].includes(parsed[1]) && <p>선택한 레벨의 수치는 미확인입니다. 아래는 S레벨 참고값입니다.</p>}
    {matches.map(row => <div key={row.tier}><p><strong>{row.tier} · S레벨</strong> {row.effect}</p>
      <a href={row.source} target="_blank" rel="noreferrer">GameWith 공략 ↗</a></div>)}</>;
}
