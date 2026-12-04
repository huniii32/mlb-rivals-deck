import {useState} from "react";
import portraits from "../data/wbcPortraits.json";
import "./portrait-samples.css";

const teams = [...new Set(portraits.map(p => p.team))].sort((a, b) => a.localeCompare(b, "ko"));
const batting: Record<string, string> = {R: "우타", L: "좌타", S: "양타"};

export default function WbcPortraits() {
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const text = query.trim().toLocaleLowerCase();
  const visible = portraits.filter(p => (!team || p.team === team) &&
    [p.ko, p.en, p.team].some(value => value.toLocaleLowerCase().includes(text)));

  return <section className="portrait-samples wbc-portraits">
    <h2>WBC 대표팀 미페</h2>
    <div className="wbc-filters">
      <label>대표팀<select value={team} onChange={e => setTeam(e.target.value)}>
        <option value="">전체 {teams.length}팀</option>
        {teams.map(t => <option key={t}>{t}</option>)}
      </select></label>
      <label>선수 검색<input type="search" placeholder="한글 또는 영문 이름" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <span aria-live="polite">{visible.length} / {portraits.length}명</span>
    </div>
    <div className="sample-grid">{visible.map((p, index) => {
      const src = import.meta.env.BASE_URL + "media/" + p.file;
      const pose = p.action === "bat" ? batting[p.stance] + "석" : p.action === "pitch" ? "투구" : "수비";
      return <article key={p.team + "-" + p.pid}>
        <a className="sample-image" href={src} target="_blank" rel="noreferrer" aria-label={p.ko + " 원본 크기로 보기"}>
          <img width="512" height="512" src={src} alt={p.team + " " + p.ko + " " + pose + " 일러스트"} loading={index < 8 ? "eager" : "lazy"}/>
        </a>
        <h3>{p.ko}</h3><p lang="en">{p.en}</p><p>{p.team} · {p.pos}</p>
        <p>{p.throws === "L" ? "좌투" : "우투"}{batting[p.bats]}{p.bats === "S" && p.action === "bat" && " · 그림은 " + pose}</p>
        <details><summary>선수 정보와 출처</summary>
          <p><a href={"https://www.mlb.com/player/" + p.pid} target="_blank" rel="noreferrer">MLB 선수 프로필 · 투타 ↗</a></p>
          {p.face && <p><a href={p.face} target="_blank" rel="noreferrer">참고한 프로필 사진 ↗</a></p>}
          {p.source && <p><a href={p.source} target="_blank" rel="noreferrer">{p.credit || "참고 사진"} ↗</a> {p.licenseUrl ?
            <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}</p>}
          <p><a href={p.roster} target="_blank" rel="noreferrer">대표팀 명단 ↗</a></p>
        </details>
      </article>;
    })}</div>
    {!visible.length && <p>조건에 맞는 선수가 없습니다.</p>}
  </section>;
}
