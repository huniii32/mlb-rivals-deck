import {useMemo, useState} from "react";
import type {PlayerInput} from "../../lib/engine";
import {portraitClub} from "../../lib/portraitIdentity";
import {findTeam} from "../../lib/mlbTeams";
import {ambiguousPortraitChoices, searchPortraits} from "../../lib/portraitCatalog";
import {playerPortrait, portraitLookupTeam, withCatalogName} from "../../lib/playerPortraits";
import {WBC_COUNTRIES, isWbcCard} from "../../lib/wbcSkills";

type Props = {
  player: PlayerInput;
  preferredTeam?: string;
  update: (patch: Partial<PlayerInput>) => void;
  updateIdentity: (patch: Pick<PlayerInput, "name" | "enName">) => void;
};

export function PortraitPicker({player, update, updateIdentity, preferredTeam = ""}: Props) {
  const [editing, setEditing] = useState(false);
  const [composing, setComposing] = useState(false);
  const {name, enName, card, team, pos, year, photoUrl, wbcCountry = ""} = player;
  const lookupTeam = portraitLookupTeam(player);
  const hasName = !!name.trim();
  const current = useMemo(() => hasName && !photoUrl.trim()
    ? playerPortrait(name, enName, card, lookupTeam, wbcCountry, preferredTeam, pos, year) : null,
    [hasName, photoUrl, name, enName, card, lookupTeam, wbcCountry, preferredTeam, pos, year]);
  const options = useMemo(() => {
    if (!hasName || composing) return [];
    if (!current && !photoUrl.trim()) {
      const exact = ambiguousPortraitChoices(card, name, enName, lookupTeam, wbcCountry, preferredTeam, pos, year);
      if (exact.length) return exact;
    }
    return editing ? searchPortraits(card, name, team || preferredTeam, pos) : [];
  }, [hasName, composing, current, photoUrl, card, name, enName, team, lookupTeam, wbcCountry, preferredTeam, pos, year, editing]);
  const suggestedClub = !team.trim() && !current && (card === "명예의 전당" || card.toUpperCase() === "HOF")
    ? portraitClub(preferredTeam) : "";
  const showResults = options.length > 0;
  return <div className="portrait-picker" onBlur={event => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    setEditing(false);
    const canonical = withCatalogName(player);
    if (canonical.team !== team) update({name:canonical.name, enName:canonical.enName, team:canonical.team});
    else if (canonical !== player) update({name:canonical.name, enName:canonical.enName});
  }}>
    <label>선수 이름
      <input value={name} maxLength={40} autoComplete="off" placeholder="한글 또는 영문 선수명"
        onFocus={() => setEditing(true)}
        onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
        onChange={event => { setEditing(true); updateIdentity({name:event.target.value, enName:""}); }} />
    </label>
    {showResults && <ul aria-label="미페 선수 검색 결과">{options.slice(0, 30).map(p => <li key={p.file}>
      <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => {
        if (isWbcCard(card)) {
          const country = Object.keys(WBC_COUNTRIES).find(k => WBC_COUNTRIES[k].replace(/\s/g, "") === p.team.replace(/\s/g, ""));
          update({name:p.name, enName:p.en, wbcCountry:country});
        } else if (card.startsWith("FA ")) {
          update({name:p.name, enName:p.en, portraitTeam:p.team});
        } else {
          update({name:p.name, enName:p.en, team:p.team});
        }
        setEditing(false);
      }}>
        <img alt="" src={import.meta.env.BASE_URL+"media/"+p.file} loading="lazy"/>
        <span><strong>{p.shortName}</strong><small>{p.en} · {findTeam(p.team)?.name ?? p.team}{suggestedClub === p.team && " · 덱 선호 구단"}</small></span>
      </button>
    </li>)}</ul>}
    {options.length > 30 && <small>검색 결과 {options.length}개 중 처음 30개입니다. 이름을 더 입력해 주세요.</small>}
    {hasName && !composing && !showResults && <small>{photoUrl.trim() ? "직접 등록한 이미지 사용 중" : current
      ? current.sampleTeam ? `구단 미입력 · ${current.sampleTeam} 미페 표시 중` : "미페 연결됨"
      : "이 이름과 일치하는 미페가 없습니다."}</small>}
  </div>;
}
