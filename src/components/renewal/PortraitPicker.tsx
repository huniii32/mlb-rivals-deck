import {useState} from "react";
import type {PlayerInput} from "../../lib/engine";
import {findTeam} from "../../lib/mlbTeams";
import {ambiguousPortraitChoices, searchPortraits} from "../../lib/portraitCatalog";
import {playerPortrait} from "../../lib/playerPortraits";
import {WBC_COUNTRIES, isWbcCard} from "../../lib/wbcSkills";

export function PortraitPicker({player, update, preferredTeam}: {player: PlayerInput; preferredTeam?: string; update: (patch: Partial<PlayerInput>) => void}) {
  const [query, setQuery] = useState<string | null>(null);
  const {name, enName, card, team, photoUrl, wbcCountry} = player;
  const current = playerPortrait(name, enName, card, team, wbcCountry, preferredTeam);
  const ambiguous = !current && !photoUrl.trim() ? ambiguousPortraitChoices(card, name, enName, team, wbcCountry ?? "", preferredTeam ?? "") : [];
  const status = photoUrl.trim() ? "직접 등록한 이미지 우선" : current?.sampleTeam
    ? `구단 미입력 · ${current.sampleTeam} 미페 표시 중` : current ? "선수 미페 연결됨" : ambiguous.length ? "이름이 겹칩니다. 선수와 소속을 선택하세요." : "선수 미페 미연결";
  const options = query === null ? ambiguous : searchPortraits(card, query);
  return <div className="portrait-picker">
    <span>{status}</span>
    <button type="button" aria-expanded={query !== null} onClick={() => setQuery(query === null ? name : null)}>미페 선수 찾기</button>
    {(query !== null || ambiguous.length > 0) && <div>
      {query !== null && <input type="search" aria-label="미페 선수 검색" placeholder="한글 또는 영문 선수명" value={query} onChange={e => setQuery(e.target.value)}/>}
      {(query === null || query.trim()) && (options.length
        ? <ul aria-label="미페 선수 검색 결과">{options.map(p => <li key={p.en + "/" + p.team}>
          <button type="button" onClick={() => {
            const country = Object.keys(WBC_COUNTRIES).find(k => WBC_COUNTRIES[k].replace(/\s/g, "") === p.team.replace(/\s/g, ""));
            update({name:p.name, enName:p.en, ...(isWbcCard(card) ? {wbcCountry:country} : {team:p.team})});
            setQuery(null);
          }}>{p.name} · {p.en} · {findTeam(p.team)?.name ?? p.team}</button>
        </li>)}</ul>
        : <p>이 이름으로 제작된 미페가 없습니다. 성이나 영문 이름으로 찾아보세요.</p>)}
    </div>}
  </div>;
}
