import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';
import { playSound } from '../../services/sound.service.js';

const NOBODY = -1;

export const penaltyActions = {
  openPenalty() {
    state.beforePenalty = state.screen;
    state.penaltyPlayer = NOBODY;
    state.penaltyReason = '';
    state.penaltyLog = state.penaltyLog || [];
    state.screen = 'penalty';
  },
  closePenalty() {
    state.screen = state.beforePenalty;
  },
  penaltyPlayer({ player }) {
    state.penaltyPlayer = Number(player);
  },
  penaltyReason({ reason }) {
    state.penaltyReason = state.penaltyReason === reason ? '' : reason;
    return KEEP_SCROLL;
  },
  applyPenalty({ amount }) {
    const n = Number(amount);
    const player = state.players[state.penaltyPlayer];
    player.score -= n;
    player.hostPenalty = (player.hostPenalty || 0) + n;
    state.penaltyLog.push({ player: state.penaltyPlayer, amount: n, reason: state.penaltyReason });
    state.penaltyPlayer = NOBODY;
    state.penaltyReason = '';
    playSound('wrong');
  },
  undoPenalty() {
    const last = state.penaltyLog.pop();
    const player = state.players[last.player];
    player.score += last.amount;
    player.hostPenalty -= last.amount;
    return KEEP_SCROLL;
  },
};
