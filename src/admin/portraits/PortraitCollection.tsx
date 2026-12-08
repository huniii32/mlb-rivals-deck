import {useEffect, useMemo, useRef, useState} from "react";

import {GradePortrait} from "../../components/portraits/GradePortrait";
import {portraitDisplayGrades} from "../../lib/portraitCatalog";
import {portraitGrades} from "../../lib/portraitGrades";

export type Portrait = {
  pid: number; team: string; en: string; ko: string; pos: string;
  action: string; throws: string; bats: string; stance: string; file: string; face: string;
  source?: string; credit?: string; license?: string; licenseUrl?: string; roster?: string;
  illustratedSeason?: boolean; fullBodyCheck?: {url: string; credit: string}; batch?: number; year?: number;
};

type PendingPortrait = Pick<Portrait,"pid" | "en" | "ko" | "team"> & {grades: string[]; url: string; batch: number};

const batting: Record<string, string> = {R: "우타", L: "좌타", S: "양타"};
const batchName = (batch: number) => batch === 0 ? "기존 원화" : batch + "차";

function PortraitDetail({player, grade, team, close}: {player: Portrait; grade: string; team: string; close: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(grade);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const src = import.meta.env.BASE_URL + "media/" + player.file;
  return <dialog ref={ref} className="portrait-detail" aria-label={player.ko + " 미페"} onCancel={close}>
    <header><h3>{player.ko} · {team}</h3><button type="button" onClick={close}>닫기</button></header>
    <GradePortrait card={portraitGrades[selected]} src={src} alt={player.ko + " " + portraitGrades[selected] + " 미페"}/>
    <footer><label>카드 등급 <select value={selected} aria-label="확대 보기 등급" onChange={e => setSelected(e.target.value)}>
      {Object.keys(portraitGrades).filter(g => portraitDisplayGrades(player.team, player.pid).includes(g))
        .map(g => <option key={g} value={g}>{portraitGrades[g]}</option>)}
    </select></label>
    <a href={src} target="_blank" rel="noreferrer">원화 열기 ↗</a></footer>
  </dialog>;
}

export default function PortraitCollection({title, teamLabel, portraits, pending = [], teamName = code => code}: {
  title: string; teamLabel: string; portraits: Portrait[]; pending?: PendingPortrait[]; teamName?: (code: string) => string;
}) {
  const [detail, setDetail] = useState<{player: Portrait; grade: string} | null>(null);
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const [batch, setBatch] = useState("");
  const [grade, setGrade] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 36;
  const grades = useMemo(() => Object.keys(portraitGrades).filter(g =>
    portraits.some(p => portraitDisplayGrades(p.team, p.pid).includes(g))), [portraits]);
  const teams = useMemo(() => [...new Set(portraits.map(p => p.team))].sort((a, b) =>
    teamName(a).localeCompare(teamName(b), "ko")), [portraits, teamName]);
  const batches = [...new Set(portraits.flatMap(p => p.batch === undefined ? [] : [p.batch]))].sort((a,b) => b - a);
  const text = query.trim().toLocaleLowerCase();
  const waiting = pending.filter(p => (!grade || p.grades.includes(grade)) && (!team || team === p.team)
    && (!batch || String(p.batch) === batch) && [p.ko, p.en, p.team, teamName(p.team)].some(v => v.toLocaleLowerCase().includes(text)));
  const visible = portraits.filter(p => (!grade || portraitDisplayGrades(p.team, p.pid).includes(grade)) && (!team || p.team === team) && (!batch || String(p.batch) === batch) &&
    [p.ko, p.en, p.team, teamName(p.team)].some(value => value.toLocaleLowerCase().includes(text)));

  return <section className="portrait-samples wbc-portraits">
    <h2>{title}</h2>
    <div className="wbc-filters">
      <label>카드 등급<select aria-label="카드 등급" value={grade} onChange={e => {setGrade(e.target.value); setPage(0)}}>
        <option value="">전체 등급</option>
        {grades.map(g => <option key={g} value={g}>{portraitGrades[g]}</option>)}
      </select></label>
      {batches.length > 0 && <label>제작 묶음<select aria-label="제작 묶음" value={batch} onChange={e => {setBatch(e.target.value); setPage(0)}}>
        <option value="">전체</option>
        {batches.map(b => <option key={b} value={b}>{batchName(b)}</option>)}
      </select></label>}
      <label>{teamLabel}<select aria-label={teamLabel} value={team} onChange={e => {setTeam(e.target.value); setPage(0)}}>
        <option value="">전체 {teams.length}팀</option>
        {teams.map(t => <option key={t} value={t}>{teamName(t)}</option>)}
      </select></label>
      <label>선수 검색<input type="search" placeholder="한글 또는 영문 이름" value={query} onChange={e => {setQuery(e.target.value); setPage(0)}}/></label>
      <span aria-live="polite">{visible.length} / {portraits.length}{batches.length ? "장" : "명"}</span>
    </div>
    {grade.endsWith("Black") && <p>블랙 영입 후보를 포함합니다. 개별 카드의 개방 여부는 게임 도감에서 확인하세요.</p>}
    {visible.length > pageSize && <nav className="portrait-paging" aria-label="미페 목록 페이지">
      <button disabled={!page} onClick={() => setPage(page - 1)}>이전</button>
      <span aria-live="polite">{page + 1} / {Math.ceil(visible.length / pageSize)}</span>
      <button disabled={(page + 1) * pageSize >= visible.length} onClick={() => setPage(page + 1)}>다음</button>
    </nav>}
    <div className="sample-grid">{visible.slice(page * pageSize, (page + 1) * pageSize).map((p, index) => {
      const src = import.meta.env.BASE_URL + "media/" + p.file;
      const available = portraitDisplayGrades(p.team, p.pid);
      const shownGrade = grade || grades.find(g => available.includes(g)) || "";
      const pose = p.action === "portrait" ? "상반신" : p.action === "bat" ? batting[p.stance] + "석" : p.action === "pitch" ? "투구" : "수비";
      return <article key={p.team + "-" + p.pid}>
        <button type="button" className="sample-image" onClick={() => setDetail({player: p, grade: shownGrade})} aria-label={p.ko + " 미페 크게 보기"}>
          <GradePortrait card={portraitGrades[shownGrade] || ""} width="512" height="512" src={src} alt={teamName(p.team) + " " + p.ko + " " + pose + " 일러스트"} loading={index < 8 ? "eager" : "lazy"}/>
        </button>
        <h3>{p.ko}</h3><p>{portraitGrades[shownGrade]}</p><p lang="en">{p.en}</p><p>{teamName(p.team)} · {p.pos}</p>
        <p>{p.throws === "L" ? "좌투" : "우투"}{batting[p.bats]}{p.bats === "S" && p.action === "bat" && " · 그림은 " + pose}</p>
        <details><summary>선수 정보와 출처</summary>
          {p.year && <p>{p.year}년 {p.action === "portrait" && !p.illustratedSeason ? "카드" : "유니폼"}</p>}
          <p><a href={"https://www.mlb.com/player/" + p.pid} target="_blank" rel="noreferrer">MLB 선수 프로필 · 투타 ↗</a></p>
          {p.face && <p><a href={p.face} target="_blank" rel="noreferrer">참고한 프로필 사진 ↗</a></p>}
          {p.source && <p><a href={p.source} target="_blank" rel="noreferrer">{p.credit || "참고 사진"} ↗</a> {p.licenseUrl ?
            <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}</p>}
          {p.fullBodyCheck && <p><a href={p.fullBodyCheck.url} target="_blank" rel="noreferrer">{p.fullBodyCheck.credit} · {p.action === "portrait" ? "참고 사진" : "전신 자세 확인 사진"} ↗</a></p>}
          {p.roster && <p><a href={p.roster} target="_blank" rel="noreferrer">대표팀 명단 ↗</a></p>}
        </details>
      </article>;
    })}</div>
    {detail && <PortraitDetail player={detail.player} grade={detail.grade} team={teamName(detail.player.team)} close={() => setDetail(null)}/>}
    {waiting.length > 0 && <details className="portrait-waiting">
      <summary>실사진 확보 · 원화 대기 {waiting.length}명</summary>
      <ul>{waiting.map(p => <li key={p.team + "/" + p.pid}>{p.ko} · {teamName(p.team)} <a href={p.url} target="_blank" rel="noreferrer">참고 사진 ↗</a></li>)}</ul>
    </details>}
    {!visible.length && !waiting.length && <p>조건에 맞는 선수가 없습니다.</p>}
  </section>;
}
