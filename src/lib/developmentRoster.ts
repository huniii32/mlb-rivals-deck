import fixture from "../data/decks/developmentDeck.json";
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

const dodgersPlayers: Record<string, [string, string]> = {
  C: ["W. 스미스", "모먼트"],
  "1B": ["프리먼", "슈프림 모먼트"],
  "2B": ["재키 로빈슨", "명예의 전당"],
  "3B": ["Max Muncy", "시그니처"],
  SS: ["C. 시거", "시그니처 블랙"],
  LF: ["T. 에르난데스", "모먼트"],
  CF: ["Cody Bellinger", "시그니처"],
  RF: ["베츠", "시그니처 블랙"],
  DH: ["오타니", "시그니처"],
  SP1: ["커쇼", "시그니처 블랙"],
  SP2: ["류현진", "슈프림 모먼트"],
  SP3: ["박찬호", "시그니처"],
  SP4: ["야마모토", "모먼트"],
  SP5: ["Walker Buehler", "시그니처"],
  RP1: ["A. 베시아", "시그니처"],
  RP2: ["그라테롤", "시그니처"],
  RP3: ["Evan Phillips", "슈프림 모먼트"],
  CP1: ["잰슨", "시그니처 블랙"],
};

export function openDodgersPortraitDemo(saved: Deck[], createDeck: (name: string) => Deck) {
  const id = "dev-portraits-dodgers-v1";
  if (saved.some(deck => deck.id === id)) return {decks: saved, activeId: id};
  const deck = createDeck("다저스 미페 테스트");
  deck.id = id;
  deck.preferredTeam = "LAD";
  deck.players = deck.players.map(player => {
    const [name, card] = dodgersPlayers[player.pos];
    return {...player, name, card, team: "LAD"};
  });
  return {decks: [...saved, deck], activeId: id};
}

// An editable local deck with examples for each step of the catalog workflow.
export function openPortraitMatchingDemo(saved: Deck[], createDeck: (name: string) => Deck) {
  const id = "dev-portrait-matching-v1";
  if (saved.some(deck => deck.id === id)) return {decks:saved, activeId:id};
  const deck = createDeck("선수 선택 테스트");
  deck.id = id;
  deck.preferredTeam = "LAD";
  const cases: Record<string, [string,string,string]> = {
    "2B":["허드슨", "모먼트", "LAD"], RF:["A. 저지26","WBC 시그니처","NYY"],
    "1B":["B. 루스","명예의 전당","NNY"], RP1:["엔리케스","슈프림 모먼트","LAD"],
  };
  for (const p of deck.players) {
    const example = cases[p.pos];
    if (example) [p.name, p.card, p.team] = example;
  }
  return {decks:[...saved, normalizeDeck(deck)], activeId:id};
}
