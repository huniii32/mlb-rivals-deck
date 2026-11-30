import type { Kind } from "../lib/engine";
import { archivedSkillEffect } from "../lib/archivedSkillEffect";

export default function ArchivedSkillEffect({ kind, name }: {kind: Kind; name: string}) {
  const entry = archivedSkillEffect(kind, name);
  return entry ? <>
    <p>{entry.text}</p>
    <a href={entry.source} target="_blank" rel="noreferrer">{entry.date} 공지 당시 효과 ↗</a>
  </> : <p>이 스킬·레벨의 능력치 효과는 확인 중입니다.</p>;
}
