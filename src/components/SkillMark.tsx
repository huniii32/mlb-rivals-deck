import type { Kind } from "../lib/engine";

// 라이벌덱 자체 도안. 등급·조건이 달라도 같은 스킬의 도상을 유지한다.
const outlines = {
  bat: "M5 19 16 5q2-2 3 0t-1 3L6 20z M3 18l3 3",
  swing: "M3 13q11 2 17-9 M5 17q7 2 15-4 M13 20l6-2",
  speed: "m14 3-8 11h6l-2 7 9-12h-6z",
  bond: "m10 9 3-3q3-3 6 0t0 6l-3 3 M14 15l-3 3q-3 3-6 0t0-6l3-3 M8 16l8-8",
  training: "M3 9v6 M6 6v12 M18 6v12 M21 9v6 M6 12h12",
  shield: "m12 3 8 3v6q-1 5-8 9-7-4-8-9V6z M9 8v7 M15 8v7",
  five: "m12 3 9 7-4 10H7L3 10z M12 7v5l4 4 M12 12l-4 4",
  high: "M12 20V4m-6 6 6-6 6 6 M4 18l3-3 M17 18l3-3",
  music: "M9 17V6l10-2v11 M9 14q-7-1-6 4t6-1 M19 12q-7-1-6 4t6-1",
  anchor: "M12 8v12 M8 11h8 M4 14q0 5 8 7 8-2 8-7 M3 16l1-3 3 2 M21 16l-1-3-3 2 M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0z",
  target: "M12 3v4m0 10v4M3 12h4m10 0h4 M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0z",
  quick: "m7 5 7 7-7 7m6-14 7 7-7 7",
} as const;
type Mark = keyof typeof outlines;
const marks: Record<Kind, Record<string, Mark>> = {
  batter: { 하드히터: "bat", 자유스윙: "swing", "스피드&컨택": "speed", 결속력: "bond", "5툴플레이어": "five", 하이볼히터: "high" },
  pitcher: { 결속력: "bond", 하드트레이닝: "training", 더블스토퍼: "shield", 마에스트로: "music", 릴리프앵커: "anchor", 신속한처리: "quick", 집중상태: "target" },
};

export function SkillMark({ kind, name }: { kind: Kind; name: string }) {
  const base = name.normalize("NFKC").replace(/^\s*\[[^\]]+\]/, "").split("(")[0].replace(/\s/g, "");
  const mark = Object.prototype.hasOwnProperty.call(marks[kind], base) ? marks[kind][base] : undefined;
  if (!mark) return null;
  return (
    <svg className={`skill-mark ${kind}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={outlines[mark]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
