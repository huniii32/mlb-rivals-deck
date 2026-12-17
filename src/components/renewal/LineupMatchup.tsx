import { useState } from "react";
import type { Kind, PlayerInput, PlayerResult } from "../../lib/engine";
import { calculateMatchup, matchupSituation, type Situation, type ExtraStats } from "../../lib/lineupMatchup";
import { effectSourceLabel } from "../../lib/skillEffects";
import { statBar, partNames, type PartKey } from "../../lib/statChart";
import { StatBars, chartScale, type EditorChartView } from "./StatBars";
import "./styles/lineup-matchup.css";

const editorViewKey = "rivals.editor.chartView";
const kinds = ["batter", "pitcher"] as const;
const roleName = {batter: "타자", pitcher: "투수"};
export function LineupMatchup({players, results, back, editing}: {
  players: PlayerInput[]; results: PlayerResult[]; back?: () => void; editing?: PlayerInput;
}) {
  const [comparisonView, setView] = useState<"skills" | "growth">("skills");
  const [editorView, setEditorView] = useState<EditorChartView>(() => {
    try { return localStorage.getItem(editorViewKey) === "detailed" ? "detailed" : "combined"; }
    catch { return "combined"; }
  });
  function selectEditorView(next: EditorChartView) {
    setEditorView(next);
    try { localStorage.setItem(editorViewKey, next); }
    catch { /* The current editor still works if browser storage is unavailable. */ }
  }
  const view = editing ? editorView : comparisonView;
  const [picked, setPicked] = useState<Partial<Record<Kind, number>>>({});
  const [overrides, setSituation] = useState<Partial<Situation>>({});
  const [additional, setAdditional] = useState<Record<number, ExtraStats[Kind]>>({});
  const roster = players.map((player, i) => ({player, result: results[i]})).filter(c => c.player.name.trim() || c.player.excelRow === editing?.excelRow);
  const choose = (kind: Kind) => {
    const options = roster.filter(c => c.player.kind === kind);
    if (editing?.kind === kind) return options.find(c => c.player.excelRow === editing.excelRow);
    return options.find(c => c.player.excelRow === picked[kind]);
  };
  const batter = choose("batter"), pitcher = choose("pitcher");
  const situation = matchupSituation(pitcher?.player, overrides);
  const extra = {batter: batter ? additional[batter.player.excelRow] ?? {} : {}, pitcher: pitcher ? additional[pitcher.player.excelRow] ?? {} : {}};
  const paired = Boolean(batter && pitcher);
  const missingRole = batter ? "pitcher" : "batter";
  const match = batter || pitcher ? calculateMatchup(batter, pitcher, players, situation, extra) : undefined;
  const reductions = match?.totals[missingRole].filter(row => row.opponent < 0) ?? [];
  const reductionLimit = Math.max(5, Math.ceil(Math.max(0, ...reductions.map(row => -row.opponent)) / 5) * 5);
  const bars = (kind: Kind) => {
    const who = kind === "batter" ? batter : pitcher;
    return match && who ? match.totals[kind].map((r,i)=>statBar(who,r,i)) : [];
  };
  const charts = {batter:bars("batter"),pitcher:bars("pitcher")};
  const everyRow = [...charts.batter,...charts.pitcher];
  const {low, high} = chartScale(everyRow, view);
  const growthKeys = (Object.keys(partNames) as PartKey[]).filter(key => key !== "own" && key !== "opponent" && everyRow.some(r => r.parts.some(p => p.key === key)));
  function change<K extends keyof Situation>(key: K, value: Situation[K]) {
    setSituation(prev => ({...prev, [key]: value}));
  }
  const numberControl = (key: "inning" | "outs" | "faced" | "appearance" | "specialDeck", label: string, min: number) => (
    <label>{label}<input type="number" min={min} step="1" value={situation[key] ?? ""} placeholder={key === "specialDeck" ? "저장 구간 사용" : undefined}
      onChange={e => {
        const value = e.target.valueAsNumber;
        if (key === "specialDeck" && e.target.value === "") change(key, undefined);
        else if (Number.isSafeInteger(value) && value >= min) change(key, value);
      }}/></label>
  );
  const calculationNotes = <>
      {match?.skills.batter.some(skill => /자유\s*스윙|스피드\s*&\s*컨택/.test(skill.name) && skill.source?.startsWith("https://gamewith.jp/")) && <p className="match-foot">정확의 2% 효과는 스킬 적용 전 정확을 기준으로 계산하며, 게임 내 반올림 규칙이 확인될 때까지 소수로 표시합니다.</p>}
      {match?.usesRatio && <p className="match-foot">하드 트레이닝·5툴의 비율 효과는 공지 수치와 점수표 구간에 맞춰 소수점을 내린 예상값입니다. 지구력 또는 주루·수비를 입력하면 해당 기준값으로 다시 계산합니다.</p>}
  </>;
  const playerSelect = (<div className="match-pair">
      {kinds.filter(kind => kind !== editing?.kind).map(kind => <label key={kind}>{editing ? "상대 " : ""}{roleName[kind]}
        <select aria-label={roleName[kind] + " 선택"} value={choose(kind)?.player.excelRow ?? ""} disabled={!roster.some(c=>c.player.kind===kind)}
          onChange={e => setPicked({...picked, [kind]: e.target.value ? Number(e.target.value) : undefined})}>
          <option value="">{roster.some(c=>c.player.kind===kind) ? "선택 안 함" : "등록 선수 없음"}</option>
          {roster.filter(c => c.player.kind === kind).map(({player:p}) =>
            <option key={p.excelRow} value={p.excelRow}>{p.name} · {p.pos}</option>)}
        </select></label>)}
    </div>);
  const situationFields = match && match.controls.size > 0 && <fieldset className="match-situation"><legend>대결 상황</legend>
        {match.controls.has("mode") && <label>경기 모드<select value={situation.mode} onChange={e=>change("mode", e.target.value as Situation["mode"])}>
          <option value="rank">랭킹 대전</option><option value="league">리그 모드</option><option value="live">라이브 매치</option></select></label>}
        {match.controls.has("score") && <label>투수 팀 점수 상황<select value={situation.score} onChange={e=>change("score",e.target.value as Situation["score"])}>
          <option value="tie">동점</option><option value="ahead">리드</option><option value="behind">열세</option></select></label>}
        {match.controls.has("secondPitcher") && <>
          <label>투수 등판 순서<select value={situation.secondPitcher ? "second" : "other"} onChange={e=>change("secondPitcher",e.target.value==="second")}>
            <option value="other">그 외 순서</option><option value="second">팀의 두 번째 투수</option></select></label>
          <small>대결 설정은 그래프에만 반영됩니다. 덱 점수는 스킬에서 선택한 조건을 따릅니다.</small>
          <button type="button" onClick={()=>setSituation(({score,secondPitcher,...rest})=>rest)}>스킬 선택 조건으로 복귀</button>
        </>}
        {match.controls.has("batterHome") && <label>홈 팀<select value={situation.batterHome ? "batter" : "pitcher"} onChange={e=>change("batterHome",e.target.value==="batter")}>
          <option value="batter">타자 팀</option><option value="pitcher">투수 팀</option></select></label>}
        {match.controls.has("zone") && <label>타격한 공<select value={situation.zone ?? ""} onChange={e=>change("zone", e.target.value as Situation["zone"] || undefined)}>
          <option value="">미지정</option><option value="inside">스트라이크 존 안</option><option value="outside">존 밖</option></select></label>}
        {match.controls.has("direction") && <label>타격 방향<select value={situation.direction ?? ""} onChange={e=>change("direction", e.target.value as Situation["direction"] || undefined)}>
          <option value="">미지정</option><option value="pull">당겨치기</option><option value="center">가운데</option><option value="opposite">밀어치기</option></select></label>}
        {match.controls.has("runners") && <label>주자<select aria-label="주자" value={situation.runners ? "on" : "off"} onChange={e=>change("runners",e.target.value==="on")}>
          <option value="off">주자 없음</option><option value="on">주자 있음</option></select></label>}
        {match.controls.has("inning") && numberControl("inning","현재 이닝",1)}
        {match.controls.has("outs") && numberControl("outs","등판 후 잡은 아웃",0)}
        {match.controls.has("faced") && numberControl("faced","등판 후 몇 번째 타자",1)}
        {match.controls.has("appearance") && numberControl("appearance","타자의 몇 번째 타석",1)}
        {match.controls.has("specialDeck") && numberControl("specialDeck","스페셜 덱스코어",0)}
        {match.controls.has("velocity") && <p>{paired ? "파워 피쳐는 그래프에서 입력한 투수 구속과 타자 인내를 비교합니다." : "파워 피쳐의 추가 감소는 투수 구속과 상대 타자의 인내를 알아야 판정할 수 있습니다."}</p>}
      </fieldset>;
  function renderLedger(kind: Kind, inEditor = false) {
    if (!match) return null;
    return (
      <details className="match-ledger"><summary>스킬 적용 내역 · {match.skills[kind].length}개{inEditor && match.partial && " · 일부만 반영"}</summary>
        {!match.skills[kind].length && <p>등록한 스킬이 없습니다.</p>}
        {match.skills[kind].map((skill, i) => <div key={i}><strong>{skill.name}</strong><ul>
          {skill.lines.map((line,j) => <li key={j}><b>{({applied:"합산",off:"미적용",unknown:"미확인"})[line.status]}</b> {line.description}</li>)}</ul>
          {skill.note && <p>{skill.note}</p>}
          {skill.source && <a href={skill.source} target="_blank" rel="noreferrer">{effectSourceLabel(skill.source, skill.published)} ↗</a>}</div>)}
        {inEditor && <>{calculationNotes}<a className="match-foot" href={import.meta.env.BASE_URL + "references/skill-effects-20261130.xlsx"} download>스킬 효과·출처 전체표 받기 (.xlsx)</a></>}
      </details>
    );
  }
  function renderResult(kind: Kind) {
    const who = kind === "batter" ? batter : pitcher;
    if (!match || !who) return null;
    const key = who.player.excelRow;
    return <section key={kind} aria-label={roleName[kind] + " 대결 결과"}>
      {editing?.kind === kind && view === "combined" && !paired &&
        <div className="editor-chart-legend"><b>스킬 적용 능력치</b><span>기준</span><span>내 스킬</span></div>}
      {editing?.kind !== kind && <h3>{who.player.name} <small>{roleName[kind]}</small></h3>}
      <StatBars paired={paired} view={view} rows={charts[kind]} low={low} high={high} role={roleName[kind]} input={(stat,value) =>
        setAdditional(prev=>({...prev,[key]:{...prev[key],[stat]:value}}))}/>
      {editing?.kind !== kind && renderLedger(kind)}
    </section>;
  }
  return <section className={editing ? "lineup-matchup editor-matchup" : "panel lineup-matchup"} aria-label={editing ? "능력치 변화 그래프" : "타자 VS 투수"}>
    <header>{editing ? <h3>능력치 구성</h3> : <div><h2>타자 VS 투수</h2><p>선수 한 명을 고르면 내 스킬 가산과 상대에게 주는 감소량을 볼 수 있습니다.</p></div>}
      {editing && <div className="stat-view-switch" role="group" aria-label="능력치 그래프 보기">
        <button type="button" aria-pressed={editorView === "combined"} onClick={() => selectEditorView("combined")}>스킬 증감</button>
        <button type="button" aria-pressed={editorView === "detailed"} onClick={() => selectEditorView("detailed")}>육성 상세</button>
      </div>}
      {back && <button onClick={back}>라인업 보기</button>}</header>
    {editing && <div className="match-results editor-live-bars">{renderResult(editing.kind)}</div>}
    {!editing && playerSelect}
    {match ? <>
      {!editing && situationFields && <details className="match-controls" open><summary>대결 상황 설정</summary>{situationFields}</details>}
      {!editing && match.partial && <p className="match-note" role="status">확인된 효과만 합산했습니다. 빠진 스킬과 조건은 선수별 적용 내역에서 볼 수 있습니다.</p>}
      {!editing && <div className="stat-view-switch" role="group" aria-label="그래프 보기">
        <button type="button" aria-pressed={view === "skills"} onClick={()=>setView("skills")}>스킬 증감</button>
        <button type="button" aria-pressed={view === "growth"} onClick={()=>setView("growth")}>육성 구성</button>
      </div>}
      {view === "growth" && <div className="growth-legend">{growthKeys.map(key=><span key={key}><i className={'part-'+key}/>{partNames[key]}</span>)}</div>}
      {view !== "growth" && !paired && <section className="outgoing-reductions" aria-label={"상대 " + roleName[missingRole] + " 감소량"}>
        <h3>상대 {roleName[missingRole]}에게 주는 감소</h3>
        {reductions.length > 0
          ? <dl>{reductions.map(r=><div key={r.stat}><dt>{r.stat}</dt><dd>
            {!editing && <span className="outgoing-bar" aria-hidden="true"><i style={{width:(-r.opponent / reductionLimit * 100) + "%"}}/></span>}
            <strong>{r.opponent}</strong>
          </dd></div>)}</dl>
          : <p>현재 조건에서 확인된 감소 효과가 없습니다.</p>}
        {match.conditionalReductions.map((c,i)=><p key={i}><b>{c.unknown ? "조건 미확인" : "조건 미충족"}</b> · {c.skill} · {c.when} · 발동 시 {c.stats.join("·")} {c.delta}</p>)}
      </section>}
      {editing && <details className="editor-stat-options"><summary>스킬 내역·대결 설정{match.partial && " · 일부 효과만 반영"}</summary>
        {renderLedger(editing.kind, true)}
        <details><summary>상대 선수·대결 설정{paired && " · " + (editing.kind === "batter" ? pitcher?.player.name : batter?.player.name)}</summary>
          {playerSelect}{situationFields}
        </details>
      </details>}
      {editing ? paired && <div className="match-results">{renderResult(editing.kind === "batter" ? "pitcher" : "batter")}</div>
        : <div className={paired ? "match-results" : "match-results single-contestant"}>{kinds.map(renderResult)}</div>}
      {!editing && calculationNotes}
      {view === "growth" && <p className="match-foot">기타 보너스에는 강화·초월·덱스코어·스킬 기본 +3 등이 포함됩니다.</p>}

    </> : <p className="match-note">{roster.length ? "위에서 확인할 타자 또는 투수를 선택하세요." : "내 라인업에 선수를 등록하거나 덱 도구에서 저장한 덱을 불러오세요."}</p>}
  </section>;
}
