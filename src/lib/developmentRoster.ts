import fixture from "../data/developmentDeck.json";
import { isDeck, normalizeDeck, type Deck } from "./deck";

const previousId = "dev-roster-synthetic-v1";
const cardTypes = new Set(fixture.players.map(p => p.card));

function upgradeDevelopmentRoster(saved: Deck, template: Deck): Deck {
  return {
    ...saved,
    id: template.id,
    players: saved.players.map(player => {
      if (cardTypes.has(player.card)) {
        if (player.card === "시그니처 블랙" && player.skills[3] === "[S0] 해결사") {
          const skills = [...player.skills] as typeof player.skills;
          skills[3] = "[S0] 황금 정신 (-)";
          return {...player, skills};
        }
        return player;
      }
      const slot = template.players.find(p => p.excelRow === player.excelRow);
      if (!slot) return player;
      return {...player, card: slot.card, skills: slot.skills, wbcCountry: slot.wbcCountry,
        blackPos: slot.blackPos, blackBoost: slot.blackBoost};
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
    const previous = decks.findIndex(d => d.id === previousId);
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
