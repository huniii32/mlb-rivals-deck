import {useEffect, useMemo, useState} from "react";
import rosterUrl from "../../data/portraits/portraitRoster.json?url";
import {findTeam} from "../../lib/mlbTeams";
import {portraitEntry, portraitForTeam} from "../../lib/portraitCatalog";
import {GradePortrait} from "../../components/portraits/GradePortrait";
import "./scout-roster.css";

type Reviewed = {cardId:string; team:string; subject:string; file:string; mlbam?:number; source:string; credit:string; license:string; review:string};
const reviews = Object.values(import.meta.glob<Reviewed>("../../data/portraits/reviewedPortraits/*.json", {eager:true, import:"default"}));
const gradeName:Record<string,string> = {
  "HOF":"명예의 전당", "Supreme Moment":"슈프림 모먼트", Moment:"모먼트",
  "Signature Black":"시그니처 블랙", "FA Signature Black":"FA 시그니처 블랙", "WBC Signature Black":"WBC 시그니처 블랙",
  Signature:"시그니처", "FA Signature":"FA 시그니처", "WBC Signature":"WBC 시그니처",
  Prime:"프라임", "FA Prime":"FA 프라임", "WBC Prime":"WBC 프라임",
  Impact:"임팩트", "FA Impact":"FA 임팩트", Season:"시즌", Live:"라이브",
};
type Card = {id:string; grade:string; en:string; ko:string; teams:string[]; count:number; candidate?:boolean; positions?:string[]; theme?:string};
type Roster = {cards:Card[]; source:string; gradeSources:Record<string,string[]>};
const teamName = (team:string) => (findTeam(team)?.name || team)+" ("+team+")";
const pageSize = 36;
export default function ScoutRoster({onHof}: {onHof:()=>void}) {
  const [data,setData] = useState<Roster|null>(null);
  const [failed,setFailed] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(rosterUrl,{signal:controller.signal}).then(response => {
      if (!response.ok) throw Error("roster");
      return response.json() as Promise<Roster>;
    }).then(result=>{if (!controller.signal.aborted) setData(result)}).catch(()=>{
      if (!controller.signal.aborted) setFailed(true);
    });
    return ()=>controller.abort();
  },[retry]);
  if (!data) return failed ? <p role="alert">선수 명단을 열 수 없습니다. <button onClick={()=>{setFailed(false);setRetry(retry+1)}}>다시 불러오기</button></p> : <p>선수 명단을 불러오는 중입니다.</p>;
  return <RosterList roster={data} onHof={onHof}/>;
}
function RosterList({roster,onHof}:{roster:Roster;onHof:()=>void}) {
  const ordered = useMemo(()=>roster.cards.map(card => {
    const art = reviews.filter(r=>r.cardId===card.id).map(review => {
      const club = review.mlbam && card.grade !== "HOF" && !card.grade.startsWith("WBC")
        ? portraitForTeam(review.team, review.mlbam) : undefined;
      return {...review, src: import.meta.env.BASE_URL + "media/" + (club?.file ?? "scout/" + review.file)};
    });
    const clubs = card.teams.map(teamName).join(" · ");
    const portraits = card.teams.flatMap(team => {
      const entry = portraitEntry(card.grade, team, card.ko, card.en);
      return entry ? [entry] : [];
    }).filter((p, i, rows) => rows.indexOf(p) === i);
    return {...card, art, clubs, portraits, searchText:[card.en,card.ko,clubs,card.theme,...art.map(a=>a.subject)].join(" ").toLowerCase(),
      ready:art.length>0 || portraits.length>0 || card.grade==="HOF"};
  }).sort((a,b)=> b.art.length-a.art.length || a.ko.localeCompare(b.ko,"ko")), [roster]);
  const counts = useMemo(()=>roster.cards.reduce<Record<string,number>>((list,card)=>{
    list[card.grade]=(list[card.grade]||0)+1; return list;
  },{}),[roster]);
  const [search,setSearch] = useState("");
  const [grade,setGrade] = useState("");
  const [status,setStatus] = useState("");
  const [page,setPage] = useState(0);
  const query = search.trim().toLowerCase();
  const candidates = Object.entries(counts).reduce((sum,[key,size])=>sum+(key.endsWith(" Black")?size:0),0);
  const filtered = ordered.filter(c => (!grade || c.grade===grade)
    && (!query || c.searchText.includes(query))
    && (!status || (status==="ready" ? c.ready : status==="pending" ? !c.ready && !c.candidate : status==="candidate" ? c.candidate : c.grade!=="HOF" && (c.teams.length!==1 || c.count>1))));
  const pages = Math.ceil(filtered.length/pageSize);
  return <section className="scout-roster">
    <h2>등급별 선수 명단</h2>
    <p>공식 명단 {(ordered.length-candidates).toLocaleString()}개 · 블랙 영입 후보 {candidates.toLocaleString()}개</p>
    {grade.includes("Black") && <p>시그니처팩과 포지션 선택팩을 영입 개방 공지와 대조한 후보입니다. 복수 포지션은 모두 개방된 경우만 포함했고, 같은 이름·연도가 여러 행이면 제외했습니다. 개별 카드의 영입 여부는 게임 도감에서 확인하세요.</p>}
    <div className="scout-filters">
      <label>선수·구단 검색<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="오타니, Kershaw, LAD"/></label>
      <label>카드 종류<select value={grade} onChange={e=>{setGrade(e.target.value);setPage(0)}}><option value="">전체</option>{Object.entries(gradeName).map(([key,label])=><option key={key} value={key}>{label} ({counts[key]||0})</option>)}</select></label>
      <label>작업 상태<select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">전체</option><option value="ready">미페 등록</option><option value="pending">제작 대기</option><option value="candidate">블랙 영입 후보</option><option value="identity">구단·중복 확인 필요</option></select></label>
    </div>
    <div className="scout-pages"><span aria-live="polite">{filtered.length.toLocaleString()}개 {pages>0 && `· ${page+1} / ${pages}쪽`}</span>
      <button disabled={!page} onClick={()=>setPage(page-1)}>이전</button><button disabled={page+1>=pages} onClick={()=>setPage(page+1)}>다음</button></div>
    <div className="scout-list">{filtered.slice(page*pageSize,(page+1)*pageSize).map(c=><article key={c.id}>
      {c.portraits.map(p => <a key={p.file} href={import.meta.env.BASE_URL+"media/"+p.file} target="_blank" rel="noreferrer">
        <GradePortrait card={gradeName[c.grade]} alt={p.names[0]+" "+p.team+" 미페"} loading="lazy" src={import.meta.env.BASE_URL+"media/"+p.file}/>
      </a>)}
      {!c.portraits.length && c.art.map(a=><a key={a.file} href={a.src} target="_blank" rel="noreferrer" aria-label={a.subject+" 미페 크게 보기"}>
        <img loading="lazy" alt={a.subject+" "+a.team+" 미페"} src={a.src}/></a>)}
      <small>{gradeName[c.grade]} · {c.candidate?"영입 후보":c.ready?"미페 등록":"제작 대기"}</small><h3>{c.ko}</h3><p>{c.en}</p>
      <p>{c.clubs||"구단 확인 필요"}</p>
      {c.theme && <p>{c.theme}</p>}{c.positions?.length && <p>{c.positions.join(" · ")}</p>}
      {c.grade==="HOF" && <button onClick={onHof}>HOF 미페 보기</button>}
      <details><summary>제작 정보</summary><small>카드 ID <code>{c.id}</code></small>
      {c.count>1 && <p>원문에 같은 표기 {c.count}건. 제작 전 선수와 역할을 확인하세요.</p>}
      {c.grade!=="HOF" && c.teams.length>1 && <p>구단 선택팩에서 여러 구단이 확인됩니다.</p>}
      {c.art.map(a=><div key={a.file}><p>{a.review}</p><a href={a.source} target="_blank" rel="noreferrer">{a.credit} · 참고 사진 ↗</a><p>사진 기반 AI 일러스트 · {a.license}</p></div>)}</details>
    </article>)}</div>
    {!filtered.length && <p>검색 결과가 없습니다.</p>}
    <footer><a href={roster.source} target="_blank" rel="noreferrer">공식 확률표 ↗</a>
      {grade && roster.gradeSources[grade]?.map((url,i)=><span key={url}> · <a href={url} target="_blank" rel="noreferrer">{gradeName[grade]} 출처 {i+1}</a></span>)}
    </footer>
  </section>;
}
