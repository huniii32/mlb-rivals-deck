import { applyHofMask } from "./hofMask";
import {useEffect, useRef, useState} from "react";
import clubs from "../../data/portraits/hofClubs.json";
import official from "../../data/portraits/hofOfficialArt.json";
import illustrations from "../../data/portraits/hofIllustrations.json";
import {hofNotice} from "../../lib/hofClubs";
import {findTeam, TEAMS} from "../../lib/mlbTeams";
import "./gallery.css";
import "./card-effects.css";

const base = import.meta.env.BASE_URL;
const media = base + "media/hof/";
const players = [...clubs.players].sort((a,b) => b.source - a.source);
type Player = typeof players[number];
function noticeArt(p: Player) { return official[p.name as keyof typeof official]; }
function teamLabel(team: string) { return `${findTeam(team)?.name ?? team} (${team})`; }

function Comparison({player, initialTeam, close}: {player: Player; initialTeam: string; close: () => void}) {
  const [team, setTeam] = useState(initialTeam);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current!; d.showModal(); return () => d.close(); }, []);
  const art = illustrations.find(i => i.enName === player.enName && i.team === team);
  const original = noticeArt(player);
  return <dialog ref={dialog} onCancel={close} aria-labelledby="player-name">
    <header><div><h2 id="player-name">{player.name}</h2><small lang="en">{player.enName}</small></div><button onClick={close} autoFocus>닫기</button></header>
    <label className="club-pick">구단 <select aria-label="선수 소속 구단" value={team} onChange={e => setTeam(e.target.value)}>
      {player.teams.map(t => <option key={t} value={t}>{teamLabel(t)}</option>)}</select></label>
    <div className="compare">
      <figure><figcaption>공식 공지 대표 카드</figcaption><a href={original.original} target="_blank" rel="noreferrer"><img src={media+"official/"+original.file} alt={player.name+" 공식 카드 확대"}/></a><a href={hofNotice(player)} target="_blank" rel="noreferrer">게임 공지 원문 ↗</a></figure>
      {art && <><figure><figcaption>{team} 시절 사진</figcaption>
        {art.embedUrl && <iframe className="archive-photo" title={player.name+" "+team+" 기록 사진"} src={art.embedUrl} loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>}
        {art.reference && <a href={art.url} target="_blank" rel="noreferrer"><img src={art.reference.startsWith("https://") ? art.reference : media+"reference/"+art.reference} referrerPolicy="no-referrer" alt={art.caption}/></a>}
        <p>{art.caption}</p><small>{art.credit}</small><a href={art.url} target="_blank" rel="noreferrer">사진 원본 보기 ↗</a></figure>
        <figure><figcaption>{team} 일러스트</figcaption><span className="portrait-stage"><img key={art.file} onLoad={e=>applyHofMask(e.currentTarget)} src={media+art.file} alt={player.name+" "+team+" 전신 일러스트"}/></span></figure></>}
    </div>{!art && <p>이 구단의 전신 일러스트는 아직 준비되지 않았습니다.</p>}
  </dialog>;
}

function galleryMode() {
  return (location.hash || (new URLSearchParams(location.search).get("view") === "illustrations" ? "#illustrations" : "")) === "#illustrations" ? "art" : "official";
}

export default function Gallery({standalone = false}: {standalone?: boolean}) {
  const [mode,setMode] = useState<"art" | "official">(() => standalone ? galleryMode() : "art");
  useEffect(() => {
    if (!standalone) return;
    const syncMode = () => setMode(galleryMode());
    window.addEventListener("hashchange", syncMode);
    return () => window.removeEventListener("hashchange", syncMode);
  }, [standalone]);
  function selectMode(next: "official" | "art") {
    setMode(next);
    if (standalone) location.hash = next === "art" ? "illustrations" : "official";
  }
  const [samplesOnly,setSamplesOnly] = useState(false);
  const [query,setQuery] = useState("");
  const [team,setTeam] = useState("");
  const [detail,setDetail] = useState<{player: Player; team: string} | null>(null);
  const rows = players.flatMap(player => mode === "official"
    ? [{player, club: "", src: "official/"+noticeArt(player).file}]
    : illustrations.filter(i => i.enName === player.enName).map(i => ({player, club: i.team, src: i.file})));
  const search = query.trim().toLowerCase();
  const visible = rows.filter(({player,club,src}) => (!samplesOnly || mode !== "art" || ["andruw-jones-atl.webp","bob-gibson-stl.webp"].includes(src)) && (!team || (club ? club === team : player.teams.includes(team))) &&
    [player.name, player.shortName, player.enName].some(n => n.toLowerCase().includes(search)));
  return <section className="hof-gallery">{standalone && <a className="back" href={base+"#lineup"}>← 내 라인업</a>}
    <h1>HOF 선수 미페</h1>
    <p className="as-of">2026년 12월 3일 7차 특별 영입 공지까지</p>
    <div className="switch" role="group" aria-label="이미지 종류">
      <button aria-pressed={mode==="official"} onClick={() => selectMode("official")}>공식 공지 카드 <b>{players.length}</b></button>
      <button aria-pressed={mode==="art"} onClick={() => selectMode("art")}>구단별 일러스트 <b>{illustrations.length}</b></button>
    </div>
    <div className="filters"><label>선수 검색<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="한글 또는 영문 이름"/></label>
      <label>구단<select aria-label="구단 필터" value={team} onChange={e=>setTeam(e.target.value)}><option value="">전체 구단</option>{TEAMS.map(t=><option value={t.id} key={t.id}>{teamLabel(t.id)}</option>)}</select></label>
      {!standalone && mode === "art" && <button aria-pressed={samplesOnly} onClick={() => {
        setQuery(""); setTeam(""); setSamplesOnly(!samplesOnly);
      }}>{samplesOnly ? "전체 일러스트 보기" : "검토용 2장 보기"}</button>}
      <span aria-live="polite">{visible.length}장</span></div>
    <section className="grid" aria-label={mode==="official"?"공식 공지 카드":"구단별 일러스트"}>
      {visible.map(({player, club, src}, index) => <button className="card" key={src} onClick={()=>setDetail({player,team:club||team||player.teams[0]})}>
        <span className={club ? "portrait-stage" : "official-stage"}><img onLoad={club ? e=>applyHofMask(e.currentTarget) : undefined} src={media+src} alt="" loading={index < 12 ? "eager" : "lazy"}/></span>
        <strong>{player.name}</strong><small>{club ? teamLabel(club) : player.teams.join(" · ")}</small></button>)}
    </section>
    {!visible.length && <p>검색 결과가 없습니다. 선수 이름이나 구단을 바꿔 보세요.</p>}
    <footer>공식 카드 이미지 ⓒ Com2uS · 전신 일러스트는 각 선수의 구단 시절 사진을 참고해 AI로 제작했습니다. 카드를 누르면 사진 출처를 확인할 수 있습니다.</footer>
    {detail && <Comparison player={detail.player} initialTeam={detail.team} close={()=>setDetail(null)}/>}
  </section>;
}
