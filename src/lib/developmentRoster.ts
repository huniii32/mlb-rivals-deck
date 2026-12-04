import fixture from "../data/developmentDeck.json";
import { isDeck, normalizeDeck, type Deck } from "./deck";

/** Called only by isolated development builds. Earlier previews assigned the old fixture a random ID. */
export function openDevelopmentRoster(saved: Deck[]) {
  const decks = saved.filter(d => d.name !== "오탄희와함께라면");
  let active = decks.find(d => d.id === fixture.id);
  if (!active) {
    if (!isDeck(fixture)) throw new Error("개발 테스트 덱 형식 오류");
    active = normalizeDeck(fixture);
    decks.push(active);
  }
  return {decks, activeId: active.id};
}
