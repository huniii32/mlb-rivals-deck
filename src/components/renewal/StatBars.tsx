import { useState } from "react";
import { partNames, type StatBar } from "../../lib/statChart";

const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString("ko-KR");
const signed = (n: number) => (n > 0 ? "+" : "") + fmt(n);

export function StatBars({rows, low, high, role, input}: {
  rows: StatBar[]; low: number; high: number; role: string;
  input: (stat: string, value?: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const percent = (v: number) => 100 * v / (high-low);
  return <div className="stat-chart">
    {rows.filter(r => r.tracked || expanded).map(r => {
      let pos = 0, loss = r.gain;
      const details = r.parts.map(p=>partNames[p.key] + " " + signed(p.value)).join(" · ");
      return <div className="stat-chart-row" key={r.stat} data-stat={r.stat}>
        <div className="chart-row-title"><b>{r.stat}</b>
          {!r.tracked && <input aria-label={role + " " + r.stat + " 기준값"} type="number" min="0" placeholder="기준값" value={r.base ?? ""}
            onChange={e => { const n = e.target.valueAsNumber;
              if (!e.target.value) input(r.stat); else if (Number.isFinite(n) && n >= 0) input(r.stat,n);
            }}/>}
          <span>{r.base === undefined ? "기준 미입력" : fmt(r.base) + " →"} <strong>{r.base === undefined ? "증감 " + signed(r.net) : fmt(r.net)}</strong></span>
        </div>
        <div className="chart-track" role="img" aria-label={r.stat + " " + details + (r.base === undefined ? " · 증감 합계 " : " · 대결 시 ") + fmt(r.net)} title={details}>
          {r.parts.filter(p=>p.value>0).map(p=>{
            const start=pos; pos+=p.value;
            return <i key={p.key} className={'chart-part part-'+p.key} style={{left:percent(start-low)+'%',width:percent(p.value)+'%'}}/>;
          })}
          {r.parts.filter(p=>p.value<0).map(p=>{
            loss+=p.value;
            return <i key={p.key} className={'chart-part deduction part-'+p.key} style={{left:percent(loss-low)+'%',width:percent(-p.value)+'%'}}/>;
          })}
          <i className="chart-end" style={{left:`clamp(0px, ${percent(r.net-low)}%, calc(100% - 2px))`}}/>
        </div>
        <div className="chart-values">{r.parts.map(p=><span key={p.key}><i className={'part-'+p.key}/>{partNames[p.key]} {p.key==='base'||p.key==='manual'?fmt(p.value):signed(p.value)}</span>)}</div>
      </div>;
    })}
    <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {rows.filter(r=>!r.tracked).map(r=>r.stat).join("·")} {expanded ? "접기" : "보기 / 입력"}</button>
  </div>;
}
