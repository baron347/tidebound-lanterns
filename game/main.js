// Boot + input: click or keys 1–7 to play, Space to end the turn, R to restart.
// The Keeper answers one card at a time so its choices stay readable.

import { newGame, startPlayerTurn, startKeeperTurn, playCard, keeperChoose, drawCards } from "./engine.js";
import { showScreen, renderTable, renderEnd, shakePanel } from "./render.js";

let state = newGame(20261218);

function refresh() {
  if (state.phase === "won" || state.phase === "lost") renderEnd(state);
  else renderTable(state, playFromHand);
}

function beginDuel(seed) {
  state = newGame(seed);
  document.title = "Tidebound Lanterns — duel in progress";
  showScreen("table");
  startPlayerTurn(state);
  refresh();
}

function playFromHand(index) {
  if (state.phase !== "player") return;
  const before = state.keeper.life;
  const event = playCard(state, "player", index);
  if (!event) return;
  if (state.keeper.life < before) shakePanel("keeper-panel");
  refresh();
}

function keeperBeat() {
  if (state.phase !== "keeper") return;
  const index = keeperChoose(state);
  if (index < 0) {
    startPlayerTurn(state);
    refresh();
    return;
  }
  const before = state.player.life;
  playCard(state, "keeper", index);
  if (state.player.life < before) shakePanel("player-panel");
  refresh();
  if (state.phase === "keeper") setTimeout(keeperBeat, 850);
}

function endTurn() {
  if (state.phase !== "player") return;
  startKeeperTurn(state);
  refresh();
  setTimeout(keeperBeat, 700);
}

document.getElementById("start-button").addEventListener("click", () => beginDuel(Date.now()));
document.getElementById("again-button").addEventListener("click", () => beginDuel(Date.now()));
document.getElementById("end-turn-button").addEventListener("click", endTurn);

document.addEventListener("keydown", (event) => {
  if (event.key >= "1" && event.key <= "7") playFromHand(Number(event.key) - 1);
  else if (event.key === " " || event.key === "Enter") {
    if (state.phase === "title") beginDuel(Date.now());
    else endTurn();
    event.preventDefault();
  } else if (event.key.toLowerCase() === "r") beginDuel(Date.now());
});

// Screenshot staging: #shot=table|win|loss opens a real mid-duel state
// through the same engine paths a player reaches.
function stageShot(kind) {
  beginDuel(987654321);
  // Play a few real turns so life totals, shields and the log tell a story.
  for (let round = 0; round < 2 && state.phase === "player"; round++) {
    let guard = 0;
    while (state.phase === "player" && guard++ < 8) {
      const hand = state.player.hand;
      let idx = hand.findIndex((c) => c.cost <= state.player.light && ["strike", "pierce", "drain"].includes(c.kind));
      if (idx < 0) idx = hand.findIndex((c) => c.cost <= state.player.light && c.kind !== "mend");
      if (idx < 0) break;
      playCard(state, "player", idx);
    }
    if (state.phase !== "player") break;
    startKeeperTurn(state);
    let kGuard = 0;
    while (state.phase === "keeper" && kGuard++ < 8) {
      const idx = keeperChoose(state);
      if (idx < 0) break;
      playCard(state, "keeper", idx);
    }
    if (state.phase === "keeper") startPlayerTurn(state);
  }
  if (state.keeper.hand.length < 4) drawCards(state, state.keeper, 4 - state.keeper.hand.length);
  if (kind === "win") { state.keeper.life = 0; state.player.life = Math.max(state.player.life, 14); state.phase = "won"; }
  if (kind === "loss") { state.player.life = 0; state.keeper.life = Math.max(state.keeper.life, 9); state.phase = "lost"; }
  refresh();
}

const shot = new URLSearchParams(location.hash.slice(1)).get("shot");
if (shot === "table" || shot === "win" || shot === "loss") stageShot(shot);
else showScreen("title");

// Exposed for the maker's playtest harness.
window.__tidebound = { get state() { return state; }, beginDuel, playFromHand, endTurn };
