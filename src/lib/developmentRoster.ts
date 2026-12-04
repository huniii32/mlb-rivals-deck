import fixture from "../data/developmentDeck.json";
import { isDeck, normalizeDeck, type Deck } from "./deck";

const previousIds = new Set(["dev-roster-synthetic-v1", "dev-roster-synthetic-v2"]);

function upgradeDevelopmentRoster(saved: Deck, template: Deck): Deck {
  return {
    ...saved,
    id: template.id,
    players: saved.players.map(player => {
      const slot = template.players.find(p => p.excelRow === player.excelRow);
      if (!slot) return player;
      return {...player, ...(slot.enName ? {name: slot.name, enName: slot.enName, team: slot.team,
        year: slot.year, photoUrl: ""} : {}), card: slot.card, skills: slot.skills,
        wbcCountry: slot.wbcCountry, blackPos: slot.blackPos, blackBoost: slot.blackBoost};
    }),
  };
}

/** Called only by isolated development builds. */
export function openDevelopmentRoster(saved: Deck[]) {
  const decks = saved.filter(d => d.name !== "오탄희와함께라면");
  let active = decks.find(d => d.id === fixture.id);
  if (!active) {
    if (!isDeck(fixture)) throw new Error("개발 테스트 덱 형식 오류");
    const template = normalizeDeck(fixture);
    const previous = decks.findIndex(d => previousIds.has(d.id));
    if (previous < 0) {
      active = template;
      decks.push(active);
    } else {
      active = upgradeDevelopmentRoster(decks[previous], template);
      decks[previous] = active;
    }
  }
  return {decks, activeId: active.id};
}
