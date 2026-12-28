import { startGame } from '../../core/game.js';
import { KEEP_SCROLL, NO_RENDER, render } from '../../core/render.js';
import { state } from '../../core/state.js';
import { passwordRequired } from '../../services/password.service.js';
import { AVATARS } from '../../shared/avatars.js';

const emptyPlayer = (avatar = 0) => ({ name: '', members: '', avatar });
const namedPlayers = () => state.players.filter((p) => p.name.trim());
const focusPlayer = (i) => document.getElementById(`player-${i}`).focus();

export const startWithNamedPlayers = () => startGame(namedPlayers());

export const setupActions = {
  setMode({ mode }) {
    if (mode !== state.mode) {
      state.savedPlayers[state.mode] = state.players;
      state.players = state.savedPlayers[mode] || [emptyPlayer()];
      state.mode = mode;
    }
    return KEEP_SCROLL;
  },
  changeAvatar({ player }) {
    const p = state.players[player];
    p.avatar = (p.avatar + 1) % AVATARS.length;
    return KEEP_SCROLL;
  },
  addPlayer() {
    state.players.push(emptyPlayer(state.players.length % AVATARS.length));
    render({ scrollToTop: false });
    focusPlayer(state.players.length - 1);
    return NO_RENDER;
  },
  removePlayer({ player }) {
    state.players.splice(player, 1);
    if (!state.players.length) state.players.push(emptyPlayer());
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
