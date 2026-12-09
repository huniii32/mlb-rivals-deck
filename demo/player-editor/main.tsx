import { useState } from "react";
import { createRoot } from "react-dom/client";
import sample from "../../src/data/decks/developmentDeck.json";
import { isDeck, normalizeDeck } from "../../src/lib/deck";
import { BATTER_STATS, deckPlayerResults, fmtScore, type PlayerInput } from "../../src/lib/engine";
import { applyDeckUpdate } from "../../src/lib/playerUpdates";
import { calculateMatchup, initialSituation } from "../../src/lib/lineupMatchup";
import { SkillInput } from "../../src/components/SkillInput";
import { PlayerArt } from "../../src/components/CardArt";
import "./style.css";

const layouts = ["탭형", "한 화면형", "단계형"] as const;
const panels = ["능력치", "추가 능력치", "스킬"] as const;
const basic = [["base","기본"],["train","훈련"],["spec","특훈"]] as const;
const bonus = [["extra","포훈 보너스"],["synergy","시너지"],["locker","라커룸"],["leaderBonus","리더 영향력"]] as const;
const tables = { overrides: {}, customs: [] };
if (!isDeck(sample)) throw new Error("시안의 예시 덱을 열 수 없습니다.");
const example = normalizeDeck(sample);
const index = example.players.findIndex(player => player.name === "루스");
const signed = (value: number) => (value > 0 ? "+" : "") + fmtScore(value);

function EditorDemo() {
  const [layout, setLayout] = useState(0);
  const [panel, setPanel] = useState(0);
  const [deck, setDeck] = useState(example);
  const player = deck.players[index];
  const result = deckPlayerResults(deck, tables)[index];
  const match = calculateMatchup({player, result}, undefined, deck.players, initialSituation, { batter: {}, pitcher: {} });
  const rows = match.totals.batter.slice(0, BATTER_STATS.length);
  const scale = Math.max(1, ...rows.map(r => Math.max(r.base!, r.base! + r.own)));
  const reductions = match.totals.pitcher.filter(r => r.opponent < 0);
  const guided = layout === 2;
  function update(patch: Partial<PlayerInput>) {
    setDeck(current => applyDeckUpdate(current, {players:current.players.map((p, i) => i === index ? {...p, ...patch} : p)}, tables));
  }
  function matrix(additional: boolean) {
    const fields = additional ? bonus : basic;
    return <table><thead><tr><th scope="col">항목</th>{BATTER_STATS.map(s=><th scope="col" key={s}>{s}</th>)}</tr></thead>
      <tbody>{fields.map(([key,label])=><tr key={key}><th scope="row">{label}</th>{BATTER_STATS.map((s,i)=><td key={s}>
        <input type="number" aria-label={s+" "+label} placeholder="—" value={player[key]?.[i] ?? ""} onChange={e=>{
          const values: PlayerInput["base"] = [...(player[key] ?? ["","",""])];
          values[i] = e.target.value === "" ? "" : e.target.valueAsNumber;
          update({[key]:values});
        }}/></td>)}</tr>)}</tbody></table>;
  }
  function editor(i: number) {
    if (i < 2) return matrix(i === 1);
    return <div className="skills">{player.skills.map((skill,n)=><label key={n}>스킬 {n+1}{n===3 && <small>선택</small>}
      <SkillInput value={skill} tables={tables} kind={player.kind} onChange={name=>{
        const skills: PlayerInput["skills"] = [...player.skills]; skills[n] = name; update({skills});
      }}/></label>)}</div>;
  }
  const buttons = panels.map((name,i)=><button key={name} aria-pressed={i===panel} onClick={()=>setPanel(i)}>
    {guided && <span>{i+1}</span>}{name}</button>);
  return <main data-layout={layout}>
    <header className="preview"><strong>Rivals Deck <span>/ 편집 시안</span></strong>
      <nav aria-label="시안 선택">{layouts.map((name,i)=><button key={name} aria-pressed={i===layout} onClick={()=>{setLayout(i);setPanel(0);}}>
        {String.fromCharCode(65+i)} <span>{name}</span></button>)}</nav>
    </header>
    <article>
      <header className="player"><div className="portrait"><PlayerArt kind={player.kind} pos={player.pos} card={player.card}/></div><div>
        <p>선수 편집</p><h1>{player.name} <small>{player.pos} · {player.card}</small></h1>
      </div></header>
      <section className="graph" aria-label="능력치 그래프">
        <header><h2>스킬 적용 능력치</h2><div className="legend"><span>기준</span><span>내 스킬</span></div></header>
        <div className="plot">{rows.map(({stat,base=0,own})=>{
          const total = base+own;
          return <div className="series" key={stat}><b>{stat}</b>
            <div className="track" role="img" aria-label={stat+" 기준 "+base+", 내 스킬 "+signed(own)+", 적용 후 "+fmtScore(total)}>
              <i style={{width:Math.max(0,Math.min(base,total))/scale*100+"%"}}/><i className={own<0?"loss":""} style={{width:Math.abs(own)/scale*100+"%"}}/>
            </div><output>{fmtScore(total)}</output><small>{signed(own)}</small></div>;
        })}</div>
        <footer><strong>상대 투수 감소</strong>{reductions.length ? reductions.map(r=><span key={r.stat}>{r.stat} <b>{signed(r.opponent)}</b></span>) : <span>확인된 감소 없음</span>}</footer>
      </section>
      {layout===1 ? <div className="sheet">{panels.map((name,i)=><section key={name}><h2>{name}</h2>{editor(i)}</section>)}</div> :
        <section className="form">
          <nav className={guided?"steps":"tabs"} aria-label="입력 영역">{buttons}</nav>
          {panel < panels.length ? <>
            <header className="panel-title"><h2>{panels[panel]} 입력</h2>{guided && <small>{panel+1} / 3단계</small>}</header>
            {editor(panel)}
          </> : <div className="review"><h2>입력 결과</h2><p>{rows.map(r=>r.stat+" "+fmtScore(r.base!+r.own)).join(" · ")}</p>
            <ul>{player.skills.filter(Boolean).map((s,i)=><li key={i}>{s}</li>)}</ul></div>}
          {guided && <div className="step-actions">{panel>0 && panel<3 && <button onClick={()=>setPanel(panel-1)}>이전</button>}
            <button className="next" onClick={()=>setPanel(panel===3 ? 0 : panel+1)}>{["추가 능력치로 →","스킬로 →","입력 결과 보기","다시 편집"][panel]}</button></div>}
        </section>}
    </article>
    <footer className="demo-note">예시 선수의 입력값은 세 시안에 함께 반영되며, 새로고침하면 초기화됩니다.</footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<EditorDemo/>);
