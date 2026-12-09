import { useState } from "react";
import { partNames, type StatBar, type StatPart } from "../../lib/statChart";

export type EditorChartView = "combined" | "detailed";
export type ChartView = "skills" | "growth" | EditorChartView;
const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString("ko-KR");
const signed = (n: number) => n > 0 ? "+" + fmt(n) : fmt(n);
const skillPart = (part: StatPart) => part.key === "own" || part.key === "opponent";

const inView = (part: StatPart, view: ChartView) => view === "detailed" || skillPart(part) === (view === "skills");

export function chartScale(rows: StatBar[], view: ChartView) {
  if (view === "combined") {
    const endpoints = rows.flatMap(row => [row.base ?? 0, row.net]);
    return {low: Math.min(0, ...endpoints), high: Math.max(1, ...endpoints)};
  }
  let positive = 0, negative = 0;
  for (const row of rows) {
    let gains = 0, losses = 0;
    for (const part of row.parts) {
      if (!inView(part, view)) continue;
      gains += Math.max(0, part.value);
      losses += Math.max(0, -part.value);
    }
    positive = Math.max(positive, gains);
    negative = Math.max(negative, losses);
  }
  if (view === "skills") {
    const limit = Math.max(5, Math.ceil(Math.max(positive, negative) / 5) * 5);
    return {low: -limit, high: limit};
  }
  return {low: -negative, high: Math.max(1, positive)};
}

function Segments({parts, low, high, label}: {
  parts: StatPart[]; low: number; high: number; label: string;
}) {
  const unit = 100 / (high - low);
  let pos = 0, neg = 0;
  return <div className="stat-ruler" role="img" aria-label={label}>
    {parts.map(({key,value}) => {
      const start = value < 0 ? neg + value : pos;
      if (value < 0) neg += value; else pos += value;
      return <i key={key} className={'ruler-segment part-'+key} style={{left:(start-low)*unit+'%',width:Math.abs(value)*unit+'%'}}/>;
    })}
    {low < 0 && <i className="ruler-zero" style={{left:-low*unit+'%'}}/>}
  </div>;
}

function SkillChangeBar({row, low, high}: {row: StatBar; low: number; high: number}) {
  const baseline = row.base ?? 0;
  const delta = row.own + row.opponent;
  const span = (from: number, to: number) => ({
    left: (Math.min(from,to) - low) / (high-low) * 100 + "%",
    width: Math.abs(to-from) / (high-low) * 100 + "%",
  });
  const baselineLabel = row.base === undefined ? "기준 미입력" : "기준 " + fmt(row.base);
  return <div className="stat-ruler" role="img" aria-label={row.stat + " · " + baselineLabel + " · 스킬 증감 " + signed(delta)}>
    {row.base !== undefined && <i className="ruler-segment part-base" style={span(0,baseline)}/>}
    {delta !== 0 && <i className={"ruler-segment " + (delta > 0 ? "skill-gain" : "skill-loss")} style={span(baseline,row.net)}/>}
    {low < 0 && <i className="ruler-zero" style={{left: -low / (high-low) * 100 + "%"}}/>}
  </div>;
}

export function StatBars({rows, low, high, role, input, view, paired}: {
  rows: StatBar[]; low: number; high: number; role: string; view: ChartView; paired: boolean;
  input: (stat: string, value?: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const skills = view === "skills";
  return <div className="stat-chart" data-view={view}>
    {rows.map(r => {
      if (!r.tracked && !expanded) return null;
      const parts = r.parts.filter(p => inView(p, view));
      const delta = r.own + r.opponent;
      const result = view === "growth" ? r.base : r.base === undefined ? undefined : r.net;
      const labels = parts.map(p => partNames[p.key] + " " + signed(p.value)).join(" · ");
      if (view === "combined" && r.tracked && !paired) {
        return <div className="editor-summary-stat" data-stat={r.stat} key={r.stat}>
          <b>{r.stat}</b><SkillChangeBar row={r} low={low} high={high}/>
          <strong aria-label="스킬 적용 후">{fmt(r.net)}</strong>
          <span className="stat-delta" data-sign={delta < 0 ? "loss" : "gain"} aria-label="내 스킬 증감">{signed(delta)}</span>
        </div>;
      }
      return <div className="stat-chart-row" key={r.stat} data-stat={r.stat}>
        <div className="chart-row-title">
          <div><b>{r.stat}</b>{skills && r.base !== undefined && <span className="stat-baseline">기준 {fmt(r.base)}</span>}</div>
          <div className="stat-outcome">
            {skills && delta !== 0 && <span className="stat-delta" data-sign={delta>0?"gain":"loss"}>{signed(delta)}</span>}
            <span className="outcome-value"><small>{skills ? (paired ? "대결 시" : "내 스킬 적용") : view === "growth" ? "육성 합계" : "적용 후"}</small><strong>{result === undefined ? "—" : fmt(result)}</strong></span>
          </div>
        </div>
        {!r.tracked && <label className="stat-baseline-input">기준값
          <input aria-label={role + " " + r.stat + " 기준값"} type="number" min="0" placeholder="미입력" value={r.base ?? ""}
            onChange={e => { const n = e.target.valueAsNumber;
              if (!e.target.value) input(r.stat); else if (Number.isFinite(n) && n >= 0) input(r.stat,n);
            }}/>
        </label>}
        {view === "combined" ? <SkillChangeBar row={r} low={low} high={high}/>
          : <Segments parts={parts} low={low} high={high} label={r.stat + " · " + (labels || "반영된 수치 없음")}/>}
        {skills ? <div className="stat-effect-labels">
          {paired && <span className="opponent-label">상대 스킬 <b>{signed(r.opponent)}</b></span>}
          <span className="own-label">내 스킬 <b>{signed(r.own)}</b></span>
        </div> : view === "combined" ? <ul className="stat-contributions" aria-label={r.stat + " 구성"}>
          <li>기준 <b>{r.base === undefined ? "미입력" : fmt(r.base)}</b></li>
          <li>내 스킬 <b data-change={Math.sign(r.own)}>{signed(r.own)}</b></li>
          {paired && <li>상대 스킬 <b data-change={Math.sign(r.opponent)}>{signed(r.opponent)}</b></li>}
        </ul> : view === "detailed" ? <ul className="stat-contributions" aria-label={r.stat + " 구성"}>
          {parts.map(p => <li key={p.key}><i aria-hidden="true" className={"part-" + p.key}/>{partNames[p.key]} <b>{p.key === "base" || p.key === "manual" ? fmt(p.value) : signed(p.value)}</b></li>)}
        </ul> : parts.length > 0 && <details className="growth-breakdown"><summary>{r.stat} 구성 수치</summary>
          <dl>{parts.map(p => <div key={p.key}><dt><i className={'part-'+p.key}/>{partNames[p.key]}</dt>
            <dd>{p.key==="base" || p.key==="manual" ? fmt(p.value) : signed(p.value)}</dd></div>)}</dl>
        </details>}
      </div>;
    })}
    <button type="button" className="extra-stats-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {rows.filter(r=>!r.tracked).map(r=>r.stat).join("·")} {expanded ? "접기" : "보기 / 입력"}</button>
  </div>;
}
