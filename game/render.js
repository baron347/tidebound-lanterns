// Rendering: DOM cards with suit colour + shape, score bar, log, screens.

import { suitOf } from "./cards.js";

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ["title-screen", "table-screen", "end-screen"]) {
    $(id).classList.toggle("hidden", id !== name + "-screen");
  }
}

export function cardElement(card, { keyHint = "", chainReady = false } = {}) {
  const suit = suitOf(card);
  const el = document.createElement("button");
  el.className = "card" + (chainReady ? " chain-ready" : "");
  el.style.setProperty("--suit", suit.color);
  el.style.setProperty("--deep", suit.deep);
  el.innerHTML =
    `<span class="cost">${card.cost}</span>` +
    `<div class="glyph">${suit.glyph}</div>` +
    `<div class="suit-name">${suit.name}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-text">${card.text}</div>` +
    (keyHint ? `<span class="key-hint">[${keyHint}]</span>` : "");
  return el;
}

function renderFighter(prefix, fighter) {
  $(prefix + "-life").textContent = Math.max(0, fighter.life);
  $(prefix + "-shield").textContent = fighter.shield > 0 ? `🛡 ${fighter.shield}` : "";
}

export function renderTable(state, onPlayCard) {
  renderFighter("keeper", state.keeper);
  renderFighter("player", state.player);
  $("turn-banner").textContent =
    state.phase === "player" ? `Turn ${state.turn} — your move` :
    state.phase === "keeper" ? "The Keeper moves…" : "";

  const keeperHand = $("keeper-hand");
  keeperHand.innerHTML = "";
  for (let i = 0; i < state.keeper.hand.length; i++) {
    const back = document.createElement("div");
    back.className = "card-back";
    back.style.animationDelay = `${i * 60}ms`;
    keeperHand.appendChild(back);
  }

  const playerHand = $("player-hand");
  playerHand.innerHTML = "";
  state.player.hand.forEach((card, index) => {
    const el = cardElement(card, {
      keyHint: String(index + 1),
      chainReady: state.phase === "player" && state.lastSuit === card.suit,
    });
    el.style.animationDelay = `${index * 55}ms`;
    el.disabled = state.phase !== "player" || card.cost > state.player.light;
    el.addEventListener("click", () => onPlayCard(index));
    playerHand.appendChild(el);
  });

  const slot = $("last-played");
  if (state.lastPlayed) {
    slot.innerHTML = "";
    const el = cardElement(state.lastPlayed.card);
    el.classList.add("played-card");
    slot.appendChild(el);
  } else {
    slot.textContent = "No card played yet — chain a suit for +2!";
  }
  $("chain-meter").textContent =
    state.chain > 0 ? `🔥 Suit chain ×${state.chain + 1} — next matching suit strikes +2` :
    state.lastSuit ? `Chain open: play another ${state.lastSuit} card for +2` : "";

  $("log").innerHTML = state.log.map((line) => `<p>${line}</p>`).join("");

  const light = $("light-meter");
  let pips = "";
  for (let i = 0; i < state.player.maxLight; i++) {
    pips += i < state.player.light ? "🏮" : '<span class="spent">🏮</span>';
  }
  light.innerHTML = pips + ` <b>${state.player.light}</b> light`;
  $("deck-count").textContent =
    `Your deck ${state.player.deck.length} · Keeper deck ${state.keeper.deck.length} · Keeper hand ${state.keeper.hand.length}`;
  $("end-turn-button").disabled = state.phase !== "player";
}

export function renderEnd(state) {
  const won = state.phase === "won";
  $("end-title").textContent = won ? "🏮 Victory!" : "🌑 The lights go out";
  $("end-text").textContent = won
    ? "The Keeper sinks beneath the pier, and every lantern on the tide road flares gold."
    : "The Keeper keeps the pier tonight. Your lanterns gutter, but the tide always returns.";
  const s = state.stats;
  $("end-stats").innerHTML =
    `Turns survived: <b>${state.turn}</b> · Cards played: <b>${s.played}</b><br>` +
    `Suit chains landed: <b>${s.chains}</b> · Damage dealt: <b>${s.damageDealt}</b> · Damage taken: <b>${s.damageTaken}</b><br>` +
    `Final life — You: <b>${Math.max(0, state.player.life)}</b> · Keeper: <b>${Math.max(0, state.keeper.life)}</b>`;
  showScreen("end");
}

export function shakePanel(id) {
  const el = $(id);
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}
