import { lazy, Suspense, useState } from "react";
import type { Kind } from "../lib/engine";
import { skillEffects, effectSourceLabel } from "../lib/skillEffects";
import "./skill-effect-details.css";

const ArchivedSkillEffect = lazy(() => import("./ArchivedSkillEffect"));

export function SkillEffectDetails({ kind, name, baseline, referenceOnly }: {
  kind: Kind;
  name: string;
  baseline?: Record<string, number>;
  referenceOnly?: boolean;
}) {
  const [opened, setOpened] = useState(false);
  if (!name.trim() || !/^\[[^\]]+\]\s*\S/.test(name)) return null;
  const data = skillEffects(kind, name);
  return <details className="skill-effect-details" onToggle={e => setOpened(e.currentTarget.open)}>
    <summary>능력치 효과</summary>
    {referenceOnly && <p>효과 설명만 표시합니다. 이 선수의 적용 여부는 위의 점수 판정을 확인하세요.</p>}
    {data ? <>
      <ul>{data.effects.map((effect, i) => {
        const { change, stats, when, target, selected } = effect;
        const signed = typeof change === "number" && change > 0 ? `+${change}` : String(change).replace(/^-/, "−");
        const preview = baseline && target === "본인" && selected !== false && typeof change === "number"
          ? Object.entries(baseline).filter(([stat]) => stats.includes("전체") || stats.includes(stat))
              .map(([stat, value]) => `${stat} ${value} → ${value + change}`) : [];
        return <li key={i}>
          <div className="effect-situation">{when}{!referenceOnly && selected !== undefined &&
            <span>{selected ? "선택 조건 충족" : "선택 조건 미충족 · 적용 0"}</span>}</div>
          <div className="effect-stat"><b>{target}</b> {stats.join("·")} <strong>{signed}</strong></div>
          {preview.length > 0 && <small>이 효과만 적용 시 · {preview.join(" / ")}</small>}
        </li>;
      })}</ul>
      {data.note && <p>{data.note}</p>}
      <a href={data.source} target="_blank" rel="noreferrer">{effectSourceLabel(data.source, data.published)} ↗</a>
    </> : opened && <Suspense fallback={<p>공지 자료를 불러오는 중…</p>}><ArchivedSkillEffect kind={kind} name={name} /></Suspense>}
  </details>;
}
