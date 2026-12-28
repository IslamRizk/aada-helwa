import { finishQuestion, offerSteal, stealQuestion } from '../../core/game.js';
import { state } from '../../core/state.js';

export const stealActions = {
  steal({ player }) {
    stealQuestion(Number(player));
  },
  // اللي يرفض أولويته في الطابور بتفضل محفوظة
  refuseSteal({ player }) {
    state.question.askedToSteal.push(Number(player));
    offerSteal();
  },
  nobodySteals() {
    finishQuestion(false, state.question.points || 0);
  },
};
