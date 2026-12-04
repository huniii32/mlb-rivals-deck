import {useState} from "react";
import roster from "../data/portraitRoster.json";
import {findTeam} from "../lib/mlbTeams";
import "./scout-roster.css";

type Reviewed = {cardId:string; team:string; subject:string; file:string; source:string; credit:string; license:string; review:string};
const reviews = Object.values(import.meta.glob<Reviewed>("../data/reviewedPortraits/*.json", {eager:true, import:"default"}));
const gradeName:Record<string,string> = {Signature:"시그니처", Season:"시즌", Live:"라이브"};
const ordered = roster.cards.map(card => ({...card, art: reviews.filter(r => r.cardId === card.id)}))
  .sort((a,b) => b.art.length-a.art.length || a.ko.localeCompare(b.ko,"ko"));
const teamName = (team:string) => (findTeam(team)?.name || team)+" ("+team+")";
const pageSize = 36;

export default function ScoutRoster() {
  const [search,setSearch] = useState("");
  const [grade,setGrade] = useState("");
  const [status,setStatus] = useState("");
  const [page,setPage] = useState(0);
  const query = search.trim().toLowerCase();
  const filtered = ordered.filter(c => (!grade || c.grade===grade)
    && (!query || [c.en,c.ko,...c.teams.map(teamName),...c.art.map(a=>a.subject)].some(t=>t.toLowerCase().includes(query)))
    && (!status || (status==="ready" ? c.art.length>0 : status==="pending" ? !c.art.length : c.teams.length!==1 || c.count>1)));
  const pages = Math.ceil(filtered.length/pageSize);
  return <section className="scout-roster">
    <h2>스카우트·팩 미페</h2>
    <p>확률표 {roster.total.toLocaleString()}개 항목 · 카드 등급·이름·연도 기준 {ordered.length.toLocaleString()}개 · 검수 완료 {reviews.length}장</p>
    <div className="scout-filters">
      <label>선수·구단 검색<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="오타니, Kershaw, LAD"/></label>
      <label>카드 종류<select value={grade} onChange={e=>{setGrade(e.target.value);setPage(0)}}><option value="">전체</option>{Object.entries(gradeName).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>작업 상태<select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">전체</option><option value="ready">검수 완료</option><option value="pending">제작 대기</option><option value="identity">구단·중복 확인 필요</option></select></label>
    </div>
    <div className="scout-pages"><span aria-live="polite">{filtered.length.toLocaleString()}개 {pages>0 && `· ${page+1} / ${pages}쪽`}</span>
      <button disabled={!page} onClick={()=>setPage(page-1)}>이전</button><button disabled={page+1>=pages} onClick={()=>setPage(page+1)}>다음</button></div>
    <div className="scout-list">{filtered.slice(page*pageSize,(page+1)*pageSize).map(c=><article key={c.id}>
      {c.art.map(a=><a key={a.file} href={import.meta.env.BASE_URL+"media/scout/"+a.file} target="_blank" rel="noreferrer" aria-label={a.subject+" 미페 크게 보기"}>
        <img loading="lazy" alt={a.subject+" "+a.team+" 전신 미페"} src={import.meta.env.BASE_URL+"media/scout/"+a.file}/></a>)}
      <small>{gradeName[c.grade]} · {c.art.length?"검수 완료":"제작 대기"}</small><h3>{c.ko}</h3><p>{c.en}</p>
      <p>{c.teams.map(teamName).join(" · ")||"구단 확인 필요"}</p>
      <details><summary>제작 정보</summary><small>카드 ID <code>{c.id}</code></small>
      {c.count>1 && <p>확률표의 같은 표기 {c.count}건. 제작 전 선수와 역할을 확인하세요.</p>}
      {c.teams.length>1 && <p>구단 선택팩에서 여러 구단이 확인됩니다.</p>}
      {c.art.map(a=><div key={a.file}><p>{a.review}</p><a href={a.source} target="_blank" rel="noreferrer">{a.credit} · 참고 사진 ↗</a><p>사진 기반 AI 일러스트 · {a.license}</p></div>)}</details>
    </article>)}</div>
    {!filtered.length && <p>검색 결과가 없습니다.</p>}
    <footer><a href={roster.source} target="_blank" rel="noreferrer">공식 확률표 ↗</a> · <a href={roster.sheets["SIGNATURE PACK"]} target="_blank" rel="noreferrer">시그니처팩</a> · <a href={roster.sheets["Normal Scout"]} target="_blank" rel="noreferrer">일반 스카우트</a></footer>
  </section>;
}
