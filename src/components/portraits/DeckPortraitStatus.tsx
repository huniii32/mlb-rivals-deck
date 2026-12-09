import { useMemo } from "react";
import type { Deck } from "../../lib/deck";
import { portraitLookupTeam, playerPortrait, unresolvedChoices } from "../../lib/playerPortraits";

export function DeckPortraitStatus({deck}: {deck: Deck}) {
  const rows = useMemo(() => deck.players.filter(p => p.name.trim()).map(p => {
    if (p.photoUrl.trim()) return {p, label:"직접 지정", candidates:""};
    if (playerPortrait(p.name,p.enName,p.card,portraitLookupTeam(p),p.wbcCountry,deck.preferredTeam,p.pos,p.year))
      return {p, label:"자동 적용", candidates:""};
    const options = unresolvedChoices(p, deck.preferredTeam);
    return {p, label:options.length ? "선택 필요" : "미매칭", candidates:options.map(o => o.name+" ("+o.team+")").join(", ")};
  }), [deck]);
  return <details className="card"><summary><strong>미페 적용 현황</strong> · {["자동 적용","직접 지정","선택 필요","미매칭"].map(label =>
    label+" "+rows.filter(row=>row.label===label).length).join(" · ")}</summary>
    <table><thead><tr><th>선수</th><th>포지션</th><th>미페</th></tr></thead>
      <tbody>{rows.map(({p,label,candidates})=><tr key={p.excelRow}><td>{p.name}</td><td>{p.pos}</td><td>{label}{candidates && <small> · {candidates}</small>}</td></tr>)}</tbody>
    </table></details>;
}
