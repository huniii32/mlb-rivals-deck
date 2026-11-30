import { useState } from "react";
import type { Kind, PlayerInput, PlayerResult } from "../../lib/engine";
import { calculateMatchup, initialSituation, type Situation, type ExtraStats } from "../../lib/lineupMatchup";
import "./styles/lineup-matchup.css";

const kinds = ["batter", "pitcher"] as const;
const roleName = {batter: "타자", pitcher: "투수"};
const numberText = (n: number) => Number(n.toFixed(2)).toLocaleString("ko-KR");
const signed = (n: number) => n > 0 ? "+" + numberText(n) : numberText(n);

export function LineupMatchup({players, results, back}: {
  players: PlayerInput[]; results: PlayerResult[]; back: () => void;
}) {
  const [picked, setPicked] = useState<Partial<Record<Kind, number>>>({});
  const [situation, setSituation] = useState(initialSituation);
  const [additional, setAdditional] = useState<Record<number, ExtraStats[Kind]>>({});
  const roster = players.map((player, i) => ({player, result: results[i]})).filter(c => c.player.name.trim());
  const choose = (kind: Kind) => {
    const options = roster.filter(c => c.player.kind === kind);
    return options.find(c => c.player.excelRow === picked[kind]) ?? options[0];
  };
  const batter = choose("batter"), pitcher = choose("pitcher");
  const extra = {batter: additional[batter?.player.excelRow] ?? {}, pitcher: additional[pitcher?.player.excelRow] ?? {}};
  const match = batter && pitcher && calculateMatchup(batter, pitcher, players, situation, extra);
  function change<K extends keyof Situation>(key: K, value: Situation[K]) {
    setSituation(prev => ({...prev, [key]: value}));
  }
  const numberControl = (key: "outs" | "faced" | "appearance" | "specialDeck", label: string, min: number) => (
    <label>{label}<input type="number" min={min} step="1" value={situation[key] ?? ""} placeholder={key === "specialDeck" ? "저장 구간 사용" : undefined}
      onChange={e => {
        const value = e.target.valueAsNumber;
        if (key === "specialDeck" && e.target.value === "") change(key, undefined);
        else if (Number.isSafeInteger(value) && value >= min) change(key, value);
      }}/></label>
  );
  return <section className="panel lineup-matchup" aria-label="타자 VS 투수">
    <header><div><h2>타자 VS 투수</h2><p>내 라인업의 두 선수가 서로 상대할 때, 등록 스킬로 변하는 능력치를 확인하세요.</p></div>
      <button onClick={back}>라인업 보기</button></header>
    <div className="match-pair">
      {kinds.map(kind => <label key={kind}>{roleName[kind]}
        <select aria-label={roleName[kind] + " 선택"} value={choose(kind)?.player.excelRow ?? ""} disabled={!choose(kind)}
          onChange={e => setPicked({...picked, [kind]: Number(e.target.value)})}>
          {!choose(kind) && <option value="">등록 선수 없음</option>}
          {roster.filter(c => c.player.kind === kind).map(({player:p}) =>
            <option key={p.excelRow} value={p.excelRow}>{p.name} · {p.pos}</option>)}
        </select></label>)}
    </div>
    {match ? <>
      {match.controls.size > 0 && <fieldset className="match-situation"><legend>대결 상황</legend>
        {match.controls.has("mode") && <label>경기 모드<select value={situation.mode} onChange={e=>change("mode", e.target.value as Situation["mode"])}>
          <option value="rank">랭킹 대전</option><option value="league">리그 모드</option><option value="live">라이브 매치</option></select></label>}
        {match.controls.has("score") && <label>투수 팀 점수 상황<select value={situation.score} onChange={e=>change("score",e.target.value as Situation["score"])}>
          <option value="tie">동점</option><option value="ahead">리드</option><option value="behind">열세</option></select></label>}
        {match.controls.has("batterHome") && <label>홈 팀<select value={situation.batterHome ? "batter" : "pitcher"} onChange={e=>change("batterHome",e.target.value==="batter")}>
          <option value="batter">타자 팀</option><option value="pitcher">투수 팀</option></select></label>}
        {match.controls.has("runners") && <label>주자<select value={situation.runners ? "on" : "off"} onChange={e=>change("runners",e.target.value==="on")}>
          <option value="off">주자 없음</option><option value="on">주자 있음</option></select></label>}
        {match.controls.has("outs") && numberControl("outs","등판 후 잡은 아웃",0)}
        {match.controls.has("faced") && numberControl("faced","등판 후 몇 번째 타자",1)}
        {match.controls.has("appearance") && numberControl("appearance","타자의 몇 번째 타석",1)}
        {match.controls.has("specialDeck") && numberControl("specialDeck","스페셜 덱스코어",0)}
        {match.controls.has("velocity") && <p>파워 피쳐는 아래 표에 입력한 투수 구속과 타자 인내를 비교합니다.</p>}
      </fieldset>}
      {match.partial && <p className="match-note" role="status">확인된 효과만 합산했습니다. 빠진 스킬과 조건은 선수별 적용 내역에서 볼 수 있습니다.</p>}
      <div className="match-results">{kinds.map(kind => {
        const who = kind === "batter" ? batter : pitcher;
        const key = who.player.excelRow;
        return <section key={kind} aria-label={roleName[kind] + " 대결 결과"}>
          <h3>{who.player.name} <small>{roleName[kind]}</small></h3>
          <table><thead><tr>{["능력치","기준","내 스킬","상대 스킬","대결 시"].map(t => <th key={t} scope="col">{t}</th>)}</tr></thead>
            <tbody>{match.totals[kind].map(({stat, base, own, opponent}, i) =>
              <tr key={stat}><th scope="row">{stat}</th><td>{i < (kind === "batter" ? 3 : 2) ? numberText(base!) :
                <input type="number" aria-label={roleName[kind] + " " + stat + " 기준값"} min="0" placeholder="입력" value={base ?? ""}
                  onChange={e => {
                    const value = e.target.value === "" ? undefined : e.target.valueAsNumber;
                    if (value !== undefined && (!Number.isFinite(value) || value < 0)) return;
                    setAdditional(prev=>({...prev,[key]:{...prev[key],[stat]:value}}));
                  }}/>}</td><td data-gain={own > 0}>{signed(own)}</td><td data-loss={opponent < 0}>{signed(opponent)}</td>
                <td><b>{base === undefined ? "—" : numberText(base + own + opponent)}</b></td></tr>)}</tbody></table>
          <details className="match-ledger"><summary>스킬 적용 내역 · {match.skills[kind].length}개</summary>
            {!match.skills[kind].length && <p>등록한 스킬이 없습니다.</p>}
            {match.skills[kind].map((skill, i) => <div key={i}><strong>{skill.name}</strong><ul>
              {skill.lines.map((line,j) => <li key={j}><b>{({applied:"합산",off:"미적용",unknown:"미확인"})[line.status]}</b> {line.description}</li>)}</ul>
              {skill.source && <a href={skill.source} target="_blank" rel="noreferrer">{skill.published ? skill.published + " 공지 기준" : "공식 설명"} ↗</a>}</div>)}
          </details>
        </section>;
      })}</div>
      {match.usesRatio && <p className="match-foot">하드 트레이닝·5툴의 비율 효과는 공지 수치와 점수표 구간에 맞춰 소수점을 내린 예상값입니다. 지구력 또는 주루·수비를 입력하면 해당 기준값으로 다시 계산합니다.</p>}
      <p className="match-foot">기준값은 선수 편집의 적용 능력치입니다. 빈칸에 게임 수치를 입력하면 대결 시 수치까지 볼 수 있습니다. 이 화면의 입력은 덱 점수에 영향을 주지 않습니다.</p>
    </> : <p className="match-note">내 라인업에 타자와 투수를 한 명씩 등록하거나 덱 도구에서 저장한 덱을 불러오세요.</p>}
  </section>;
}
