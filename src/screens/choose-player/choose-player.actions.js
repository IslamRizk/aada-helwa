import { CALL_SECONDS } from '../../core/config.js';
import { passQuestionTo } from '../../core/game.js';
import { currentPlayer, state } from '../../core/state.js';
import { playSound } from '../../services/sound.service.js';

export const choosePlayerActions = {
  // player = -1 يعني حد من بره اللعبة
  playerChosen({ player }) {
    const index = Number(player);
    const q = state.question;
    currentPlayer().usedHelps[q.helpInProgress] = 1;
    if (q.helpInProgress === 'callFriend') {
      playSound('help');
      q.call = { name: index < 0 ? 'صاحبه' : state.players[index].name, secondsLeft: CALL_SECONDS };
    } else {
      playSound('danger');
      passQuestionTo(index);
    }
    state.screen = 'question';
  },
  backToQuestion() {
    state.screen = 'question';
  },
};
