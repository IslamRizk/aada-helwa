import { closeOverlay, openOverlay } from '../../core/navigation.js';
import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';

export const scoreboardActions = {
  openScoreboard() {
    state.editScores = 0;
    openOverlay('scoreboard');
  },
  closeScoreboard: closeOverlay,
  toggleEditScores() {
    state.editScores = state.editScores ? 0 : 1;
    return KEEP_SCROLL;
  },
  adjustScore({ player, by }) {
    state.players[player].score += Number(by);
    return KEEP_SCROLL;
  },
};
