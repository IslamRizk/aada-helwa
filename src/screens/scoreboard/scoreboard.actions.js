import { closeOverlay, openOverlay } from '../../core/navigation.js';
import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';

export const scoreboardActions = {
  openScoreboard() {
    openOverlay('scoreboard');
  },
  closeScoreboard: closeOverlay,
  adjustScore({ player, by }) {
    state.players[player].score += Number(by);
    return KEEP_SCROLL;
  },
};
