import { CardMetrics } from "./CardMetrics";
import {GradePortrait} from "./portraits/GradePortrait";
import { applyHofMask } from "./portraits/hofMask";
import "./portraits/card-effects.css";
import { shortCardName } from "../lib/cardNames";
import { useState, type CSSProperties } from "react";
import { lineupPlayerName, playerPortrait } from "../lib/playerPortraits";
import type { Kind } from "../lib/engine";
import { gradeTheme, type GradeTheme } from "./card/theme";
import type { BullpenRole } from "../lib/bullpen";

const GRADE_COLOR: [string, string][] = [
  ["블랙", "#a855f7"],
  ["시그니처", "#8b5cf6"],
  ["슈프림", "#ef4444"],
  ["모먼트", "#f97316"],
  ["프라임", "#3b82f6"],
  ["명예의 전당", "#eab308"],
];

export function gradeColor(card: string): string {
  for (const [k, c] of GRADE_COLOR) if (card.includes(k)) return c;
  return "#64748b";
}

type ArtProps = { kind: Kind; pos?: string; card?: string; bullpen?: BullpenRole | null };

function defaultPortraitRole({ kind, pos = "", bullpen }: ArtProps) {
  const position = pos.trim().toUpperCase().replace(/\s+/g, "");
  if (kind === "pitcher") {
    if (bullpen) return bullpen === "closer" ? "closer" : "reliever";
    if (/^(CP|CL|마무리)/.test(position)) return "closer";
    if (/^(RP|MR|불펜|계투|중계|중간|승리조|추격조|롱릴리프)/.test(position)) return "reliever";
    return "starter";
  }
  if (position === "C" || position === "포수") return "catcher";
  if (/^(LF|CF|RF|OF|DH|외야|좌익|중견|우익|지명)/.test(position)) return "outfield";
  return "infield";
}

export function PlayerArt(props: ArtProps) {
  const role = defaultPortraitRole(props);
  return <img className="gc-art default-portrait" alt="" width={320} height={320} decoding="async"
    style={{objectFit:"contain", outlineColor:gradeTheme(props.card || "").frame[0]}}
    src={import.meta.env.BASE_URL + "media/defaults/" + role + ".webp"} />;
}

type PortraitProps = ArtProps & { team?: string;
  name: string; enName?: string; preferredTeam?: string; year?: number | ""; wbcCountry?: string; photoUrl?: string; className?: string;
};

export function PlayerPortrait(props: PortraitProps) {
  const custom = props.photoUrl?.trim() || "";
  const catalog = playerPortrait(props.name, props.enName, props.card, props.team, props.wbcCountry, props.preferredTeam, props.pos, props.year);
  return <PortraitImage key={JSON.stringify([custom, catalog?.url])} {...props} custom={custom} catalog={catalog} />;
}

function PortraitImage({ name, className, custom, catalog, ...art }: PortraitProps & { custom: string; catalog: ReturnType<typeof playerPortrait> }) {
  const sources = [...new Set([custom, catalog?.url].filter(Boolean))];
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (!src) return <PlayerArt {...art} />;
  const fullBody = src === catalog?.url && catalog.fullBody;
  const title = src === catalog?.url && catalog.sampleTeam ? `구단 미입력 · ${catalog.sampleTeam} 미페` : undefined;
  if (src === catalog?.url && catalog.themed)
    return <GradePortrait title={title} card={art.card || ""} className={className} src={src} alt={name} onError={() => setIndex(index + 1)}/>;
  const hof = fullBody && src.includes("/media/hof/");
  return <img key={src} title={title} onLoad={hof ? e=>applyHofMask(e.currentTarget) : undefined} className={[className, fullBody && "full-body-art"].filter(Boolean).join(" ")} src={src} alt={name} onError={() => setIndex(index + 1)}
    style={fullBody ? {objectFit: "contain", objectPosition: "center", backgroundColor: hof ? "transparent" : "#195356"} : src === catalog?.url ? {objectFit: "contain", objectPosition: "center bottom"} : undefined} />;
}

/** 카드 프레임 CSS 변수 (styles.css의 .gcard가 사용) + 등급색 외곽 글로우 */
function frameVars(t: GradeTheme): CSSProperties {
  return {
    "--gf-a": t.frame[0],
    "--gf-b": t.frame[1],
    "--gf-c": t.frame[2],
    "--gf-glow": t.glow,

  } as CSSProperties;
}

export function GameCard({
  pos, name, enName, team, imageTeam = team, wbcCountry, preferredTeam, year, card, score, enhancement, filled, kind, bullpen, artUrl, onClick, diff,
}: {
  pos: string; name: string; enName?: string; preferredTeam?: string; year?: number | ""; team: string; imageTeam?: string; wbcCountry?: string; card: string; score: number; enhancement: number | ""; filled: boolean;
  kind: Kind; bullpen?: BullpenRole; artUrl?: string; onClick: () => void; diff?: number;
}) {
  if (!filled) {
    return (
      <button className="pcard dcard gcard empty" onClick={onClick}
        title={`${pos} 비어있음 — 클릭하면 입력 팝업`}>
        <span className="dc-pos alone">{pos}</span>
        <span className="dc-name muted">+ 등록</span>
      </button>
    );
  }
  return (
    <button
      className="pcard dcard gcard"
      style={frameVars(gradeTheme(card))}
      onClick={onClick}
      title={`${pos} · ${name} · ${card}`}
    >
      <span className="dc-pos">{pos}</span>
      <CardMetrics score={score} enhancement={enhancement} />
      <span className="gc-artbox">
        <PlayerPortrait year={year} preferredTeam={preferredTeam} className="gc-img" bullpen={bullpen} name={name} enName={enName} photoUrl={artUrl} wbcCountry={wbcCountry} kind={kind} pos={pos} team={imageTeam} card={card} />
        {team && <b className="gc-team">{team}</b>}
        {diff !== undefined && diff !== 0 && <b className="gc-diff" style={{ color:diff > 0 ? "var(--good)" : "var(--danger)" }}>
          {diff > 0 ? "+" : ""}{diff.toFixed(1)}
        </b>}
      </span>
      <span className="gc-name">{lineupPlayerName(name, enName, card, imageTeam, wbcCountry, preferredTeam, pos, year)}</span>
      <span className="dc-grade">{shortCardName(card)}</span>
    </button>
  );
}
