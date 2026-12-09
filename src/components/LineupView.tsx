import type { ReactNode } from "react";
import type { PlayerInput, PlayerResult } from "../lib/engine";
import { deckTotals } from "../lib/engine";
import { LINEUP } from "../lib/deck";
import { portraitLookupTeam } from "../lib/playerPortraits";
import { GameCard } from "./CardArt";
import "./lineup-preview.css";
import { BULLPEN_ROLES, ROLE_LABELS, bullpenRole } from "../lib/bullpen";

// 게임 라인업 화면처럼 다이아몬드 위에 카드 배치.
// 타자 9명 + 선발 5명 + 역할별 불펜 최대 7명.
// 카드 그림은 자체 제작 일러스트. 수동 이미지 URL이 있으면 그걸 우선 표시.

const FIELD_POSITIONS = ["LF", "CF", "RF", "3B", "SS", "2B", "1B", "C", "DH"];

const DEF_ROW: Record<string, number> = Object.fromEntries(LINEUP.map((l) => [l.pos, l.row]));

// 수동 이미지 URL이 있으면 그것, 없으면 자체 일러스트(undefined)
const artOf = (p: PlayerInput) => p.photoUrl.trim() || undefined;

export function LineupView({
  players, results, onSelect, diff, bullpenControls, preferredTeam,
}: {
  players: PlayerInput[]; // 타자 9 + 선발 5 + 불펜 최대 7
  results: PlayerResult[];
  onSelect: (excelRow: number) => void;
  diff?: Record<number, number>;
  bullpenControls?: ReactNode; preferredTeam?: string;
}) {
  const batters = players.slice(0, 9);
  const pitchers = players.slice(9);
  const byPos = new Map(batters.map((p, i) => [p.pos.trim().toUpperCase(), { p, r: results[i] }]));
  const { sp: dSP, rp: dRP, bt: dBT, total } = deckTotals(players, results);


  return (
    <div className="card stadium">
      <div className="stadium-hd">
        <h3>라인업</h3>
        <div className="scoreboard">
          <div className="sb-total"><span>총점</span><b>{total.toFixed(1)}</b></div>
          <div><span>선발</span><b>{dSP.toFixed(1)}</b></div>
          <div><span>계투</span><b>{dRP.toFixed(1)}</b></div>
          <div><span>타자</span><b>{dBT.toFixed(1)}</b></div>
        </div>
      </div>
      <div className="diamond" aria-label="타자 수비 배치">
        <svg aria-hidden="true" viewBox="0 0 100 81" preserveAspectRatio="none">
          <defs>
            <radialGradient id="grass" cx="50%" cy="112%" r="135%">
              <stop offset="0%" stopColor="#2e604b" />
              <stop offset="55%" stopColor="#204d3d" />
              <stop offset="100%" stopColor="#132f29" />
            </radialGradient>
            <linearGradient id="dirt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a8703a" />
              <stop offset="100%" stopColor="#7a4c22" />
            </linearGradient>
            <clipPath id="fieldClip">
              <path d="M 12 32 Q 50 -2 88 32 L 88 81 L 12 81 Z" />
            </clipPath>
          </defs>
          <rect x="0" y="0" width="100" height="81" fill="url(#grass)" />
          {/* 잔디 결: 홈플레이트 중심 방사형 스트라이프 */}
          <g clipPath="url(#fieldClip)" stroke="#ffffff" fill="none">
            <circle cx="50" cy="62" r="21" strokeWidth="7" opacity="0.05" />
            <circle cx="50" cy="62" r="35" strokeWidth="7" opacity="0.05" />
            <circle cx="50" cy="62" r="49" strokeWidth="7" opacity="0.05" />
            <circle cx="50" cy="62" r="63" strokeWidth="7" opacity="0.05" />
          </g>
          {/* 워닝트랙 + 외야 담장 */}
          <path d="M 12 32 Q 50 -2 88 32" fill="none" stroke="#8a5a2e" strokeWidth="1.4" opacity="0.55" />
          <path d="M 12 32 Q 50 -2 88 32" fill="none" stroke="#f8fafc" strokeWidth="0.7" opacity="0.85" />
          {/* 파울폴 */}
          <line x1="12" y1="32" x2="12" y2="26" stroke="#facc15" strokeWidth="0.8" />
          <line x1="88" y1="32" x2="88" y2="26" stroke="#facc15" strokeWidth="0.8" />
          {/* 파울라인: 홈에서 파울폴까지 */}
          <line x1="50" y1="62" x2="12" y2="32" stroke="#f8fafc" strokeWidth="0.45" opacity="0.55" />
          <line x1="50" y1="62" x2="88" y2="32" stroke="#f8fafc" strokeWidth="0.45" opacity="0.55" />
          {/* 내야 흙 (스킨드 인필드) */}
          <path d="M 50 64.5 L 66.5 50 L 50 35.5 L 33.5 50 Z" fill="url(#dirt)" stroke="#6e4420" strokeWidth="1" strokeLinejoin="round" />
          {/* 내야 잔디 */}
          <path d="M 50 58.5 L 60.5 50 L 50 41.5 L 39.5 50 Z" fill="#335e45" />
          {/* 마운드 흙 + 고무판 */}
          <circle cx="50" cy="51" r="2.8" fill="url(#dirt)" />
          <rect x="49.2" y="50.75" width="1.6" height="0.5" fill="#f8fafc" />
          {/* 베이스 */}
          <rect x="61.75" y="49.25" width="1.5" height="1.5" fill="#f8fafc" transform="rotate(45 62.5 50)" />
          <rect x="49.25" y="38.75" width="1.5" height="1.5" fill="#f8fafc" transform="rotate(45 50 39.5)" />
          <rect x="36.75" y="49.25" width="1.5" height="1.5" fill="#f8fafc" transform="rotate(45 37.5 50)" />
          {/* 홈 서클 + 홈플레이트 + 타석 */}
          <circle cx="50" cy="62" r="3.4" fill="url(#dirt)" />
          <polygon points="50,61.5 50.9,62.1 50.9,63.1 50,63.7 49.1,63.1 49.1,62.1" fill="#f8fafc" />
          <rect x="47.4" y="60.6" width="1.7" height="3.2" fill="none" stroke="#f8fafc" strokeWidth="0.35" opacity="0.8" />
          <rect x="50.9" y="60.6" width="1.7" height="3.2" fill="none" stroke="#f8fafc" strokeWidth="0.35" opacity="0.8" />
        </svg>
        {FIELD_POSITIONS.map((pos) => {
          const hit = byPos.get(pos);
          return (
            <div key={pos} className="dslot" data-position={pos}>
              <GameCard year={hit?.p.year} preferredTeam={preferredTeam}
                pos={pos}
                kind="batter"
                imageTeam={hit && portraitLookupTeam(hit.p)} name={hit?.p.name ?? ""} enName={hit?.p.enName} wbcCountry={hit?.p.wbcCountry}
                team={hit?.p.team ?? ""}
                card={hit?.p.card ?? ""}
                enhancement={hit?.p.enhLv ?? ""} score={hit?.r.total ?? 0}
                filled={!!hit?.p.name.trim()}
                artUrl={hit ? artOf(hit.p) : undefined}
                diff={hit ? diff?.[hit.p.excelRow] : undefined}
                onClick={() => onSelect(hit?.p.excelRow ?? DEF_ROW[pos])}
              />
            </div>
          );
        })}
      </div>
      <h4 className="rotation-title">선발투수</h4>
      <div className="prow">
        {pitchers.slice(0, 5).map((p, i) => (
          <GameCard year={p.year} preferredTeam={preferredTeam} key={p.excelRow} pos={p.pos} kind="pitcher" name={p.name} enName={p.enName} wbcCountry={p.wbcCountry} imageTeam={portraitLookupTeam(p)} team={p.team} card={p.card} enhancement={p.enhLv} score={results[9 + i].total}
            filled={!!p.name.trim()} artUrl={artOf(p)} diff={diff?.[p.excelRow]} onClick={() => onSelect(p.excelRow)} />
        ))}
      </div>
      {bullpenControls}
      <div className="relief-groups">
      {BULLPEN_ROLES.map((role) => {
        const group = players.map((p, i) => ({ p, r: results[i] })).filter(({ p }) => bullpenRole(p) === role);
        return group.length > 0 && (
          <section key={role} className="bullpen-group" aria-label={ROLE_LABELS[role]}>
            <h4>{ROLE_LABELS[role]} <span className="muted">{group.length}명</span></h4>
            <div className="prow">
              {group.map(({ p, r }) => (
                <div key={p.excelRow} className="bullpen-slot">
                  <GameCard bullpen={role} year={p.year} preferredTeam={preferredTeam} pos={p.pos} kind="pitcher" name={p.name} enName={p.enName} wbcCountry={p.wbcCountry} imageTeam={portraitLookupTeam(p)} team={p.team} card={p.card} enhancement={p.enhLv} score={r.total}
                    filled={!!p.name.trim()} artUrl={artOf(p)} diff={diff?.[p.excelRow]} onClick={() => onSelect(p.excelRow)} />
                  {r.tactics[0] > 0 && <span className="pill">전술 +{r.tactics[0]}</span>}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      </div>
    </div>
  );
}
