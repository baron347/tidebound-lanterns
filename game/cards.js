// Card catalogue for Tidebound Lanterns: four suits, told apart by
// colour AND shape, each card a small decision (strike, guard, mend, draw).

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff7a45", deep: "#8f2d12" },
  tide: { name: "Tide", glyph: "●", color: "#4fc3f7", deep: "#14507a" },
  thorn: { name: "Thorn", glyph: "◆", color: "#7ee081", deep: "#1e5c2e" },
  star: { name: "Star", glyph: "★", color: "#ffd54f", deep: "#8a6414" },
};

// kind: strike (damage), guard (shield), mend (heal), draw, surge (light),
// drain (damage + heal), pierce (damage through shield)
export const CARD_POOL = [
  { id: "ember-spark", suit: "ember", name: "Spark Jab", cost: 1, kind: "strike", power: 3, text: "Deal 3." },
  { id: "ember-flare", suit: "ember", name: "Flare Arc", cost: 2, kind: "strike", power: 5, text: "Deal 5." },
  { id: "ember-pyres", suit: "ember", name: "Pyre Bloom", cost: 4, kind: "strike", power: 9, text: "Deal 9." },
  { id: "ember-needle", suit: "ember", name: "Cinder Needle", cost: 2, kind: "pierce", power: 4, text: "Deal 4 through shield." },
  { id: "tide-ward", suit: "tide", name: "Tide Ward", cost: 1, kind: "guard", power: 4, text: "Gain 4 shield." },
  { id: "tide-wall", suit: "tide", name: "Harbour Wall", cost: 3, kind: "guard", power: 9, text: "Gain 9 shield." },
  { id: "tide-sip", suit: "tide", name: "Brine Sip", cost: 2, kind: "mend", power: 5, text: "Heal 5." },
  { id: "tide-draw", suit: "tide", name: "Undertow", cost: 1, kind: "draw", power: 2, text: "Draw 2 cards." },
  { id: "thorn-bite", suit: "thorn", name: "Thorn Bite", cost: 2, kind: "drain", power: 3, text: "Deal 3, heal 3." },
  { id: "thorn-maw", suit: "thorn", name: "Bramble Maw", cost: 4, kind: "drain", power: 6, text: "Deal 6, heal 6." },
  { id: "thorn-snare", suit: "thorn", name: "Snare Vine", cost: 2, kind: "guard", power: 3, text: "Gain 3 shield, draw 1.", bonusDraw: 1 },
  { id: "thorn-seed", suit: "thorn", name: "Seedlight", cost: 0, kind: "surge", power: 1, text: "Gain 1 light." },
  { id: "star-bolt", suit: "star", name: "Star Bolt", cost: 3, kind: "strike", power: 7, text: "Deal 7." },
  { id: "star-choir", suit: "star", name: "Lantern Choir", cost: 3, kind: "mend", power: 8, text: "Heal 8." },
  { id: "star-map", suit: "star", name: "Star Chart", cost: 2, kind: "draw", power: 3, text: "Draw 3 cards." },
  { id: "star-nova", suit: "star", name: "Ninth Nova", cost: 5, kind: "pierce", power: 10, text: "Deal 10 through shield." },
];

export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    deck.push({ ...card, uid: card.id + "-a" });
    deck.push({ ...card, uid: card.id + "-b" });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function suitOf(card) {
  return SUITS[card.suit];
}
