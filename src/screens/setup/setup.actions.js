import { MAX_PLAYERS } from '../../core/config.js';
import { startGame } from '../../core/game.js';
import { KEEP_SCROLL, NO_RENDER, render } from '../../core/render.js';
import { emptyPlayer, startFresh, state } from '../../core/state.js';
import { passwordRequired } from '../../services/password.service.js';

const namedPlayers = () => state.players.filter((p) => p.name.trim());
const focusPlayer = (i) => document.getElementById(`player-${i}`)?.focus();

export const startWithNamedPlayers = () => startGame(namedPlayers());

// اللي لعبوا قبل كده ومش مكتوبين دلوقتي
export const newFaces = () =>
  state.knownPlayers.filter((known) => !state.players.some((p) => p.name.trim() === known.name));

export const setupActions = {
  backToHome: () => startFresh(),
  addPlayer() {
    state.players.push(emptyPlayer(state.players.length));
    render({ scrollToTop: false });
    focusPlayer(state.players.length - 1);
    return NO_RENDER;
  },
  removePlayer({ player }) {
    state.players.splice(player, 1);
    if (!state.players.length) state.players.push(emptyPlayer());
    return KEEP_SCROLL;
  },
  showKnown() {
    state.showKnown = 1;
    return KEEP_SCROLL;
  },
  addKnown({ player }) {
    const { name, avatar } = state.knownPlayers[player];
    const empty = state.players.findIndex((p) => !p.name.trim());
    if (empty >= 0) state.players[empty] = { name, avatar };
    else if (state.players.length < MAX_PLAYERS) state.players.push({ name, avatar });
    return KEEP_SCROLL;
  },
  startPressed() {
    if (!namedPlayers().length) {
      focusPlayer(0);
      return NO_RENDER;
    }
    state.passwordFor = '';
    if (passwordRequired()) state.screen = 'password';
    else startWithNamedPlayers();
  },
};

// Enter ينقل للخانة اللي بعدها، أو يفتح خانة جديدة
export function nextName(i) {
  if (i + 1 < state.players.length) focusPlayer(i + 1);
  else if (state.players[i].name.trim() && state.players.length < MAX_PLAYERS) setupActions.addPlayer();
}
