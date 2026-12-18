// Duel engine: turn flow, suit chains, and the Keeper's readable AI.
// Pure state transitions — rendering lives in render.js.

import { buildDeck } from "./cards.js";

export const MAX_LIFE = 30;
export const HAND_LIMIT = 7;

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function makeFighter(name) {
  return { name, life: MAX_LIFE, shield: 0, hand: [], deck: [], discard: [], light: 0, maxLight: 0 };
}

export function newGame(seed = Date.now()) {
  const rng = makeRng(seed);
  const state = {
    rng,
    player: makeFighter("You"),
    keeper: makeFighter("The Keeper"),
    turn: 0,
    phase: "title", // title | player | keeper | won | lost
    lastSuit: null,
    chain: 0,
    lastPlayed: null,
    log: [],
    stats: { played: 0, chains: 0, damageDealt: 0, damageTaken: 0 },
  };
  state.player.deck = buildDeck(rng);
  state.keeper.deck = buildDeck(rng);
  drawCards(state, state.player, 4);
  drawCards(state, state.keeper, 4);
  return state;
}

export function drawCards(state, fighter, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (fighter.deck.length === 0) {
      fighter.deck = fighter.discard;
      fighter.discard = [];
      for (let k = fighter.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [fighter.deck[k], fighter.deck[j]] = [fighter.deck[j], fighter.deck[k]];
      }
    }
    if (fighter.deck.length === 0 || fighter.hand.length >= HAND_LIMIT) break;
    fighter.hand.push(fighter.deck.pop());
    drawn++;
  }
  return drawn;
}

function logLine(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}

export function startPlayerTurn(state) {
  state.turn++;
  state.phase = "player";
  state.lastSuit = null;
  state.chain = 0;
  const p = state.player;
  p.shield = 0;
  p.maxLight = Math.min(3 + state.turn, 8);
  p.light = p.maxLight;
  drawCards(state, p, 1);
  logLine(state, `Turn ${state.turn} — your lanterns burn ${p.light} bright.`);
}

function dealDamage(state, target, amount, pierce) {
  let remaining = amount;
  if (!pierce && target.shield > 0) {
    const blocked = Math.min(target.shield, remaining);
    target.shield -= blocked;
    remaining -= blocked;
  }
  target.life -= remaining;
  return remaining;
}

// Plays hand[index] for `side` ("player" | "keeper"). Returns an event
// describing what happened, or null when the card cannot be played.
export function playCard(state, side, index) {
  const me = state[side];
  const foe = side === "player" ? state.keeper : state.player;
  const card = me.hand[index];
  if (!card || card.cost > me.light) return null;
  me.hand.splice(index, 1);
  me.light -= card.cost;
  me.discard.push(card);

  const chained = side === "player" && state.lastSuit === card.suit;
  if (side === "player") {
    state.chain = chained ? state.chain + 1 : 0;
    if (chained) state.stats.chains++;
    state.lastSuit = card.suit;
    state.stats.played++;
  }
  const bonus = chained ? 2 : 0;
  const power = card.power + (card.kind === "strike" || card.kind === "pierce" || card.kind === "drain" ? bonus : 0);

  let dealt = 0;
  if (card.kind === "strike") dealt = dealDamage(state, foe, power, false);
  else if (card.kind === "pierce") dealt = dealDamage(state, foe, power, true);
  else if (card.kind === "drain") {
    dealt = dealDamage(state, foe, power, false);
    me.life = Math.min(MAX_LIFE, me.life + power);
  } else if (card.kind === "guard") me.shield += card.power;
  else if (card.kind === "mend") me.life = Math.min(MAX_LIFE, me.life + card.power);
  else if (card.kind === "draw") drawCards(state, me, card.power);
  else if (card.kind === "surge") me.light += card.power;
  if (card.bonusDraw) drawCards(state, me, card.bonusDraw);

  if (side === "player") state.stats.damageDealt += dealt;
  else state.stats.damageTaken += dealt;

  state.lastPlayed = { card, side, chained };
  const chainNote = chained ? " (suit chain +2!)" : "";
  logLine(state, `${me.name} plays ${card.name}${chainNote}.`);

  if (foe.life <= 0) state.phase = side === "player" ? "won" : "lost";
  return { card, chained, dealt };
}

export function affordableIndexes(state, side) {
  const me = state[side];
  return me.hand.map((c, i) => (c.cost <= me.light ? i : -1)).filter((i) => i >= 0);
}

// The Keeper's readable brain: finish the player if possible, guard when
// hurt, otherwise play its most expensive affordable card. One card per
// beat so the player can watch and counter next turn.
export function keeperChoose(state) {
  const k = state.keeper;
  const options = affordableIndexes(state, "keeper");
  if (options.length === 0) return -1;
  const lethal = options.find((i) => {
    const c = k.hand[i];
    const dmg = c.kind === "pierce" ? c.power : c.kind === "strike" || c.kind === "drain" ? c.power - state.player.shield : 0;
    return dmg >= state.player.life;
  });
  if (lethal !== undefined) return lethal;
  if (k.life <= 12) {
    const guard = options
      .filter((i) => ["guard", "mend", "drain"].includes(k.hand[i].kind))
      .sort((a, b) => k.hand[b].power - k.hand[a].power)[0];
    if (guard !== undefined) return guard;
  }
  return options.sort((a, b) => k.hand[b].cost - k.hand[a].cost || k.hand[b].power - k.hand[a].power)[0];
}

export function startKeeperTurn(state) {
  state.phase = "keeper";
  const k = state.keeper;
  k.shield = 0;
  k.maxLight = Math.min(3 + state.turn, 8);
  k.light = k.maxLight;
  drawCards(state, k, 1);
  logLine(state, "The Keeper stirs in the dark…");
}
