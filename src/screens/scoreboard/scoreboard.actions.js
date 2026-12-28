import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';

export const scoreboardActions = {
  openScoreboard() {
    state.beforeScoreboard = state.screen;
    state.screen = 'scoreboard';
  },
  closeScoreboard() {
    state.screen = state.beforeScoreboard;
  },
  adjustScore({ player, by }) {
    state.players[player].score += Number(by);
    return KEEP_SCROLL;
  },
};
