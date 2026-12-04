import {useMemo, useState} from "react";

export type Portrait = {
  pid: number; team: string; en: string; ko: string; pos: string;
  action: string; throws: string; bats: string; stance: string; file: string; face: string;
  source?: string; credit?: string; license?: string; licenseUrl?: string; roster?: string;
  fullBodyCheck?: {url: string; credit: string}; batch?: number; year?: number;
};

const batting: Record<string, string> = {R: "우타", L: "좌타", S: "양타"};
const batchName = (batch: number) => batch === 0 ? "기존 시안" : batch + "차";

export default function PortraitCollection({title, teamLabel, portraits, teamName = code => code}: {
  title: string; teamLabel: string; portraits: Portrait[]; teamName?: (code: string) => string;
}) {
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const [batch, setBatch] = useState("");
  const teams = useMemo(() => [...new Set(portraits.map(p => p.team))].sort((a, b) =>
    teamName(a).localeCompare(teamName(b), "ko")), [portraits, teamName]);
  const batches = [...new Set(portraits.flatMap(p => p.batch === undefined ? [] : [p.batch]))].sort((a,b) => b - a);
  const text = query.trim().toLocaleLowerCase();
  const visible = portraits.filter(p => (!team || p.team === team) && (!batch || String(p.batch) === batch) &&
    [p.ko, p.en, p.team, teamName(p.team)].some(value => value.toLocaleLowerCase().includes(text)));

  return <section className="portrait-samples wbc-portraits">
    <h2>{title}</h2>
    <div className="wbc-filters">
      {batches.length > 0 && <label>제작 묶음<select value={batch} onChange={e => setBatch(e.target.value)}>
        <option value="">전체</option>
        {batches.map(b => <option key={b} value={b}>{batchName(b)}</option>)}
      </select></label>}
      <label>{teamLabel}<select value={team} onChange={e => setTeam(e.target.value)}>
        <option value="">전체 {teams.length}팀</option>
        {teams.map(t => <option key={t} value={t}>{teamName(t)}</option>)}
      </select></label>
      <label>선수 검색<input type="search" placeholder="한글 또는 영문 이름" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <span aria-live="polite">{visible.length} / {portraits.length}{batches.length ? "장" : "명"}</span>
    </div>
    <div className="sample-grid">{visible.map((p, index) => {
      const src = import.meta.env.BASE_URL + "media/" + p.file;
      const pose = p.action === "bat" ? batting[p.stance] + "석" : p.action === "pitch" ? "투구" : "수비";
      return <article key={p.team + "-" + p.pid}>
        <a className="sample-image" href={src} target="_blank" rel="noreferrer" aria-label={p.ko + " 원본 크기로 보기"}>
          <img width="512" height="512" src={src} alt={teamName(p.team) + " " + p.ko + " " + pose + " 일러스트"} loading={index < 8 ? "eager" : "lazy"}/>
        </a>
        <h3>{p.ko}</h3><p lang="en">{p.en}</p><p>{teamName(p.team)} · {p.pos}</p>
        <p>{p.throws === "L" ? "좌투" : "우투"}{batting[p.bats]}{p.bats === "S" && p.action === "bat" && " · 그림은 " + pose}</p>
        <details><summary>선수 정보와 출처</summary>
          {p.year && <p>{p.year}년 유니폼</p>}
          <p><a href={"https://www.mlb.com/player/" + p.pid} target="_blank" rel="noreferrer">MLB 선수 프로필 · 투타 ↗</a></p>
          {p.face && <p><a href={p.face} target="_blank" rel="noreferrer">참고한 프로필 사진 ↗</a></p>}
          {p.source && <p><a href={p.source} target="_blank" rel="noreferrer">{p.credit || "참고 사진"} ↗</a> {p.licenseUrl ?
            <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}</p>}
          {p.fullBodyCheck && <p><a href={p.fullBodyCheck.url} target="_blank" rel="noreferrer">{p.fullBodyCheck.credit} · 전신 자세 확인 사진 ↗</a></p>}
          {p.roster && <p><a href={p.roster} target="_blank" rel="noreferrer">대표팀 명단 ↗</a></p>}
        </details>
      </article>;
    })}</div>
    {!visible.length && <p>조건에 맞는 선수가 없습니다.</p>}
  </section>;
}
